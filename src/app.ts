import { basename, join } from "node:path";
import express from "express";
import { readScript } from "../scripts/assets/javascript.ts";
import { createProjectBriefZip, PROJECT_BRIEF_ZIP } from "../scripts/assets/project-brief.ts";
import { createSiteFiles } from "../scripts/assets/site-files.ts";
import { compileStyles } from "../scripts/assets/styles.ts";
import { tideSprite } from "../scripts/assets/tide-sprite.ts";
import { cacheDir, publicDir } from "../scripts/paths.ts";
import { hotReloadEvents, hotReloadScript } from "./dev/hot-reload.ts";
import { getLang, localizePath, SUPPORTED_LANGS } from "./i18n/index.ts";
import { NOT_FOUND_PAGE, PAGES, redirectPaths, type PageConfig } from "./pages.ts";
import { siteOrigin } from "./site.ts";
import { createRenderer } from "./render.ts";

const port = 3000;
const origin = siteOrigin(process.env.SITE_URL);
const renderPage = createRenderer({
    origin,
    appScript: await readScript("app"),
    inlineScripts: {
        contact: await readScript("contact"),
        earth: await readScript("earth"),
    },
    compact: false,
    hotReload: hotReloadScript,
});

function stylesheet(page: PageConfig) {
    return { href: `/css/${basename(page.template, ".eta")}.css` };
}

const app = express();
app.disable("x-powered-by");
app.use(express.static(publicDir));
app.use("/images/projects", express.static(join(cacheDir, "images/projects")));
app.use("/images/social", express.static(join(cacheDir, "images/social")));
app.get("/__hot-reload", hotReloadEvents);
app.get("/images/tide.svg", (_req, res) => res.type("svg").send(tideSprite()));
app.get(PROJECT_BRIEF_ZIP, async (_req, res) => {
    res.attachment("project-brief.zip").send(await createProjectBriefZip());
});

for (const [name, content] of Object.entries(createSiteFiles(origin))) {
    app.get(`/${name}`, (_req, res) => res.type(name).send(content));
}

// Compile on the first request per page. The source watcher clears this cache on restart.
for (const page of [...PAGES, NOT_FOUND_PAGE]) {
    let css: string | undefined;
    app.get(stylesheet(page).href, (_req, res) => {
        css ??= compileStyles(page, { minify: false });
        res.type("css").send(css);
    });
}

for (const lang of SUPPORTED_LANGS) {
    for (const page of PAGES) {
        const route = localizePath(page.path, lang);
        for (const previousRoute of redirectPaths(page, lang)) {
            app.get(previousRoute, (req, res) => {
                const query = req.originalUrl.slice(req.path.length);
                res.redirect(301, route + query);
            });
        }
        app.get(route, async (_req, res) => {
            res.send(await renderPage(page, lang, stylesheet(page)));
        });
    }
}

app.all("/{*splat}", async (req, res) => {
    const html = await renderPage(NOT_FOUND_PAGE, getLang(req.path), stylesheet(NOT_FOUND_PAGE));
    res.status(404).send(html);
});

app.listen(port, () => console.log(`Development server listening on http://localhost:${port}`));
