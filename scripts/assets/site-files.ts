import { createTranslations, SUPPORTED_LANGS, type Lang } from "../../src/i18n/index.ts";
import { pageLinks, pageUrl } from "../../src/site.ts";
import { PAGES } from "../../src/pages.ts";
import { escapeXml } from "./xml.ts";

function pageEntries(path: string, origin: string): string[] {
    const alternates = pageLinks(origin, path).map(({ lang, href }) =>
        `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(href)}" />`
    );

    return SUPPORTED_LANGS.map(lang => [
        "  <url>",
        `    <loc>${escapeXml(pageUrl(origin, path, lang))}</loc>`,
        ...alternates,
        "  </url>",
    ].join("\n"));
}

function sitemap(origin: string): string {
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
        ...PAGES.flatMap(({ path }) => pageEntries(path, origin)),
        "</urlset>",
        "",
    ].join("\n");
}

function languageLinks(origin: string, lang: Lang): string {
    const t = createTranslations(lang);
    const links = PAGES.map(({ label, path }) =>
        `- [${t(label)}](${pageUrl(origin, path, lang)})`
    );
    links.push(`- [CV (PDF)](${pageUrl(origin, "/cv.pdf", lang)})`);
    return [`## ${t("lang.name")}`, "", ...links].join("\n");
}

function llms(origin: string): string {
    return [
        "# Miroslav Velkov (MVV)",
        "> Miroslav Velkov is a full-stack engineer based in Burgas, Bulgaria. His portfolio covers his projects, engineering approach and contact details.",
        "Client projects use mockups with sample data. The smarty-num entry includes bilingual examples and a link to the source code.",
        ...SUPPORTED_LANGS.map((lang) => languageLinks(origin, lang)),
        "## Resources",
        `- [Project brief skill (Markdown)](${origin}/downloads/project-brief/SKILL.md)`,
    ].join("\n\n") + "\n";
}

export function createSiteFiles(origin: string) {
    return {
        "sitemap.xml": sitemap(origin),
        "robots.txt": [
            "User-agent: *",
            "Content-Signal: search=yes, ai-input=yes, ai-train=no",
            "Allow: /",
            "",
            `Sitemap: ${origin}/sitemap.xml`,
            "",
        ].join("\n"),
        "llms.txt": llms(origin),
    };
}
