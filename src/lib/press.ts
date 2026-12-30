/** The press kit in each language: what /presse and /en/press show and what their archives hold. */
import { site } from "./site";
import type { Locale } from "./i18n";
import { screenshotsAreCurrent } from "./screenshots";

/** The icons, the same in both kits. Files in public/presse/, made by `npm run assets`. */
const icons = {
  fr: [
    { file: "foulee-icone.png", title: "Icône", detail: "PNG, 1024 × 1024, carrée", preview: "/apercus/icone.webp", shape: "icon" },
    { file: "foulee-icone-arrondie.png", title: "Icône arrondie", detail: "PNG, 1024 × 1024, fond transparent", preview: "/apercus/icone.webp", shape: "icon" },
  ],
  en: [
    { file: "foulee-icone.png", title: "Icon", detail: "PNG, 1024 × 1024, square", preview: "/apercus/icone.webp", shape: "icon" },
    { file: "foulee-icone-arrondie.png", title: "Rounded icon", detail: "PNG, 1024 × 1024, transparent background", preview: "/apercus/icone.webp", shape: "icon" },
  ],
};

/** The app's screens, left out of the kit while they show an older design. */
const screens = {
  fr: [
    { file: "foulee-ecran-accueil.png", title: "Écran Aujourd'hui", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-ecran-accueil.webp", shape: "tall" },
    { file: "foulee-ecran-seance.png", title: "Écran d'une séance", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-ecran-seance.webp", shape: "tall" },
    { file: "foulee-ecran-bilan.png", title: "Écran du Bilan", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-ecran-bilan.webp", shape: "tall" },
    { file: "foulee-ecran-hydratation.png", title: "Écran de l'hydratation", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-ecran-hydratation.webp", shape: "tall" },
  ],
  en: [
    { file: "foulee-screen-home.png", title: "Today screen", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-screen-home.webp", shape: "tall" },
    { file: "foulee-screen-session.png", title: "Session screen", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-screen-session.webp", shape: "tall" },
    { file: "foulee-screen-recap.png", title: "Recap screen", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-screen-recap.webp", shape: "tall" },
    { file: "foulee-screen-hydration.png", title: "Hydration screen", detail: "PNG, 1320 × 2868", preview: "/apercus/foulee-screen-hydration.webp", shape: "tall" },
  ],
};

export const press = {
  fr: {
    facts: [
      { term: "Prix", detail: "Gratuite, sur l'App Store comme sur Connect IQ." },
      {
        term: "Appareils",
        detail: `iPhone (iOS ${site.minimumOS} ou plus récent), Apple Watch (watchOS ${site.minimumOS} ou plus récent) et montres Garmin, avec l'app Connect IQ.`,
      },
      { term: "Compte", detail: "Aucun. Pas de serveur non plus : les données restent sur l'iPhone, la montre et dans l'app Santé." },
      { term: "Code", detail: "Ouvert, sous licence MIT, sur GitHub." },
      { term: "Langues", detail: "Français et anglais." },
      { term: "Origine", detail: "Conçue et développée en France." },
    ],
    texts: [
      {
        title: "En une phrase",
        paragraphs: [
          "Foulée est une app gratuite pour iPhone, Apple Watch et Garmin qui aide à bouger un peu chaque jour et compte les jours d'affilée où l'objectif est tenu : marche, course, vélo, natation, renfo ou yoga, tout compte.",
        ],
      },
      {
        title: "En un paragraphe",
        paragraphs: [
          "Foulée est une app gratuite pour iPhone, Apple Watch et Garmin qui aide à bouger un peu chaque jour. On fixe un objectif de minutes d'activité, et chaque séance enregistrée dans Santé le remplit, quel que soit le sport : chaque journée réussie s'ajoute aux jours d'affilée. Foulée enregistre elle-même la marche, la course, la randonnée, le vélo, la natation, le renfo, le yoga ou le ski, et montre pour chaque sport les chiffres qui comptent, jusqu'au poignet. Sans compte ni serveur : les données restent sur les appareils, et le code est ouvert.",
        ],
      },
      {
        title: "En détail",
        paragraphs: [
          "Foulée est une app gratuite pour iPhone et Apple Watch, avec une app Connect IQ pour les montres Garmin. Son idée tient en une phrase : bouger un peu, chaque jour. On fixe un objectif de minutes d'activité ; chaque séance enregistrée dans Santé le remplit, même lancée depuis une autre app, et chaque jour où il est atteint s'ajoute aux jours d'affilée. Si la journée n'est pas validée, un rappel arrive le soir, ou juste avant le créneau choisi.",
          "« Démarrer » relance le dernier sport d'un geste. Foulée enregistre la marche, la course, la randonnée, le trail, le vélo dehors ou en salle, la natation en piscine ou en eau libre, le triathlon, le ski, le renfo, le HIIT, le yoga et les machines de salle, et chaque écran parle du sport pratiqué : l'allure à pied, la vitesse à vélo, les longueurs à la piscine, les séries et le repos en salle. Sur l'Apple Watch, Foulée reconnaît quand on passe de la marche à la course : Santé reçoit une marche et une course, chacune sous le bon sport. Une séance lancée sur la montre s'affiche sur l'iPhone, et l'inverse ; une Live Activity garde l'essentiel sur l'écran verrouillé. Sur une Garmin, l'app Connect IQ affiche les jours d'affilée, les met sur le cadran, lance marches et courses et les envoie à l'iPhone.",
          "Le Bilan fait le point sur la semaine ou le mois : minutes, pas, distance, jours réussis, chaque sortie, et en salle les records et les muscles travaillés, sur douze mois. Le bilan comme chaque séance se partagent en image, sans rien qui dise où ni quand on sort. Foulée suit aussi l'hydratation, un verre par tape.",
          "Foulée n'a ni compte ni serveur : elle lit et écrit dans l'app Santé d'Apple, et rien ne quitte les appareils pour un serveur de Foulée. Son code est ouvert, sous licence MIT. L'app parle français et anglais ; elle est conçue et développée en France.",
        ],
      },
    ],
    visuals: [
      ...icons.fr,
      { file: "foulee-visuel-sombre.png", title: "Visuel, thème sombre", detail: "PNG, 2400 × 1260", preview: "/apercus/visuel-dark.webp", shape: "wide" },
      { file: "foulee-visuel-clair.png", title: "Visuel, thème clair", detail: "PNG, 2400 × 1260", preview: "/apercus/visuel-light.webp", shape: "wide" },
      ...(screenshotsAreCurrent ? screens.fr : []),
    ],
    /** The archive of the whole kit, written into presse/ at build time. */
    archive: { name: "foulee-kit-presse", textFile: "foulee-textes.md" },
    heading: "kit presse",
    contact: "Contact presse",
    factsTitle: "Faits clés",
  },
  en: {
    facts: [
      { term: "Price", detail: "Free, on the App Store and on Connect IQ." },
      {
        term: "Devices",
        detail: `iPhone (iOS ${site.minimumOS} or later), Apple Watch (watchOS ${site.minimumOS} or later) and Garmin watches, with the Connect IQ app.`,
      },
      { term: "Account", detail: "None. No server either: the data stays on the iPhone, the watch and in Apple Health." },
      { term: "Code", detail: "Open source, under the MIT license, on GitHub." },
      { term: "Languages", detail: "English and French." },
      { term: "Origin", detail: "Designed and built in France." },
    ],
    texts: [
      {
        title: "In one sentence",
        paragraphs: [
          "Foulée is a free app for iPhone, Apple Watch and Garmin that turns every active day into a streak you won't want to break: walking, running, cycling, swimming, strength or yoga, it all counts.",
        ],
      },
      {
        title: "In one paragraph",
        paragraphs: [
          "Foulée is a free app for iPhone, Apple Watch and Garmin that helps you move a little every day. You set a goal of active minutes, and every workout saved in Apple Health fills it, whatever the sport: every day you complete makes the streak grow. Foulée records walking, running, hiking, cycling, swimming, strength, yoga or skiing itself, and shows each sport's figures that matter, right to your wrist. No account and no server: the data stays on the devices, and the code is open source.",
        ],
      },
      {
        title: "In detail",
        paragraphs: [
          "Foulée is a free app for iPhone and Apple Watch, with a Connect IQ app for Garmin watches. Its idea fits in one sentence: move a little, every day. You set a goal of active minutes; every workout saved in Apple Health fills it, even one started in another app, and every day you reach it makes the streak longer. If the day isn't done yet, a reminder comes in the evening, or just before the time slot you picked.",
          "“Start” brings back your last sport in one tap. Foulée records walking, running, hiking, trail running, cycling outdoors or indoors, pool and open-water swimming, triathlon, skiing, strength, HIIT, yoga and gym machines, and every screen speaks of the sport being done: pace on foot, speed on a bike, lengths in the pool, sets and rest at the gym. On Apple Watch, Foulée notices when you switch from walking to running: Apple Health gets a walk and a run, each under the right sport. A session started on the watch shows up on the iPhone, and the other way round; a Live Activity keeps the essentials on the Lock Screen. On a Garmin, the Connect IQ app shows the streak, puts it on the watch face, starts walks and runs and sends them to the iPhone.",
          "The Recap sums up the week or the month: minutes, steps, distance, days completed, every workout, and at the gym records and the muscles worked, over twelve months. The recap and every session can be shared as an image, with nothing that says where or when you go out. Foulée also tracks hydration, one glass per tap.",
          "Foulée has no account and no server: it reads and writes in Apple's Health app, and nothing leaves the devices for a Foulée server. Its code is open source, under the MIT license. The app speaks English and French; it is designed and built in France.",
        ],
      },
    ],
    visuals: [
      ...icons.en,
      { file: "foulee-visual-dark.png", title: "Visual, dark theme", detail: "PNG, 2400 × 1260", preview: "/apercus/visual-dark.webp", shape: "wide" },
      { file: "foulee-visual-light.png", title: "Visual, light theme", detail: "PNG, 2400 × 1260", preview: "/apercus/visual-light.webp", shape: "wide" },
      ...(screenshotsAreCurrent ? screens.en : []),
    ],
    archive: { name: "foulee-press-kit", textFile: "foulee-texts.md" },
    heading: "press kit",
    contact: "Press contact",
    factsTitle: "Key facts",
  },
} satisfies Record<Locale, unknown>;

/** The texts and facts of the kit in `locale` as one Markdown file, for its archive. */
export function textsMarkdown(locale: Locale): string {
  const { facts, texts, heading, contact, factsTitle } = press[locale];
  const separator = locale === "fr" ? " :" : ":";
  const lines = [`# ${site.name}${separator} ${heading}`, "", site.url, "", `## ${factsTitle}`, ""];
  for (const fact of facts) lines.push(`- **${fact.term}**${separator} ${fact.detail}`);
  for (const text of texts) lines.push("", `## ${text.title}`, "", text.paragraphs.join("\n\n"));
  lines.push("", `## ${contact}`, "", site.email, "");
  return lines.join("\n");
}
