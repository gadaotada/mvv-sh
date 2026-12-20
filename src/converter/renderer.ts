import type { OpenToken, Token } from "./tokenizer.ts";
import { renderImg, renderLink, renderListTag, type ListState } from "./handlers.ts";

const ignoredTags = new Set(["head", "script", "style", "svg", "form", "button", "template"]);
const blocks = new Set([
    "p", "div", "section", "address", "figure", "figcaption", "summary", "legend", "label",
]);
const headings: Record<string, string> = { h1: "# ", h2: "## ", h3: "### " };
const emphasis: Record<string, string> = { strong: "**", b: "**", em: "*", i: "*" };

function isIgnored(token: OpenToken): boolean {
    return ignoredTags.has(token.tag)
        || "hidden" in token.attributes
        || token.attributes["aria-hidden"] === "true";
}

// Full pages use only <main>. Fragments without it render directly.
function pageContent(tokens: Token[]) {
    const main = tokens.findIndex(token => token.type === "open" && token.tag === "main");
    if (main === -1) return tokens;

    const end = tokens.findIndex(token => token.type === "close" && token.tag === "main");
    return tokens.slice(main, end === -1 ? tokens.length : end);
}

function* visibleTokens(tokens: Token[]) {
    let hiddenDepth = 0;
    for (const token of pageContent(tokens)) {
        if (token.type === "open" && (hiddenDepth || isIgnored(token))) {
            if (!token.selfClosing) hiddenDepth++;
            continue;
        }
        if (hiddenDepth) {
            if (token.type === "close") hiddenDepth--;
            continue;
        }
        yield token;
    }
}

function renderText(text: string, output: string): string {
    const value = text.replaceAll(/\s+/g, " ");
    if (!output || output.endsWith(" ") || output.endsWith("\n")) return value.trimStart();
    return value;
}

function paragraphBreak(output: string): string {
    const content = output.trimEnd();
    return content ? content + "\n\n" : "";
}

type TagToken = Exclude<Token, { type: "text" }>;
type Span = { token: OpenToken; start: number };

function renderSpan(token: TagToken, spans: Span[], output: string): string {
    if (token.type === "open") {
        if (!token.selfClosing) spans.push({ token, start: output.length });
        return output;
    }

    const span = spans.pop();
    if (!span) return output;
    const before = output.slice(0, span.start);
    const text = output.slice(span.start).trim();
    if (!text) return before;

    const tag = span.token.tag;
    if (tag === "a") return before + renderLink(span.token, text);
    if (tag === "blockquote") {
        const quote = text.split("\n").map(line => "> " + line).join("\n");
        return paragraphBreak(before) + quote + "\n\n";
    }

    const marker = emphasis[tag];
    return before + marker + text + marker;
}

function renderTag(token: TagToken, output: string, inList: boolean) {
    const { tag, type } = token;
    if (tag === "img" && type === "open") return output + renderImg(token);
    if (tag === "br") return output + "  \n";
    if (Object.hasOwn(headings, tag)) {
        return paragraphBreak(output) + (type === "open" ? headings[tag] : "");
    }
    if (!inList && blocks.has(tag)) return paragraphBreak(output);
    return output;
}

function adjacentLinks(previous: Token | undefined, token: Token): boolean {
    return previous?.type === "close" && previous.tag === "a"
        && token.type === "open" && token.tag === "a";
}

export function renderMarkdown(tokens: Token[]): string {
    let output = "";
    const spans: Span[] = [];
    const listStack: ListState[] = [];

    let previous: Token | undefined;
    for (const token of visibleTokens(tokens)) {
        if (adjacentLinks(previous, token)) output += " ";
        previous = token;
        if (token.type === "text") {
            output += renderText(token.value, output);
            continue;
        }

        const { tag } = token;
        if (tag === "ul" || tag === "ol" || tag === "li") {
            output = renderListTag(tag, token.type, listStack, output);
        } else if (tag === "a" || tag === "blockquote" || Object.hasOwn(emphasis, tag)) {
            output = renderSpan(token, spans, output);
        } else {
            output = renderTag(token, output, listStack.length > 0);
        }
    }

    return output.replaceAll(/\n{3,}/g, "\n\n");
}
