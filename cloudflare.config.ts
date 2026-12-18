import { defineConfig } from "cf/config";

export default defineConfig({
    worker: {
        name: "mvv-sh",
        compatibilityDate: "2026-12-08",
        assets: { notFoundHandling: "404-page" },
    },
});
