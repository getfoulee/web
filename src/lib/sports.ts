// The sport families in src/content/sports/, one JSON file each, through the
// content collection (src/content.config.ts).
import { getCollection } from "astro:content";
import type { Locale } from "./i18n";

/** The families in their order, each with its text in `locale`. */
export async function sports(locale: Locale) {
  return (await getCollection("sports"))
    .sort((a, b) => a.data.order - b.data.order)
    .map(({ data }) => ({ tint: data.tint, icon: data.icon, illustration: data.illustration, ...data[locale] }));
}

export type Sport = Awaited<ReturnType<typeof sports>>[number];
