import { SUPPORTED_LANGS, type Lang, type Translator } from "./i18n/index.ts";
import { shared } from "./i18n/dicts/shared.ts";
import type { PageId } from "./pages.ts";
import { projects } from "./projects.ts";
import { pageLinks, pageUrl, socialImagePath, socialImageSize } from "./site.ts";

export const profiles = {
    github: `https://github.com/${shared["contact.githubUser"]}`,
    linkedin: "https://www.linkedin.com/in/miroslav-velkov-8a602a2a2/",
};

const locales = { en: "en_US", bg: "bg_BG" };
const pageTypes = {
    home: "ProfilePage",
    work: "WebPage",
    projects: "CollectionPage",
    contact: "ContactPage",
};

function projectList(url: string, t: Translator) {
    return {
        "@type": "ItemList",
        itemListElement: projects.map(({ id }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: t(`projects.${id}.title`),
            url: `${url}#${id}`,
        })),
    };
}

export function pageMetadata(origin: string, path: string, id: PageId, lang: Lang, t: Translator) {
    const url = pageUrl(origin, path, lang);
    const title = t(`seo.${id}.title`);
    const description = t(`seo.${id}.description`);
    const image = origin + socialImagePath(id, lang);
    const person = {
        "@type": "Person",
        "@id": origin + "/#person",
        name: t("home.name"),
        alternateName: "MVV",
        jobTitle: t("seo.role"),
        url: pageUrl(origin, "/", lang),
        sameAs: Object.values(profiles),
    };
    const website = {
        "@type": "WebSite",
        "@id": origin + "/#website",
        url: origin + "/",
        name: "MVV",
        alternateName: t("home.name"),
    };
    const subject = id === "home" ? { mainEntity: person } : { author: person };
    const schema = {
        "@context": "https://schema.org",
        "@type": pageTypes[id],
        url,
        name: title,
        description,
        inLanguage: lang,
        image,
        isPartOf: website,
        ...subject,
        ...(id === "projects" && { mainEntity: projectList(url, t) }),
    };

    return {
        title, description, url,
        author: person.name,
        keywords: t(`seo.${id}.keywords`),
        siteName: website.name,
        alternates: pageLinks(origin, path),
        locale: locales[lang],
        otherLocales: SUPPORTED_LANGS.filter(code => code !== lang).map(code => locales[code]),
        image: { url: image, ...socialImageSize, alt: t(`seo.${id}.imageAlt`) },
        // JSON-LD is raw script data. A literal closing tag in a translation must stay data.
        jsonLd: JSON.stringify(schema).replaceAll("<", String.raw`\u003c`),
    };
}
