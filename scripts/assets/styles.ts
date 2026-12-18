import { execFileSync } from "node:child_process";
import { join } from "node:path";
import type { PageConfig } from "../../src/pages.ts";
import { srcDir, tailwindCli } from "../paths.ts";

export function compileStyles(page: PageConfig, options: { minify: boolean }): string {
    const imports = ["app", ...(page.styles ?? [])].map(name => `@import "./${name}.css";`);
    const components = (page.components ?? []).map(name => `components/${name}.eta`);
    const sources = [page.template, ...components].map(file => `@source "../templates/${file}";`);
    const args = ["-i", "-"];
    if (options.minify) args.push("--minify");

    const css = execFileSync(tailwindCli, args, {
        cwd: join(srcDir, "resources"),
        input: [...imports, ...sources].join("\n"),
        encoding: "utf8",
    }).trim();
    if (!css) throw new Error(`Tailwind produced empty CSS for ${page.template}`);
    return css;
}
