// The share card: the brand visual with a title, the platforms and the page's
// address, as a 1200 × 630 PNG. The build draws one per page (see
// src/integrations/share-images.ts); `npm run assets` draws the press kit's.
import sharp from "sharp";

const icon = "assets/app-icon.png";

/** The icon with iOS-like rounded corners, for places that don't round it.
 *  @param {number} size */
export async function rounded(size) {
  const radius = Math.round(size * 0.225);
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" ry="${radius}"/></svg>`);
  return sharp(icon)
    .resize(size, size)
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

/** DM Sans, the app's face, from the files the app embeds: the machine that
 *  builds the site does not have it. */
const fonts = { 400: "assets/fonts/DMSans-Regular.ttf", 700: "assets/fonts/DMSans-Bold.ttf" };

/** The two themes of the card. Copies of global.css tokens (--bg, --text,
 *  --text-2, --minutes, --minutes-text). */
const themes = {
  dark: { bg: "#17101f", text: "#fbf7f0", sub: "#b8aec4", mark: "#ff6036", link: "#ff7a55" },
  light: { bg: "#fbf7f0", text: "#241731", sub: "#5f566b", mark: "#e8521f", link: "#b83a14" },
};

/** The line under the title, in the page's language. */
const platforms = {
  fr: "Foulée · iPhone, Apple Watch et Garmin",
  en: "Foulée · iPhone, Apple Watch and Garmin",
};

/** Title sizes from largest down, with the characters a line holds left of the icon. */
const sizes = [
  { size: 92, chars: 15 },
  { size: 76, chars: 18 },
  { size: 64, chars: 22 },
];

/** `text` cut into lines of at most `chars` characters, between words.
 *  @param {string} text @param {number} chars */
function wrap(text, chars) {
  const lines = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= chars) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** @param {string} text */
const escape = (text) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** One line of text as an image, its top left corner at `left`, `baseline` given
 *  for the bottom of the letters.
 *  @param {{ text: string, size: number, weight: 400 | 700, color: string, left: number, baseline: number, scale: number }} line */
async function textLine({ text, size, weight, color, left, baseline, scale }) {
  // At 72 dpi a point is a pixel. The « x » measures the baseline, whatever the line's own letters.
  const draw = (content) =>
    sharp({ text: { text: `<span foreground="${color}" letter_spacing="${Math.round(size * scale * -20)}">${escape(content)}</span>`, font: `DM Sans ${weight === 700 ? "Bold " : ""}${Math.round(size * scale)}`, fontfile: fonts[weight], dpi: 72, rgba: true, wrap: "none" } })
      .png()
      .toBuffer({ resolveWithObject: true });
  const [line, tall] = await Promise.all([draw(text), draw("Hx")]);
  // The image is cropped to its ink: letters that go under the baseline or above the capitals move it.
  const below = /[gjpqy,;ç]/.test(text) ? (await draw("Hxg")).info.height - tall.info.height : 0;
  return { input: line.data, left: Math.round(left * scale), top: Math.round(baseline * scale - line.info.height + below) };
}

/** The card for `title` and the page at `address` (getfoulee.app/…), drawn at
 *  `scale`, as PNG, in `locale`: the app's two tracks run under the icon, and
 *  the last line of the title is said in Piste.
 *  @param {{ title: string, address: string, theme?: "dark" | "light", scale?: number, locale?: "fr" | "en" }} card */
export async function shareCard({ title, address, theme = "dark", scale = 1, locale = "fr" }) {
  const c = themes[theme];
  const fit = sizes.find(({ chars }) => wrap(title, chars).length <= 2) ?? sizes.at(-1);
  const lines = wrap(title, fit.chars);
  const leading = Math.round(fit.size * 1.09);
  const texts = [
    ...lines.map((text, index) => ({ text, size: fit.size, weight: 700, color: index === lines.length - 1 ? c.mark : c.text, baseline: 340 - (lines.length - 1 - index) * leading })),
    { text: platforms[locale], size: 32, weight: 400, color: c.sub, baseline: 410 },
    { text: address, size: 28, weight: 700, color: c.link, baseline: 456 },
  ];

  const background = Buffer.from(`
<svg width="${1200 * scale}" height="${630 * scale}" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${c.bg}"/>
  <g fill="none" stroke-width="30" stroke-linecap="round">
    <path d="M60 660 L82 598 Q106 530 180 530 L1230 530" stroke="#ff6036"/>
    <path d="M150 660 L160 632 Q178 586 230 586 L1230 586" stroke="${theme === "dark" ? "#c5afff" : "#7254d6"}"/>
  </g>
</svg>`);

  return sharp(background)
    .composite([
      ...(await Promise.all(texts.map((line) => textLine({ ...line, weight: line.weight === 700 ? 700 : 400, left: 80, scale })))),
      { input: await rounded(280 * scale), left: 850 * scale, top: 140 * scale },
    ])
    .png()
    .toBuffer();
}
