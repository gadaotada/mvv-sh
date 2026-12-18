import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { chromium, type Browser, type BrowserContextOptions } from "playwright-core";
import { localizePath, SUPPORTED_LANGS } from "../src/i18n/index.ts";
import { NOT_FOUND_PAGE, PAGES } from "../src/pages.ts";
import { distDir, staticAssetPath } from "./paths.ts";

const responseTargetBytes = 13_000;
const responseLimitBytes = 14_000;
const homeLoadLimitBytes = 25_000;
const screens = {
    desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
    tablet: { viewport: { width: 1024, height: 1225 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
    phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const brotliQuality = 5;
const textTypes = new Set([".html", ".css", ".js", ".svg", ".json", ".txt", ".xml"]);
const origin = "http://portfolio.test";

// Serve the build through Playwright so the audit needs no port or external requests.
const files = new Map<string, string>();
for (const entry of readdirSync(distDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    const path = "/" + relative(distDir, file).replaceAll(sep, "/");
    files.set(path, file);
}

type Sizes = { raw: number; gzip: number; brotli: number };
const sizes = new Map<string, Sizes>();

function payloadBytes(file: string): Sizes {
    const cached = sizes.get(file);
    if (cached !== undefined) return cached;

    const data = readFileSync(file);
    const bytes = { raw: data.length, gzip: data.length, brotli: data.length };
    if (textTypes.has(extname(file))) {
        bytes.gzip = gzipSync(data).length;
        bytes.brotli = brotliCompressSync(data, {
            params: { [constants.BROTLI_PARAM_QUALITY]: brotliQuality },
        }).length;
    }
    sizes.set(file, bytes);
    return bytes;
}

async function measure(browser: Browser, path: string, screen: BrowserContextOptions): Promise<number> {
    const page = await browser.newPage(screen);
    const errors: string[] = [];
    let bytes = 0;
    try {
        page.on("console", message => {
            if (message.type() === "error") errors.push(message.text());
        });
        page.on("pageerror", error => errors.push(error.message));
        page.on("requestfailed", request => errors.push("Failed to load " + request.url()));
        await page.route("**/*", async route => {
            const url = new URL(route.request().url());
            const file = files.get(staticAssetPath(url.pathname));
            if (url.origin !== origin || !file) {
                await route.abort();
                return;
            }
            bytes += payloadBytes(file).brotli;
            await route.fulfill({ path: file });
        });

        await page.goto(origin + path, { waitUntil: "networkidle" });
        const blocking = await page.evaluate(() => performance.getEntriesByType("resource")
            .filter(entry => "renderBlockingStatus" in entry && entry.renderBlockingStatus === "blocking")
            .map(entry => entry.name));
        for (const resource of blocking) errors.push(`External render blocker: ${resource}`);
        if (errors.length) throw new Error(`${path} — ${errors.join(", ")}`);
        return bytes;
    } finally {
        await page.close();
    }
}

function checkLimits(path: string, html: Sizes, totals: Record<string, number>) {
    if (path === "/projects") return { totalLimit: "—", status: "REPORT", failed: false };

    const totalLimit = path === "/" ? homeLoadLimitBytes : responseLimitBytes;
    const over = Object.entries(totals).filter(([, bytes]) => bytes > totalLimit).map(([name]) => name);
    if (html.gzip > responseLimitBytes) over.push("gzip");
    if (html.brotli > responseLimitBytes) over.push("brotli");
    if (over.length) return { totalLimit, status: "OVER " + over.join(", "), failed: true };

    const status = html.brotli > responseTargetBytes ? "NEAR LIMIT" : "OK";
    return { totalLimit, status, failed: false };
}

async function measureRoute(browser: Browser, path: string, url: string) {
    const file = files.get(staticAssetPath(url));
    if (!file) throw new Error(`Missing production page for ${url}`);
    const html = payloadBytes(file);
    const results = await Promise.all(Object.entries(screens).map(async ([name, screen]) => {
        const bytes = await measure(browser, url, screen);
        return [name, bytes] as const;
    }));
    const totals = Object.fromEntries(results);
    const { totalLimit, status, failed } = checkLimits(path, html, totals);
    return { failed, row: { route: url, ...html, ...totals, totalLimit, status } };
}

async function checkBudgets(browser: Browser) {
    console.log(`HTML response in bytes, excluding headers. Brotli target ${responseTargetBytes}, Gzip and Brotli limit ${responseLimitBytes}.`);
    console.log(`Desktop/tablet/phone include deferred assets, Brotli ${brotliQuality} for text. Projects is report-only.`);
    const routes = [...PAGES, NOT_FOUND_PAGE].flatMap(({ path }) =>
        SUPPORTED_LANGS.map(lang => ({ path, route: localizePath(path, lang) }))
    );
    // Each route already opens three browser contexts in parallel. Keep one route active at a time.
    const results = await Array.fromAsync(routes, ({ path, route }) => measureRoute(browser, path, route));
    const failures = results.filter(result => result.failed).length;
    console.table(results.map(result => result.row));
    if (failures) {
        console.error(`${failures} ${failures === 1 ? "route" : "routes"} exceeded the byte budget.`);
        process.exitCode = 1;
    }
}

const executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: "chrome" });
try {
    await checkBudgets(browser);
} finally {
    await browser.close();
}
