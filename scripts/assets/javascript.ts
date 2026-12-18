import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { InlineScript, PageScript } from "../../src/pages.ts";
import { publicDir } from "../paths.ts";

type ScriptName = "app" | InlineScript | PageScript;

export function readScript(name: ScriptName) {
    return readFile(join(publicDir, "js", `${name}.js`), "utf8");
}

export async function minifyScript(name: ScriptName) {
    const { minify } = await import("terser");
    const { code } = await minify(await readScript(name));
    if (!code) throw new Error(`Minifying ${name}.js produced an empty script`);
    return code;
}
