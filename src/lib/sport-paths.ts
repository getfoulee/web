// The sport families' addresses, read straight from src/content/sports/: the
// hreflang map in i18n.ts, which astro.config.mjs also loads for the sitemap,
// needs them before the content collection exists.
const files = import.meta.glob<{ fr: { slug: string }; en: { slug: string } }>("../content/sports/*.json", { eager: true, import: "default" });

/** French address → English address, for every sport family. */
export const sportTranslations: Record<string, string> = Object.fromEntries(
  Object.values(files).map((file) => [`/sports/${file.fr.slug}`, `/en/sports/${file.en.slug}`]),
);

/** A sport family's page in a language. */
export function sportPath(slug: string, locale: "fr" | "en"): string {
  return locale === "en" ? `/en/sports/${slug}` : `/sports/${slug}`;
}
