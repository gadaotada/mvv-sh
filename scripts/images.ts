import { readdirSync, statSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { Eta } from "eta";
import sharp from "sharp";
import { projectImageSizes, projectImageUrl } from "../src/helpers/project-image.ts";
import { createTranslations, SUPPORTED_LANGS } from "../src/i18n/index.ts";
import { PAGES } from "../src/pages.ts";
import { socialImagePath, socialImageSize } from "../src/site.ts";
import { cacheDir, srcDir } from "./paths.ts";

const sourceDir = join(srcDir, "resources/projects");
const { width, height, smallWidth } = projectImageSizes;
const formats = [
    { format: "avif", options: { quality: 62, effort: 6, chromaSubsampling: "4:4:4" } },
    { format: "webp", options: { quality: 86, smartSubsample: true } },
] as const;
const variants = [smallWidth, width].flatMap(pixels =>
    formats.map(({ format, options }) => ({ pixels, format, options }))
);

function generateVariants(file: string, settingsChanged: number) {
    const source = join(sourceDir, file);
    const name = basename(file, ".png");
    const changed = Math.max(settingsChanged, statSync(source).mtimeMs);
    // Originals run in parallel. Keep only one encoder active per original.
    return Array.fromAsync(variants, async ({ pixels, format, options }) => {
        const url = projectImageUrl(name, pixels, format);
        const output = join(cacheDir, url);
        const existing = statSync(output, { throwIfNoEntry: false });
        if (!existing || existing.size === 0 || existing.mtimeMs < changed) {
            await sharp(source)
                .resize(pixels, (pixels * height) / width)
                .toFormat(format, options)
                .toFile(output);
        }
        return url;
    });
}

async function generateProjectImages() {
    await mkdir(join(cacheDir, "images/projects"), { recursive: true });
    const settingsChanged = Math.max(
        statSync(import.meta.filename).mtimeMs,
        statSync(join(srcDir, "helpers/project-image.ts")).mtimeMs,
    );
    const originals = readdirSync(sourceDir).filter(file => file.endsWith(".png"));
    const outputs = await Promise.all(originals.map(file => generateVariants(file, settingsChanged)));
    return outputs.flat();
}

async function generateSocialImages() {
    const eta = new Eta({ views: join(srcDir, "templates") });
    await mkdir(join(cacheDir, "images/social"), { recursive: true });
    const screens = await Promise.all(["banking", "wallet"].map(async name => {
        const png = await sharp(join(sourceDir, name + ".png")).resize(432, 288).png().toBuffer();
        return png.toString("base64");
    }));

    return Promise.all(PAGES.flatMap(({ id }) => SUPPORTED_LANGS.map(async lang => {
        const url = socialImagePath(id, lang);
        const svg = eta.render("social.eta", {
            ...socialImageSize, id, screens, t: createTranslations(lang),
        });
        await sharp(Buffer.from(svg)).png().toFile(join(cacheDir, url));
        return url;
    })));
}

export async function generateImages() {
    const [projects, social] = await Promise.all([generateProjectImages(), generateSocialImages()]);
    return [...projects, ...social];
}

if (import.meta.main) {
    const outputs = await generateImages();
    console.log(`Prepared ${outputs.length} images in .cache/images`);
}
