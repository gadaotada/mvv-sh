export const projects = [
    {
        id: "wallet",
        screens: ["overview", "plans"],
        dates: { developmentStarted: "2026-06", migrationCompletedAround: "2026-10" },
        technologies: [
            "ai", "nextjs", "ssg", "mdx", "f5", "i18nrouter",
            "aiskills", "react", "tailwind", "webp", "lighthouse",
            "seo", "newsseo", "sitemap", "htaccess", "apache",
            "php", "vitest", "gitlab", "jenkins",
        ],
    },
    {
        id: "banking",
        screens: ["overview", "accounts", "transfer"],
        dates: {
            researchAround: "2025-10",
            developmentStarted: ["2026-01", "2026-02"],
            publicLaunch: ["2026-04", "2026-05"],
        },
        technologies: [
            "ai", "react", "tanstack", "domains", "playwright", "nginx",
            "angular", "typescript", "vite", "zustand", "axios",
            "tailwind", "uilibrary", "i18n", "analytics", "recaptcha",
            "vitest", "gitlab", "jenkins",
        ],
    },
    {
        id: "bonus",
        screens: ["overview", "performance", "developer", "tablet"],
        dates: { startedAround: "2024-01", firstReleaseAround: "2024-04" },
        ongoing: true,
        technologies: [
            "electron", "react", "kiosk", "java", "spring", "oracle",
            "typescript", "vite", "tailwind", "nodejs", "electronbuilder",
            "devtools", "vendorapi", "liquibase", "slf4j", "zenworks",
            "gitlab", "jenkins", "nginx",
        ],
    },
    {
        id: "credit",
        screens: ["mortgage", "consumer", "card", "overdraft"],
        dates: { developmentStarted: "2023-02" },
        ongoing: true,
        technologies: [
            "nextjs", "react", "uilibrary", "express", "integrations", "partners",
            "typescript", "tailwind", "axios", "zustand", "redux", "vite",
            "googleanalytics", "recaptcha", "gitlab", "jenkins",
        ],
    },
    {
        id: "vouchers",
        screens: ["overview", "portal"],
        dates: { approximatePeriod: ["2024-08", "2025-01"] },
        technologies: [
            "remix", "reactrouter", "react", "typescript", "tailwind", "ssr",
            "axios", "recaptcha", "gitlab", "jenkins",
        ],
    },
    {
        id: "tours",
        screens: ["overview", "customers", "contracts", "payments"],
        dates: { startedAround: "2022-06", launched: "2022-12" },
        technologies: [
            "nextjs", "react", "nodejs", "mariadb", "jwt", "banking",
            "typescript", "tailwind", "mysql2", "suneditor", "nodemailer",
            "repositories", "github", "vps",
        ],
    },
    {
        id: "smarty",
        example: "../components/smarty-num",
        repository: "https://github.com/gadaotada/smarty-num",
        dates: { repositoryCreated: "2026-07" },
        technologies: ["typescript", "nodejs", "vitest", "github"],
    },
] as const;
