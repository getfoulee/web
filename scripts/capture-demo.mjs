// Takes the picture of the demo's Today screen the phone shows without
// JavaScript: public/apercus/demo-<locale>-<theme>.webp, from the built site.
//
//   npm run build && npm run preview &   then   node scripts/capture-demo.mjs [address]
//
// Run it again when the demo's Today screen changes; the outputs are committed.
import { chromium } from "@playwright/test";
import sharp from "sharp";

const address = process.argv[2] ?? "http://localhost:4321";
const browser = await chromium.launch();
await Promise.all(
  ["fr", "en"].flatMap((locale) =>
    ["light", "dark"].map(async (colorScheme) => {
      const context = await browser.newContext({ colorScheme, reducedMotion: "reduce", viewport: { width: 1300, height: 1000 }, deviceScaleFactor: 2.5 });
      const page = await context.newPage();
      await page.goto(`${address}${locale === "en" ? "/en" : "/"}`);
      // The page rounds the screen itself, and draws the status bar over the picture.
      await page.addStyleTag({ content: ".demo .screen { border-radius: 0 !important } .demo .status, .header { visibility: hidden }" });
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.querySelectorAll(".demo img")].map((image) => image.decode())]));
      const screen = await page.locator(".demo .app").screenshot();
      await sharp(screen).resize(660, 1434, { fit: "fill" }).webp({ quality: 82 }).toFile(`public/apercus/demo-${locale}-${colorScheme}.webp`);
    }),
  ),
);
await browser.close();
console.log("public/apercus/: 4 pictures of the demo");
