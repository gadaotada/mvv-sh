import { readFileSync } from "node:fs";
import { join } from "node:path";
import { shared } from "../../src/i18n/dicts/shared.ts";
import { tideTechnologies } from "../../src/helpers/tide-technologies.ts";
import { publicDir } from "../paths.ts";
import { escapeXml } from "./xml.ts";

// Keep the sprite's attribution and only the standalone symbols used on the home page.
export function tideSprite(): string {
    const source = readFileSync(join(publicDir, "images/technologies.svg"), "utf8");
    const labels = new Map<string, string>(tideTechnologies.map(id => [id, shared[`tech.${id}`]]));
    const svg = source.replace(/<symbol id="([^"]+)".*?<\/symbol>/gs, (symbol, id: string) => {
        const label = labels.get(id);
        if (!label) return "";
        labels.delete(id);
        return symbol.replace("<symbol ", `<symbol aria-label="${escapeXml(label)}" `);
    });
    if (labels.size) throw new Error(`Missing tide icons: ${[...labels.keys()].join(", ")}`);
    return svg;
}
