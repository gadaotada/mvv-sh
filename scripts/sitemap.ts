import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { siteOrigin } from "../src/site.ts";
import { distDir } from "./paths.ts";
import { createSiteFiles } from "./assets/site-files.ts";

export async function writeSiteFiles(outputDir: string, origin: string): Promise<void> {
    const files = createSiteFiles(origin);
    await mkdir(outputDir, { recursive: true });
    await Promise.all(Object.entries(files).map(([name, content]) =>
        writeFile(join(outputDir, name), content)
    ));
}

if (import.meta.main) {
    await writeSiteFiles(distDir, siteOrigin(process.env.SITE_URL));
}
