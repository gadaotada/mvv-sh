import { tokenize } from "./tokenizer.ts";
import { renderMarkdown } from "./renderer.ts";

export { tokenize, renderMarkdown };
export type { OpenToken, Token } from "./tokenizer.ts";

export function htmlToMarkdown(html: string): string {
    const markdown = renderMarkdown(tokenize(html)).trim();
    return markdown ? markdown + "\n" : "";
}
