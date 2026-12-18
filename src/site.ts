import { DEFAULT_LANG, localizePath, SUPPORTED_LANGS, type Lang } from "./i18n/index.ts";
import type { PageId } from "./pages.ts";

const DEFAULT_SITE_URL = "https://mvv.sh";

export function siteOrigin(value = DEFAULT_SITE_URL): string {
    const url = URL.parse(value);
    if (!url || !/^https?:\/\/[^/\\\s]/i.test(value)) {
        throw new Error("SITE_URL must be an absolute HTTP or HTTPS URL with a host.");
    }
    if (url.username || url.password) {
        throw new Error("SITE_URL must not include credentials.");
    }
    if (url.href !== url.origin + "/") {
        throw new Error("SITE_URL must not include a path, query or fragment.");
    }
    return url.origin;
}

export function pageUrl(origin: string, path: string, lang: Lang): string {
    return origin + localizePath(path, lang);
}

export function pageLinks(origin: string, path: string) {
    return [
        ...SUPPORTED_LANGS.map(lang => ({ lang, href: pageUrl(origin, path, lang) })),
        { lang: "x-default", href: pageUrl(origin, path, DEFAULT_LANG) },
    ];
}

export const socialImageSize = { width: 1200, height: 630 };

export function socialImagePath(id: PageId, lang: Lang) {
    return `/images/social/${id}-${lang}.png`;
}
