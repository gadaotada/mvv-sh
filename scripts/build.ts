import { copyFile, cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { localizePath, SUPPORTED_LANGS } from "../src/i18n/index.ts";
import { NOT_FOUND_PAGE, PAGES, redirectPaths, type PageConfig } from "../src/pages.ts";
import { siteOrigin } from "../src/site.ts";
import { createRenderer } from "../src/render.ts";
import { minifyScript } from "./assets/javascript.ts";
import { createProjectBriefZip, PROJECT_BRIEF_ZIP } from "./assets/project-brief.ts";
import { compileStyles } from "./assets/styles.ts";
import { tideSprite } from "./assets/tide-sprite.ts";
import { generateImages } from "./images.ts";
import { cacheDir, distDir, publicDir, staticAssetPath } from "./paths.ts";
import { writeSiteFiles } from "./sitemap.ts";
import { htmlToMarkdown } from "../src/converter/index.ts";

const pages: PageConfig[] = [...PAGES, NOT_FOUND_PAGE];

async function writeOutput(path: string, content: string | Buffer) {
    const file = join(distDir, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
}

// Cover both spellings of legacy links and the old directory URLs in one hop.
function redirectRules(target: string, aliases: string[]) {
    const sources = new Set(aliases);
    for (const path of [target, ...aliases]) {
        if (path === "/") continue;
        sources.add(path.endsWith("/") ? path.slice(0, -1) : path + "/");
    }
    return Array.from(sources, source => `${source} ${target} 301`);
}

async function buildPages(origin: string) {
    const rules: string[] = [];
    const renderPage = createRenderer({
        origin,
        appScript: await minifyScript("app"),
        inlineScripts: {
            contact: await minifyScript("contact"),
            earth: await minifyScript("earth"),
        },
        compact: true,
    });

    async function buildPage(page: PageConfig) {
        const styles = { css: compileStyles(page, { minify: true }) };
        await Promise.all(SUPPORTED_LANGS.map(async lang => {
            const route = localizePath(page.path, lang);
            const aliases = redirectPaths(page, lang);
            if (page !== NOT_FOUND_PAGE) rules.push(...redirectRules(route, aliases));

            const html = await renderPage(page, lang, styles);
            const path = staticAssetPath(route);
            const markdown = htmlToMarkdown(html);

            await Promise.all([
                writeOutput(path, html),
                writeOutput(path.replace(/\.html$/, ".md"), markdown),
            ]);

            // Keep HTML redirects as a fallback for hosts that don't read _redirects.
            if (!aliases.length) return;
            const redirect = await renderPage({ ...page, template: "pages/redirect.eta" }, lang, styles);
            await Promise.all(aliases.map(alias => writeOutput(staticAssetPath(alias), redirect)));
        }));
    }

    await Promise.all(pages.map(buildPage));
    await writeOutput("_redirects", rules.join("\n") + "\n");
}

async function buildScripts() {
    const scripts = new Set(pages.flatMap(page => page.scripts ?? []));
    await Promise.all([...scripts].map(async script => {
        const code = await minifyScript(script);
        await writeOutput(`js/${script}.js`, code);
    }));
}

async function build() {
    const origin = siteOrigin(process.env.SITE_URL);
    console.time("static-build");
    const images = await generateImages();
    await rm(distDir, { recursive: true, force: true });
    await cp(publicDir, distDir, {
        recursive: true,
        filter: source => source !== join(publicDir, "js"),
    });

    // Copy only current variants. The cache can still contain images for removed projects.
    await mkdir(join(distDir, "images/projects"), { recursive: true });
    await mkdir(join(distDir, "images/social"), { recursive: true });
    await Promise.all(images.map(url => copyFile(join(cacheDir, url), join(distDir, url))));
    await writeOutput("images/tide.svg", tideSprite());
    await writeOutput(PROJECT_BRIEF_ZIP, await createProjectBriefZip());
    await buildScripts();
    await buildPages(origin);
    await writeSiteFiles(distDir, origin);
    console.timeEnd("static-build");
}

await build();
