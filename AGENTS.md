# MVV portfolio

## Where changes belong

- `src/` contains the editable site and development server. Start with `src/app.ts` for Express and `src/dev/` for hot reload. The dev server serves external CSS and readable JavaScript.
- `src/pages.ts` declares routes, page styles, deferred scripts and the extra Eta components Tailwind must scan. Keep the Bulgarian and English routes on the same page config. Shared layout components are listed in `src/resources/app.css`.
- `src/render.ts` renders Eta with prepared assets. Keep templates, translations, source CSS and original PNGs under `src/`. Keep template helpers in `src/helpers/`.
- `src/site.ts` defines public URLs shared by HTML and the sitemap. `src/metadata.ts` prepares localized head tags and JSON-LD. The portfolio and its structured list use the same entries in `src/projects.ts`.
- `public/` holds authored browser scripts and static files. Browser scripts use strict mode. The build inlines app and contact code, minifies deferred scripts and copies the other static files.
- `scripts/` owns command-line tasks. Both the dev server and the static build use the asset helpers in `scripts/assets/`. Keep these helpers free of startup side effects. Keep Sharp in `scripts/images.ts` and production assembly in `scripts/build.ts`.
- `.cache/` holds disposable generated images. `dist/` is the complete static deployment. Both directories are generated and ignored by Git. Deploy only `dist/`.

## Running the site

Use the project's npm scripts and native TypeScript execution (tested with Node 26).

- `npm run dev` prepares project images once, then starts the watched server on port 3000. Regular source edits restart the server without rerunning Sharp.
- `npm run images` refreshes AVIF and WebP project images and generates localized social PNGs from `src/templates/social.eta`. Run it after editing source PNGs or preview artwork and copy during a dev session.
- `npm run build` refreshes images, rebuilds `dist/`, and writes localized pages, redirects, 404s, the tide sprite, the project brief ZIP and crawler files. Tailwind compiles once per page and the two languages reuse the minified CSS.
- The default public origin is `https://mvv.sh`. To override it, set `SITE_URL` and run a full build. `npm run sitemap` only regenerates sitemap.xml, robots.txt and llms.txt.

## Manual deployment

- Run `npm run build` when you need fresh files. Validate the existing `dist/` without publishing with `npm run deploy -- --dry-run`.
- Sign in with `npx cf auth login`. Run `npm run deploy` to upload the existing `dist/` to Cloudflare Workers Static Assets. This skips the build and requires no Git push.
- `cloudflare.config.ts` names the Worker `mvv-sh` and enables localized 404 pages. After the first upload, connect `mvv.sh` in the Worker's Domains & Routes settings.

## Verification

- Use `npm run typecheck` and SonarLint for TypeScript and browser code. Keep the existing ESLint configuration unless the owner asks to change it.
- Run `npm run budget` after changing the build, templates, CSS, scripts or assets. It builds first and checks both languages at desktop, tablet and phone sizes in Chrome. Set `CHROME_PATH` when needed.
- `npm run check:seo` builds the site and checks static head tags, JSON-LD, language alternatives, sitemap entries, social images and 404 indexing directives in Chrome.
- The HTML response targets 13,000 bytes with Brotli and has a 14,000-byte limit with Brotli and Gzip. The home page may load up to 25,000 bytes including deferred assets. Projects is report-only. Measurements exclude headers and assume compression at the hosting layer.
- Keep production pages free of external render blockers, dev-only code, original PNGs and stale project images.
