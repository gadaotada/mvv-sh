import { readdirSync } from "node:fs";
import { join } from "node:path";
import { Eta } from "eta";
import { projectImage } from "./helpers/project-image.ts";
import { createTranslations, localizePath, SUPPORTED_LANGS, type Lang } from "./i18n/index.ts";
import { pageMetadata, profiles } from "./metadata.ts";
import { projects } from "./projects.ts";
import type { InlineScript, PageConfig } from "./pages.ts";

type RenderOptions = {
    origin: string;
    appScript: string;
    inlineScripts: Record<InlineScript, string>;
    compact: boolean;
    hotReload?: string;
};

type PageStyles = { href: string } | { css: string };

export function createRenderer(options: RenderOptions) {
    const eta = new Eta({
        views: join(import.meta.dirname, "templates"),
        rmWhitespace: options.compact,
    });
    const originals = new Set(readdirSync(join(import.meta.dirname, "resources/projects")));

    function checkedProjectImage(name: string) {
        if (!originals.has(`${name}.png`)) throw new Error(`Missing project image: ${name}.png`);
        return projectImage(name);
    }

    return function renderPage(page: PageConfig, lang: Lang, styles: PageStyles) {
        const t = createTranslations(lang);
        const languages = SUPPORTED_LANGS.map(code => ({
            code,
            label: createTranslations(code)("lang.name"),
            href: localizePath(page.path, code),
            active: code === lang,
        }));

        return eta.renderAsync(page.template, {
            lang,
            languages,
            currentPath: page.path,
            t,
            projects,
            profiles,
            metadata: page.id && pageMetadata(options.origin, page.path, page.id, lang, t),
            projectImage: checkedProjectImage,
            href: (path: string) => localizePath(path, lang),
            appScript: options.appScript,
            inlineScripts: page.inlineScripts?.map(name => options.inlineScripts[name]) ?? [],
            scripts: page.scripts ?? [],
            styles,
            hotReload: options.hotReload ?? "",
        });
    };
}
