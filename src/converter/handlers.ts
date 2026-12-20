import type { OpenToken } from "./tokenizer.ts";

export function renderLink(link: OpenToken, text: string): string {
    const href = link.attributes.href;
    if (typeof href !== "string") return text;

    return `[${text}](${href})`;
}

export function renderImg(img: OpenToken): string {
    const { src, alt } = img.attributes;

    if (alt === "") return "";
    if (typeof src !== "string") return typeof alt === "string" ? alt : "";

    return `![${alt ?? ""}](${src})`;
}

export type ListState = {
    type: "ul" | "ol";
    counter: number;
    indent: number;
};

function listMarker(list: ListState): string {
    return list.type === "ol" ? `${list.counter}. ` : "- ";
}

export function renderListTag(
    tag: "ul" | "ol" | "li",
    type: "open" | "close",
    stack: ListState[],
    output: string,
): string {
    const current = stack.at(-1);

    if (tag === "li") {
        if (!current) return output;
        if (type === "close") return output.trimEnd() + "\n";

        current.counter++;
        return output + " ".repeat(current.indent) + listMarker(current);
    }

    if (type === "close") {
        stack.pop();
        return stack.length === 0 ? output + "\n" : output;
    }

    // Align child markers with the first character of the parent item's text.
    const indent = current ? current.indent + listMarker(current).length : 0;
    stack.push({ type: tag, counter: 0, indent });

    const before = output.trimEnd();
    if (!before) return "";
    return before + (current ? "\n" : "\n\n");
}
