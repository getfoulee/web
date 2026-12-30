// Imports the app's identity from a checkout of getfoulee/foulee:
//
//   node scripts/import-identity.mjs <foulee>
//
// - the icon → assets/app-icon.png (then `npm run assets` for everything drawn from it);
// - the symbol is drawn in src/components/BrandMark.astro, from FouleeMark.svg;
// - the 18 sport illustrations → public/illustrations/<SportID>-<width>.webp;
// - DM Sans (SIL Open Font License) → assets/fonts/, for the share cards. The
//   pages load the Latin subsets in src/assets/fonts/, made from these files:
//   pyftsubset <file>.ttf --flavor=woff2 --layout-features='*'
//     --unicodes=U+0000-017F,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212
// The outputs are committed so a build never needs the app.
import { copyFile, mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const source = process.argv[2];
if (!source) throw new Error("usage: node scripts/import-identity.mjs <foulee>");
const resources = join(source, "Foulee/Resources");

await copyFile(join(resources, "Assets.xcassets/AppIcon.appiconset/AppIcon.png"), "assets/app-icon.png");

await mkdir("assets/fonts", { recursive: true });
for (const file of ["DMSans-Regular.ttf", "DMSans-Bold.ttf", "OFL.txt"]) await copyFile(join(resources, "Fonts", file), `assets/fonts/${file}`);

const illustrations = join(resources, "FouleeSports.xcassets");
await mkdir("public/illustrations", { recursive: true });
const sports = (await readdir(illustrations)).flatMap((name) => name.match(/^FouleeSport_(\w+)\.imageset$/)?.[1] ?? []);
await Promise.all(
  sports.flatMap((sport) =>
    [640, 1296].map((width) =>
      sharp(join(illustrations, `FouleeSport_${sport}.imageset`, `${sport}@3x.jpg`))
        .resize(width)
        .webp({ quality: 78 })
        .toFile(`public/illustrations/${sport}-${width}.webp`),
    ),
  ),
);
console.log(`Icon, symbol, DM Sans and ${sports.length} illustrations imported`);
