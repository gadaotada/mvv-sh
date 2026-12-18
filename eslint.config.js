import { defineConfig } from "eslint/config";
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import sonarjs from "eslint-plugin-sonarjs";

export default defineConfig([
    {
        ignores: ["dist/**", "node_modules/**"],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    sonarjs.configs.recommended,
    {
        files: ["public/js/**/*.js"],
        languageOptions: {
            sourceType: "script",
            globals: globals.browser,
        },
        rules: {
            strict: ["error", "global"],
        },
    },
]);
