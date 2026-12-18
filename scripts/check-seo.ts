import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright-core";
import { localizePath, SUPPORTED_LANGS } from "../src/i18n/index.ts";
import { NOT_FOUND_PAGE, PAGES } from "../src/pages.ts";
import { pageLinks, siteOrigin, socialImagePath, socialImageSize } from "../src/site.ts";
import { distDir, staticAssetPath } from "./paths.ts";

const origin = siteOrigin(process.env.SITE_URL);
const routes = PAGES.flatMap(({ id, path }) => SUPPORTED_LANGS.map(lang => ({
    id,
    lang,
    url: origin + localizePath(path, lang),
    alternates: pageLinks(origin, path),
    image: socialImagePath(id, lang),
})));

async function checkSitemap(page: Page) {
    const xml = readFileSync(join(distDir, "sitemap.xml"), "utf8");
    const entries = await page.evaluate(source => {
        const document = new DOMParser().parseFromString(source, "application/xml");
        return Array.from(document.querySelectorAll("url"), entry => ({
            url: entry.querySelector("loc")?.textContent,
            alternates: Array.from(entry.querySelectorAll("[hreflang]"), link => ({
                lang: link.getAttribute("hreflang"), href: link.getAttribute("href"),
            })),
        }));
    }, xml);
    assert.deepEqual(entries, routes.map(({ url, alternates }) => ({ url, alternates })));
}

// Parse the built HTML without executing any of the site's JavaScript.
async function checkRoute(page: Page, route: typeof routes[number]) {
    const { url, lang, image, alternates } = route;
    const html = readFileSync(join(distDir, staticAssetPath(new URL(url).pathname)), "utf8");
    const data = await page.evaluate(source => {
        const doc = new DOMParser().parseFromString(source, "text/html");
        const meta: Record<string, string> = {};
        for (const tag of doc.head.querySelectorAll("meta")) {
            const key = tag.name || tag.getAttribute("property");
            if (!key) continue;
            if (Object.hasOwn(meta, key)) throw new Error("Duplicate metadata: " + key);
            meta[key] = tag.content;
        }
        return {
            lang: doc.documentElement.lang,
            title: doc.title,
            meta,
            canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute("href"),
            projects: Array.from(doc.querySelectorAll("main section[id]"), section => ({
                id: section.id,
                name: section.querySelector("h2")?.textContent?.trim(),
            })),
            alternates: Array.from(doc.head.querySelectorAll('link[rel="alternate"]'), link => ({
                lang: link.getAttribute("hreflang"), href: link.getAttribute("href"),
            })),
            json: doc.querySelector('script[type="application/ld+json"]')?.textContent,
        };
    }, html);
    const { title, meta, json } = data;
    assert.equal(data.lang, lang);
    assert.equal(data.canonical, url);
    assert.deepEqual(data.alternates, alternates);
    assert.ok(title && meta.description && meta.keywords && meta["og:image:alt"], url);
    assert.doesNotMatch(meta.robots ?? "", /noindex/i);
    assert.equal(meta["og:url"], url);
    assert.equal(meta["twitter:card"], "summary_large_image");
    for (const prefix of ["og", "twitter"]) {
        assert.equal(meta[prefix + ":title"], title);
        assert.equal(meta[prefix + ":description"], meta.description);
        assert.equal(meta[prefix + ":image"], origin + image);
    }
    assert.ok(json, "Missing JSON-LD on " + url);
    const schema = JSON.parse(json);
    assert.equal(schema.url, url);
    assert.equal(schema.inLanguage, lang);
    assert.equal(schema.name, title);
    assert.equal(schema.image, origin + image);
    assert.equal(schema.isPartOf["@type"], "WebSite");
    if (route.id === "home") {
        assert.equal(schema["@type"], "ProfilePage");
        assert.equal(schema.mainEntity["@type"], "Person");
        assert.equal(schema.mainEntity.name, meta.author);
    }
    if (route.id === "projects") {
        assert.equal(schema["@type"], "CollectionPage");
        assert.ok(data.projects.length, "Missing project anchors");
        assert.deepEqual(schema.mainEntity.itemListElement, data.projects.map(({ id, name }, index) => ({
            "@type": "ListItem", name, position: index + 1, url: url + "#" + id,
        })));
    }

    const png = readFileSync(join(distDir, image)).toString("base64");
    const size = await page.evaluate(async content => {
        const preview = new Image();
        preview.src = "data:image/png;base64," + content;
        await preview.decode();
        return { width: preview.naturalWidth, height: preview.naturalHeight };
    }, png);
    assert.deepEqual(size, socialImageSize);
    assert.equal(Number(meta["og:image:width"]), size.width);
    assert.equal(Number(meta["og:image:height"]), size.height);
    return { title, description: meta.description };
}

const executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
try {
    const page = await browser.newPage();
    await page.route("**/*", route => route.abort());
    await checkSitemap(page);
    const results = await Array.fromAsync(routes, async route => {
        try {
            return await checkRoute(page, route);
        } catch (error) {
            throw new Error("Metadata check failed for " + route.url, { cause: error });
        }
    });
    assert.equal(new Set(results.map(result => result.title)).size, routes.length, "Duplicate title");
    assert.equal(new Set(results.map(result => result.description)).size, routes.length, "Duplicate description");
    for (const lang of SUPPORTED_LANGS) {
        const path = localizePath(NOT_FOUND_PAGE.path, lang);
        assert.match(readFileSync(join(distDir, path), "utf8"), /name="robots" content="noindex"/);
    }
    console.log(`Verified ${routes.length} pages and social images, sitemap alternates and localized 404s.`);
} finally {
    await browser.close();
}
