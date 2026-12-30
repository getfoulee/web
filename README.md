# getfoulee.app

The marketing site of [Foulée](https://github.com/getfoulee/foulee), the iPhone, Apple Watch and Garmin app that keeps a daily walking and running streak going.

Static [Astro](https://astro.build) site, French only like the app, hosted on Cloudflare. Light and dark themes, like the app: it follows the device, and the switch in the header overrides it (remembered in localStorage until it lands back on the device's theme).

## Run locally

Node 22.23.4 or later (CI runs the latest 22 from `.node-version`).

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/
```

## Layout

```
src/
├── pages/            # One file per page: /, /assistance, /assistance/garmin, /confidentialite, /mentions-legales, 404
├── components/       # The phone and watch mockups, store buttons, icons, header, footer
├── layouts/          # Base (head, meta, scroll reveal) and Prose (long-form pages)
├── content/          # Copies of the app's privacy policy and Garmin FAQ
├── lib/site.ts       # Every outside link: App Store, Connect IQ, GitHub, contact
└── styles/global.css # The app's palette and type, as CSS tokens
public/               # Icons, social card, _headers, robots.txt
assets/app-icon.png   # Source of the generated icons
```

The visuals are the app's own screens redrawn in HTML and CSS, with its identity (`FouleeDesignSystem` and ADR 0038 in the app repo): Encre, Piste, Lilas, Soleil and Ivoire, one role each, DM Sans, the goal card's two tracks and the sport illustrations. The watches keep their own look, as in the app. In `global.css`, a color that changes with the theme is a `light-dark()` pair.

## Content kept in sync with the app

The app repository is the source of truth:

- `src/content/privacy.md` is `docs/privacy.md`;
- `src/content/faq-garmin.md` is `docs/faq-garmin.md`, with its link to the policy pointing at `/confidentialite`.

`npm run sync` copies them again from `../foulee` (or the checkout given as `npm run sync -- <path>`). Every morning, the Sync workflow does the same from the app's `main` and opens a pull request when they differ.

## Icons and share cards

`node scripts/import-identity.mjs <foulee>` copies the app's icon, sport illustrations and DM Sans from a checkout of the app. `node scripts/capture-demo.mjs` takes the picture of the demo shown without JavaScript, from the built site.

The App Store captures (`public/captures/`) and the press kit's screens date from v1.72.0, before the iPhone's redesign: the site leaves them out until `npm run screenshots` brings new ones and `screenshotsAreCurrent` in `src/lib/screenshots.ts` is set to `true`.

`npm run assets` regenerates the favicons, the touch icon and the press kit visuals from `assets/app-icon.png`. The outputs are committed.

Every build draws each page's share card (1200 × 630) in `dist/partage/`, from the page's title and address (`src/integrations/share-images.ts`). A new page gets its card with nothing to add.

## Checks

```sh
npm run check     # astro check: types and templates
npm run build
npm test          # the built site: every page present, every internal link resolves, metadata on each page
npm run lighthouse  # every page, mobile then desktop: performance, accessibility, best practices and SEO at 95 or more
npm run test:a11y   # axe on every page and the keyboard paths, light and dark (Playwright)
npm run test:visual # every page at 375 px and 1440 px, light and dark, against its reference screenshot
```

`npm run lighthouse` needs Chrome; point `CHROME_PATH` at another Chromium browser (Edge) if Chrome is not installed. The reports land in `.lighthouseci/`, and CI audits mobile and desktop in two parallel jobs and keeps their reports as the `lighthouse-mobile` and `lighthouse-desktop` artifacts of each run. `npm run lighthouse:mobile` or `npm run lighthouse:desktop` runs one of them.

`npm run test:a11y` and `npm run test:visual` serve `dist/` with `astro preview` on port 4322. The first time, download their browser with `npx playwright install chromium`.

The reference screenshots in `tests/__screenshots__/` are CI's Linux rendering: fonts differ on macOS and Windows, so compare there only inside Linux. When a pull request fails the comparison, its `screenshot-diffs` artifact holds the capture, the reference and their difference for each page. To accept a change on purpose, run the CI workflow by hand on the branch with « update-screenshots » ticked (`gh workflow run ci.yml --ref <branch> -f update-screenshots=true`): it commits the new references to the branch and runs CI again on them. The Sync workflow does this by itself: its pull request already holds the references its copies change.

## Deploy

GitHub Actions (`.github/workflows/ci.yml`) runs the checks above on every push and pull request, then deploys `dist/` to the Cloudflare Pages project `getfoulee` with Wrangler:

- a push to `main` goes to production, getfoulee.app;
- a pull request gets a preview URL, shown in the run summary and on the `preview` environment.

The workflow needs two repository secrets: `CLOUDFLARE_API_TOKEN` (a token with the **Account › Cloudflare Pages › Edit** permission) and `CLOUDFLARE_ACCOUNT_ID`. The first run creates the Pages project; the custom domain `getfoulee.app` is attached once, by hand, in the project's **Custom domains** tab.

`public/_headers` sets the security headers and the long cache on `/_astro/*`.

### www

`www.getfoulee.app` answers with a permanent redirect to `getfoulee.app`, keeping the path and the query string, so the site lives at one address only. Pages' `_redirects` cannot match a hostname, so the redirect is a rule of the `getfoulee.app` zone, set by hand in the Cloudflare dashboard under **Rules › Redirect Rules**:

- **Name**: `www → getfoulee.app`;
- **If incoming requests match**: custom filter expression `(http.host eq "www.getfoulee.app")`;
- **Then**: URL redirect, type **Dynamic**, expression `concat("https://getfoulee.app", http.request.uri.path)`, status code **301**, **Preserve query string** checked.

The rule only runs when the `www` DNS record is proxied (orange cloud). To check it:

```sh
curl -sI "https://www.getfoulee.app/assistance?x=1"   # 301, location: https://getfoulee.app/assistance?x=1
curl -sI "http://www.getfoulee.app/"                  # 301 to https://getfoulee.app/, in at most two hops
```

## Search engines

The site is registered in Google Search Console and in Bing Webmaster Tools. Both read the sitemap `https://getfoulee.app/sitemap-index.xml`, generated by `@astrojs/sitemap` and also named in `public/robots.txt`.

- **Google**: a **domain property** (`getfoulee.app`, which covers `www` and both protocols). Ownership is proven by a `TXT` record on `@` in the Cloudflare DNS of `getfoulee.app` (`google-site-verification=…`). Keep that record: removing it loses the property. The sitemap is submitted under **Indexation › Sitemaps**.
- **Bing**: the site `https://getfoulee.app/`, imported from Google Search Console (**Import your sites from GSC**, read-only access to Search Console). Bing checks the verification through that access, so there is no Bing DNS record. The sitemap is submitted under **Sitemaps**.

Where to read the results:

- Search queries, clicks and positions: Search Console **Performance**, Bing **Search Performance**.
- Indexing errors and excluded pages: Search Console **Indexation › Pages**, Bing **Site Explorer**. The `*.pages.dev` previews answer `noindex` on purpose and are not registered.
- One page's state, or a request to crawl it again: Search Console **URL Inspection**, Bing **URL Inspection**.
