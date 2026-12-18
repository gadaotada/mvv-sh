import type { TranslationKey } from "./i18n/dicts/index.ts";
import { DEFAULT_LANG, localizePath, type Lang } from "./i18n/index.ts";

export type PageId = "home" | "work" | "projects" | "contact";
export type PageScript = "technology-tide" | "projects";
export type InlineScript = "contact" | "earth";

export type PageConfig = {
    id?: PageId;
    path: string;
    template: string;
    previousPath?: string;
    styles?: "home"[];
    scripts?: PageScript[];
    inlineScripts?: InlineScript[];
    // Extra Eta templates Tailwind must scan alongside this page and the shared layout.
    components?: string[];
};

export const PAGES = [
    {
        path: "/",
        id: "home",
        template: "pages/home.eta",
        label: "nav.home",
        styles: ["home"],
        scripts: ["technology-tide"],
        components: ["location", "coast", "technology-tide", "technology-controls"],
    },
    {
        path: "/work",
        id: "work",
        template: "pages/work.eta",
        label: "nav.work",
        components: ["work-bay", "work-illustration", "project-brief"],
    },
    {
        path: "/projects",
        id: "projects",
        template: "pages/projects.eta",
        label: "nav.projects",
        previousPath: "/showcase",
        scripts: ["projects"],
        components: ["gallery", "image", "technology-list", "smarty-num"],
    },
    {
        path: "/contact",
        id: "contact",
        template: "pages/contact.eta",
        label: "nav.contact",
        inlineScripts: ["contact", "earth"],
        components: ["contact-detail"],
    },
] satisfies Array<PageConfig & { id: PageId; label: TranslationKey }>;

export const NOT_FOUND_PAGE = {
    path: "/404.html",
    template: "pages/404.eta",
    components: ["adrift"],
};

export function redirectPaths(page: PageConfig, lang: Lang): string[] {
    if (page === NOT_FOUND_PAGE) return [];
    const paths: string[] = [];
    if (page.previousPath) paths.push(localizePath(page.previousPath, lang));

    // Keep old English links, including /en/showcase, one hop from the current page.
    if (lang === DEFAULT_LANG) {
        paths.push(`/${lang}${page.path}`);
        if (page.previousPath) paths.push(`/${lang}${page.previousPath}`);
    }
    return paths;
}
