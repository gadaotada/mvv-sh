// Named references used by the templates, plus decimal and hexadecimal references.
const entities = new Map(Object.entries({
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    ndash: "–",
    mdash: "—",
    hellip: "…",
    copy: "©",
}));

export function decodeEntities(value: string): string {
    return value.replaceAll(/&(#(?:[xX][\da-fA-F]+|\d+)|[a-zA-Z]+);/g, (match, name: string) => {
        if (!name.startsWith("#")) {
            return entities.get(name) ?? match;
        }

        const code = name[1]?.toLowerCase() === "x"
            ? Number.parseInt(name.slice(2), 16)
            : Number.parseInt(name.slice(1), 10);
        if (!code || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return "�";
        return String.fromCodePoint(code);
    });
}
