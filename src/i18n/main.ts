import { bg_dict, en_dict, type Dictionary, type TranslationKey } from "./dicts/index.ts";

export const SUPPORTED_LANGS = ["en", "bg"] as const;
export type Lang = typeof SUPPORTED_LANGS[number];
export const DEFAULT_LANG = SUPPORTED_LANGS[0];

const translations = {
    en: en_dict,
    bg: bg_dict,
} satisfies Record<Lang, Dictionary>;

function isLang(value: string): value is Lang {
    return Object.hasOwn(translations, value);
}

export function getLang(pathname: string | undefined): Lang {
    const segment = pathname?.split("/").find(Boolean);
    return segment && isLang(segment) ? segment : DEFAULT_LANG;
}

type TParams = Record<string, string | number>;
export function createTranslations(lang: Lang): (key: TranslationKey, params?: TParams) => string {
    const dict = translations[lang];
    return (key, params) => {
        const translation = dict[key];
        if (!translation) return key;

        if (!params) return translation;

        return translation.replace(/\{([^{}]+)\}/g, (match, param: string) => {
            return Object.hasOwn(params, param) ? String(params[param]) : match;
        });
    };
}

export type Translator = ReturnType<typeof createTranslations>;

export function localizePath(path: string, lang: Lang): string {
    const segments = path.split("/").filter(Boolean);
    if (segments[0] && isLang(segments[0])) segments.shift();

    const basePath = "/" + segments.join("/");

    if (lang === DEFAULT_LANG) return basePath;

    return `/${lang}${basePath}`;
}
