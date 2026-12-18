import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { zipSync } from "fflate";
import { publicDir } from "../paths.ts";

export const PROJECT_BRIEF_ZIP = "/downloads/project-brief.zip";

export async function createProjectBriefZip() {
    // Claude expects the skill directory at the root of the archive.
    const entry = "project-brief/SKILL.md";
    const skill = await readFile(join(publicDir, "downloads", entry));
    return Buffer.from(zipSync({ [entry]: skill }));
}
