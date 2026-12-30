import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** A label and its text: a highlight, a figure, a device and what it records. */
const pair = z.tuple([z.string(), z.string()]);

/** One language of a sport family: its page, and its card on the home page. */
const sportText = z.object({
  /** The page's address under /sports (French) or /en/sports (English). */
  slug: z.string().regex(/^[a-z-]+$/),
  name: z.string(),
  title: z.string(),
  description: z.string(),
  lead: z.string(),
  /** The home page card's line. */
  summary: z.string(),
  sports: z.array(z.string()).min(1),
  /** The mockup: the session's line, its main figure and unit, three figures. */
  live: z.string(),
  main: pair,
  figures: z.array(pair).length(3),
  highlights: z.array(pair).min(1),
  devices: z.array(pair).min(1),
});

/** A sport family per file, in both languages: adding one adds its two pages,
 *  their hreflang pair (src/lib/sports.ts) and its card on the home page. */
const sports = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/sports" }),
  schema: z.object({
    order: z.number(),
    /** A colour token from global.css, after the app's ActivityPalette. */
    tint: z.enum(["walk", "run", "ride", "swim", "training", "snow"]),
    icon: z.enum(["walk", "run", "bike", "swim", "dumbbell", "snow"]),
    /** Its picture in public/illustrations/, a SportID of the app. */
    illustration: z.string().regex(/^[a-zA-Z]+$/),
    fr: sportText,
    en: sportText,
  }),
});

export const collections = { sports };
