import { decodeEntities } from "./entities.ts";

const VOID_ELEMENTS = new Set([
    "area", "base", "br", "col", "embed", "hr", "img",
    "input", "link", "meta", "source", "track", "wbr",
]);

type TokenType = "open" | "close" | "text";
export type OpenToken = {
    type: "open";
    tag: string;
    attributes: Record<string, string | boolean>;
    selfClosing: boolean;
}
type CloseToken = {
    type: "close";
    tag: string;
}
type TextToken = {
    type: "text";
    value: string;
}

export type Token = OpenToken | CloseToken | TextToken;

class TokenFactory {
    getNewToken<T extends TokenType>(type: T): Extract<Token, { type: T }>;

    getNewToken(type: TokenType): Token {
        switch (type) {
            case "open":
                return { type, tag: "", attributes: {}, selfClosing: false };
            case "close":
                return { type, tag: "" };
            case "text":
                return { type, value: "" };
        }
    }
}

const tf = new TokenFactory();

export function tokenize(html: string): Token[] {
    const tokens: Token[] = [];

    const end = html.length;
    let cp = 0;
    while (cp < end) {
        if (html.startsWith("<!--", cp)) {
            const close = html.indexOf("-->", cp + 4);
            cp = close === -1 ? end : close + 3;
            continue;
        }

        if (html[cp] !== "<") {
            const { token, curr_end } = parseText(html, cp, end);
            tokens.push(token);
            cp = curr_end;
            continue;
        }

        const isClosing = html[cp + 1] === "/";
        const tagStart = cp + (isClosing ? 2 : 1);
        const curr_end = findTagEnd(html, tagStart);
        if (curr_end === -1) {
            cp++;
            continue;
        }

        const token = parseRawTag(html, isClosing, tagStart, curr_end);
        tokens.push(token);
        cp = skipRawText(html, curr_end + 1, token);
    }

    return tokens;
}

// Inline CSS and JS can contain "<" and strings that look like HTML tags.
function skipRawText(html: string, start: number, token: OpenToken | CloseToken) {
    if (token.type === "close" || token.selfClosing) return start;
    const { tag } = token;
    if (tag !== "script" && tag !== "style") return start;
    const close = tag === "script" ? /<\/script\s*>/gi : /<\/style\s*>/gi;
    close.lastIndex = start;
    return close.exec(html)?.index ?? html.length;
}

function parseRawTag(html: string, isClosing: boolean, tagStart: number, curr_end: number) : OpenToken | CloseToken {
    const temp = tf.getNewToken(isClosing ? "close" : "open");
    const rawTag = html.slice(tagStart, curr_end).trimEnd();
    const hasTrailingSlash = rawTag.endsWith("/");
    const tagPart = hasTrailingSlash ? rawTag.slice(0, -1).trimEnd() : rawTag;

    const fb = tagPart.search(/\s/);
    temp.tag = (fb === -1 ? tagPart : tagPart.slice(0, fb)).toLowerCase();

    if (temp.type === "open") {
        temp.selfClosing = hasTrailingSlash || VOID_ELEMENTS.has(temp.tag);
        if (fb !== -1) temp.attributes = parseTags(tagPart, fb + 1);
    }

    return temp;
}

function parseText(html: string, cp: number, end: number) {
    let curr_end = html.indexOf("<", cp);
    if (curr_end === -1) curr_end = end;

    const temp = tf.getNewToken("text");
    temp.value = decodeEntities(html.slice(cp, curr_end));

    return { token: temp, curr_end };
}

function findTagEnd(html: string, start: number): number {
    let activeQuote: "'" | '"' | null = null;

    for (let i = start; i < html.length; i++) {
        const char = html[i];
        if (!activeQuote && (char === "'" || char === '"')) {
            activeQuote = char;
            continue;
        }

        if (activeQuote && char === activeQuote) {
            activeQuote = null;
            continue;
        }

        if (!activeQuote && char === ">") return i;
    }

    return -1;
}

function parseTags(input: string, fb: number) {
    const attributes: Record<string, string | boolean> = {};
    for (const attr of parseAttr(input.slice(fb))) {
        const firstEql = attr.indexOf("=");
        if (firstEql === -1) {
            attributes[attr.toLowerCase()] = true;
            continue;
        }

        const key = attr.slice(0, firstEql).toLowerCase();
        const raw = attr.slice(firstEql + 1);
        const quoted = raw.startsWith('"') || raw.startsWith("'");
        const value = quoted ? raw.slice(1, -1) : raw;
        attributes[key] = decodeEntities(value);
    }
    return attributes;
}

function parseAttr(attrs: string) {
    const attributes: string[] = [];

    let activeQuote: "'" | '"' | null = null;
    let buffer = "";

    for (const char of attrs) {
        if (!activeQuote && (char === "'" || char === '"')) {
            activeQuote = char;
        } else if (char === activeQuote) {
            activeQuote = null;
        }

        if (!activeQuote && /\s/.test(char)) {
            if (buffer.length > 0) attributes.push(buffer);
            buffer = "";
            continue;
        }

        buffer += char;
    }

    if (buffer.length > 0) attributes.push(buffer);
    return attributes;
}
