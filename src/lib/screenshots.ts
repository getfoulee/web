import type { Locale } from "./i18n";

/** The app's App Store boards in public/captures/ (English under captures/en/),
 *  in store order, made by `npm run screenshots` from the app's own captures.
 *  The alt text gives the caption, then what the screen shows. */
export const screenshots = {
  fr: [
    { name: "home", alt: "« Ta série, chaque jour » : l'écran Aujourd'hui, 34 jours de série, l'objectif atteint avec 42 min d'activité, « Démarrer · Marche », les pas, les minutes, la dernière sortie et l'eau." },
    { name: "watch", alt: "« Ta sortie Watch, sur ton iPhone » : une course lancée sur l'Apple Watch, suivie sur l'iPhone avec sa durée, ses pas, sa distance et sa fréquence cardiaque." },
    { name: "outing", alt: "« Marche et course, chacune comptée » : le détail d'une sortie, sa frise de marche et de course, et sa fréquence cardiaque." },
    { name: "summary", alt: "« Ta semaine, en un bilan » : la série de 34 jours, 4 objectifs sur 4 tenus, les minutes de chaque jour et les sorties de la semaine." },
    { name: "garmin", alt: "« Ta Garmin aussi, en direct » : une sortie enregistrée par une montre Garmin, suivie sur l'iPhone." },
    { name: "streak", alt: "« Ta série, mois après mois » : le bilan du mois, 10 objectifs sur 10 et le calendrier des jours tenus." },
    { name: "session", alt: "« Sans montre, l'iPhone suffit » : une marche en cours sur l'iPhone, l'anneau des 12 minutes avant l'objectif, la distance et le parcours." },
    { name: "hydration", alt: "« Ton eau, verre après verre » : 1,5 L sur 2, en avance sur ton rythme, les quantités en une tape et les verres de la journée." },
    { name: "stats", alt: "« Tes progrès, jour après jour » : les pas de chaque jour de la semaine face à l'objectif." },
    { name: "weather", alt: "« La météo, avant de sortir » : 21 °C, ensoleillé, et un conseil : idéal pour sortir." },
  ],
  en: [
    { name: "home", alt: "“Your streak, every day”: the Today screen, a 34-day streak, the goal reached with 42 active minutes, “Start · Walk”, steps, minutes, the last outing and water." },
    { name: "watch", alt: "“Your Watch outing, on your iPhone”: a run started on Apple Watch, followed on the iPhone with its time, steps, distance and heart rate." },
    { name: "outing", alt: "“Walk and run, each one counted”: an outing's detail, its walk and run timeline, and its heart rate." },
    { name: "summary", alt: "“Your week, in one recap”: the 34-day streak, 4 goals out of 4 met, each day's minutes and the week's outings." },
    { name: "garmin", alt: "“Your Garmin too, live”: an outing recorded by a Garmin watch, followed on the iPhone." },
    { name: "streak", alt: "“Your streak, month after month”: the month's recap, 10 goals out of 10 and the calendar of days met." },
    { name: "session", alt: "“No watch? Your iPhone will do”: a walk in progress on the iPhone, the ring of 12 minutes to the goal, the distance and the route." },
    { name: "hydration", alt: "“Your water, glass by glass”: 1.5 L out of 2, ahead of your pace, one-tap amounts and the day's glasses." },
    { name: "stats", alt: "“Your progress, day after day”: each day's steps this week against the goal." },
    { name: "weather", alt: "“The weather, before you head out”: 21 °C, sunny, and a tip: ideal to head out." },
  ],
} as const satisfies Record<Locale, readonly { name: string; alt: string }[]>;

/** Where a board's WebP files live for `locale`. */
export const screenshotFolder = (locale: Locale) => (locale === "en" ? "/captures/en" : "/captures");

/** Whether the captures (public/captures/, and the press kit's screens) show the
 *  app as it is. They date from v1.72.0, before the iPhone's redesign, so the home
 *  page and the press kit leave them out. Set to true with the next
 *  `npm run screenshots`, the alt texts above rewritten after the new boards. */
export const screenshotsAreCurrent: boolean = false;
