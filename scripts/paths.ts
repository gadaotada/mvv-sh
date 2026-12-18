import { extname, join } from "node:path";

const root = join(import.meta.dirname, "..");

export const srcDir = join(root, "src");
export const publicDir = join(root, "public");
export const distDir = join(root, "dist");
export const cacheDir = join(root, ".cache");
export const tailwindCli = join(root, "node_modules/.bin/tailwindcss");

// Workers serves /work from work.html and /bg/ from bg/index.html without redirecting.
export function staticAssetPath(path: string): string {
    if (path.endsWith("/")) return path + "index.html";
    return extname(path) ? path : path + ".html";
}
