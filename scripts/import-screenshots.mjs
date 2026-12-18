// Imports the app's own screenshots, made in getfoulee/foulee by
// `tools/capture_screenshots.sh` (French, then `--language en`) and
// `swift tools/compose_appstore_screenshots.swift` (with `--locale en-US`):
//
//   node scripts/import-screenshots.mjs <foulee>/appstore-screenshots
//
// - the App Store boards, caption and all, become the home page's screenshots:
//   public/captures/<name>-300.webp and -600.webp, English under captures/en/;
// - four raw screens per language become the press kit's: PNG in
//   public/presse/, with a light preview in public/apercus/.
// Run it from a checkout of the version the site describes; the outputs are
// committed so a build never needs the app.
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const source = process.argv[2];
if (!source) throw new Error("usage: node scripts/import-screenshots.mjs <foulee>/appstore-screenshots");

/** The boards, in store order: the composer's file names, without their number. */
const boards = ["home", "watch", "outing", "summary", "garmin", "streak", "session", "hydration", "stats", "weather"];
/** The raw screens of the press kit: capture → file name in each language. */
const pressScreens = [
  { capture: "01_home", fr: "accueil", en: "home" },
  { capture: "07_session", fr: "seance", en: "session" },
  { capture: "04_summary", fr: "bilan", en: "recap" },
  { capture: "08_hydration", fr: "hydratation", en: "hydration" },
];

await rm("public/captures", { recursive: true, force: true });
for (const [locale, input, output] of [
  ["fr", join(source, "iphone-6.9"), "public/captures"],
  ["en", join(source, "en-US/iphone-6.9"), "public/captures/en"],
]) {
  await mkdir(output, { recursive: true });
  for (const [index, name] of boards.entries()) {
    const file = join(input, `${String(index + 1).padStart(2, "0")}_${name}.png`);
    for (const width of [300, 600]) await sharp(file).resize(width).webp({ quality: 82 }).toFile(`${output}/${name}-${width}.webp`);
  }
  console.log(`${output}/: ${boards.length} boards (${locale})`);
}

for (const { capture, fr, en } of pressScreens) {
  for (const [raw, name, prefix] of [
    [join(source, "raw/iphone-6.9"), fr, "foulee-ecran"],
    [join(source, "en-US/raw/iphone-6.9"), en, "foulee-screen"],
  ]) {
    const file = join(raw, `${capture}.png`);
    await sharp(file).png({ compressionLevel: 9, palette: false }).toFile(`public/presse/${prefix}-${name}.png`);
    await sharp(file).resize(320).webp({ quality: 82 }).toFile(`public/apercus/${prefix}-${name}.webp`);
  }
}
console.log(`public/presse/: ${pressScreens.length * 2} screens, previews in public/apercus/`);
