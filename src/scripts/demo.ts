// The interactive demo in the home page's phone (src/components/DemoApp.astro):
// the app's screens redrawn from its SwiftUI views (v1.78.0), with what they do.
// Today, « Quel sport ? », a session that runs (ten times faster than life), its
// end, the Bilan, the hydration sheet, the settings, an outing's detail and the
// statistics. Nothing leaves the page: the numbers are the demo's, and a reload
// starts over.
import { icon } from "./demo-icons";
import type { demoCopy, demoSports } from "../lib/demo-copy";

type Copy = (typeof demoCopy)["fr"];
type SportData = (typeof demoSports)[number];
interface Sport {
  id: string;
  lead: SportData["lead"];
  /** Outdoors: an outing with a route, not a session. */
  isOuting: boolean;
  icon: string;
  tint: string;
  kcal: number;
  favorite: boolean;
  label: string;
  noun: string;
}
interface Leg {
  sport: string;
  share: number;
}
interface Outing {
  title: string;
  sport: Sport;
  seconds: number;
  km: number;
  climb: number;
  kcal: number;
  steps: number;
  start: number;
  /** « Hier », and the detail's line with the hours. */
  when: string;
  range: string;
  legs: Leg[];
  /** Average heart rate; none without a watch or a sensor. */
  bpm?: number;
}
interface Session {
  sport: Sport;
  seconds: number;
  paused: boolean;
  km: number;
  steps: number;
  kcal: number;
  climb: number;
}
type Sheet = "sport" | "recap" | "hydration" | "settings" | "detail" | "steps" | "minutes";
type Menu = "bell" | "break";

const NOW = 9 * 60 + 41; // 09:41, the status bar's time, as on the store boards
const SLOT = 12 * 60; // the day's time slot opens at noon
const TODAY = 3; // Thursday, in a week that starts on Monday
const SPEED = 10; // a session runs ten times faster than life
const CANCEL = 10 * SPEED; // « Annuler » stays for the first ten seconds
const GLASS = 250;

for (const root of document.querySelectorAll<HTMLElement>("[data-demo]")) setUp(root);

function setUp(root: HTMLElement) {
  const data = JSON.parse(root.querySelector("script[type='application/json']")?.textContent ?? "{}") as {
    locale: "fr" | "en";
    copy: Copy;
    sports: SportData[];
  };
  const { copy, locale } = data;
  const sports: Sport[] = data.sports.map((sport) => ({
    id: sport.id,
    lead: sport.lead,
    isOuting: sport.lead !== "calories",
    icon: sport.icon,
    tint: sport.tint,
    kcal: sport.kcal,
    favorite: sport.favorite,
    label: sport[locale][0],
    noun: sport[locale][1],
  }));
  const sportNamed = (id: string) => sports.find((sport) => sport.id === id) ?? sports[0]!;
  const app = root.querySelector<HTMLElement>(".app")!;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Formats, in the page's language ----------
  const tag = locale === "fr" ? "fr-FR" : "en-US";
  const integer = new Intl.NumberFormat(tag);
  const whole = (value: number) => integer.format(Math.round(value));
  const decimal = (value: number, digits = 1) => value.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w)\}/g, (_, key: string) => String(values[key] ?? ""));
  const pad = (value: number) => String(value).padStart(2, "0");
  const percent = (value: number) => (locale === "fr" ? `${value} %` : `${value}%`);
  const clock = (seconds: number) => {
    const total = Math.floor(seconds);
    const hours = Math.floor(total / 3600);
    return hours > 0 ? `${hours}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}` : `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  };
  const span = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return `${minutes} min`;
    return locale === "fr" ? `${hours} h ${pad(rest)}` : `${hours} hr, ${rest} min`;
  };
  const timeOfDay = (minutes: number) => {
    const hours = Math.floor(minutes / 60) % 24;
    const rest = pad(Math.floor(minutes % 60));
    if (locale === "fr") return `${pad(hours)}:${rest}`;
    return `${hours % 12 || 12}:${rest} ${hours < 12 ? "AM" : "PM"}`;
  };
  const pace = (secondsPerKm: number) => {
    const total = Math.round(secondsPerKm);
    return `${Math.floor(total / 60)}'${pad(total % 60)}"`;
  };
  const litres = (millilitres: number) => decimal(millilitres / 1000);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const minutesOf = (outing: Outing) => Math.max(1, Math.round(outing.seconds / 60));

  // ---------- The demo's day: Thursday, May 14, 09:41 ----------
  const state = {
    sport: sportNamed("running"),
    steps: 6420,
    stepsGoal: 10000,
    minutes: 22,
    goal: 30,
    km: 4.4,
    kcal: 286,
    streak: 34,
    record: 41,
    remindersOn: true,
    /** The break chosen in « Faire une pause », as its place in copy.breaks. */
    pausedFor: null as number | null,
    week: { minutes: [38, 33, 42], steps: [10450, 9120, 10720], km: [7.1, 6.4, 8.9] },
    /** The month before this week: May 1 (a Friday) to May 10. */
    month: { minutes: [34, 12, 18, 41, 33, 38, 30, 36, 20, 14], steps: 74300, km: 52.6 },
    water: [
      { at: 8 * 60 + 10, ml: 250, source: copy.measuredBy },
      { at: 8 * 60 + 55, ml: 500, source: "Apple Watch" },
      { at: 9 * 60 + 30, ml: 250, source: copy.measuredBy },
    ],
    waterGoal: 2000,
    waterWeek: [1.2, 2.0, 2.2],
    outings: [
      {
        title: copy.walkAndRun,
        sport: sportNamed("running"),
        seconds: 42 * 60,
        km: 4.2,
        climb: 12,
        kcal: 310,
        steps: 5640,
        start: 12 * 60 + 5,
        when: copy.yesterday,
        range: copy.yesterdayRange,
        legs: [
          { sport: "walking", share: 0.43 },
          { sport: "running", share: 0.57 },
        ],
        bpm: 114,
      },
    ] as Outing[],
    session: null as Session | null,
    finished: null as Outing | null,
    sheets: [] as Sheet[],
    menu: null as Menu | null,
    detail: null as Outing | null,
    recapTab: "week" as "week" | "month",
    recapDay: TODAY,
    yearShown: false,
  };
  const reached = () => state.minutes >= state.goal;
  const streak = () => state.streak + (reached() ? 1 : 0);
  const waterTotal = () => sum(state.water.map((entry) => entry.ml));
  const weekMinutes = () => [...state.week.minutes, state.minutes];
  const outingsToday = () => state.outings.length - 1;

  // ---------- Pieces ----------
  /** The share of a goal reached, from 0 to 1. */
  const share = (value: number, goal: number) => Math.max(0, Math.min(value / goal, 1));
  const ring = (size: number, width: number, progress: number, stroke: string, extra = "", track = "var(--track)") => {
    const radius = (size - width) / 2;
    const length = 2 * Math.PI * radius;
    return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size / 10}em" height="${size / 10}em" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${track}" stroke-width="${width}"/>
      ${progress >= 1 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${radius - width * 1.1}" fill="${stroke === "var(--water)" ? stroke : "var(--success)"}" opacity=".16"/>` : ""}
      <circle class="arc" ${extra} cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="${progress > 0 ? "round" : "butt"}"
        stroke-dasharray="${length}" stroke-dashoffset="${length * (1 - Math.min(progress, 1))}" transform="rotate(-90 ${size / 2} ${size / 2})" data-length="${length}"/>
    </svg>`;
  };
  const round = (action: string, label: string, glyph: string, role = "", extra = "") =>
    `<button type="button" class="round ${role}" data-action="${action}" aria-label="${label}" ${extra}>${icon(glyph, 1.7)}</button>`;
  /** A button the demo draws but leaves out: sharing, the picture of a map. */
  const roundStill = (glyph: string, role = "") => `<span class="round ${role}" aria-hidden="true">${icon(glyph, 1.7)}</span>`;
  const closeButton = () => round("close", copy.close, "xmark");
  const header = (title: string, eyebrow = "") => `
    <div class="sheet-head">
      <div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h2 class="large-title">${title}</h2></div>
      ${closeButton()}
    </div>`;
  const glyphTile = (sport: Sport) => `<span class="tile" style="--tint:var(--${sport.tint})">${icon(sport.icon, 2.3)}</span>`;
  const legsBar = (outing: Outing, thick = false) =>
    `<span class="legs${thick ? " thick" : ""}" aria-hidden="true">${outing.legs
      .map((leg) => {
        const sport = sportNamed(leg.sport);
        return `<i style="flex:${leg.share};background:var(--${sport.tint})">${thick ? "" : icon(sport.icon, 0.9)}</i>`;
      })
      .join("")}</span>`;
  const panorama = (sport: Sport, body: string, corner = "") =>
    `<span class="panorama"><img src="/illustrations/${sport.id}-640.webp" alt="" width="640" height="261" /><span class="over">${body}</span>${corner}</span>`;
  const columns = (figures: [string, string][]) => `<dl class="columns">${figures.map(([value, caption]) => `<div><dt>${caption}</dt><dd class="numeric">${value}</dd></div>`).join("")}</dl>`;
  const menu = (name: Menu, body: string) => (state.menu === name ? `<div class="menu" role="group">${body}</div>` : "");
  /** The glass cards' ring row: seven days, their initial and their figure. */
  const segmented = (label: string, tabs: [string, string, boolean][]) =>
    `<div class="segmented" role="group" aria-label="${label}">${tabs.map(([text, action, on]) => (action ? `<button type="button" aria-pressed="${on}" data-action="${action}">${text}</button>` : `<span class="${on ? "on" : ""}">${text}</span>`)).join("")}</div>`;

  /** A town block and an outing's route on it, one colour per sport. */
  const routeMap = (legs: Leg[], live = false) => {
    let from = 0;
    const strokes = legs
      .map((leg) => {
        const stroke = `<path ${live ? 'data-bind="route"' : ""} pathLength="1" d="M52 168 L52 122 Q52 112 62 112 L118 112 Q130 112 130 100 L130 66 Q130 54 142 54 L214 54 C 262 40, 300 56, 316 92 S 300 152, 262 150" fill="none" stroke="var(--${sportNamed(leg.sport).tint})" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${live ? "0 1" : `${leg.share} 1`}" stroke-dashoffset="${-from}"/>`;
        from += leg.share;
        return stroke;
      })
      .join("");
    return `<svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="210" fill="var(--map-block)"/><path d="M236 60 Q330 20 344 92 T262 172 Q226 150 236 60z" fill="var(--map-park)"/><path d="M0 196 Q120 176 210 196 T400 186 V210 H0z" fill="var(--map-water)"/>
      <path d="M52 0V188M130 0V184M214 0V190M0 54H400M0 112H226M372 0V188" fill="none" stroke="var(--map-road)" stroke-width="9"/>
      <path d="M92 0V112M172 54V184M0 20H400M0 150H214" fill="none" stroke="var(--map-lane)" stroke-width="5"/>
      ${strokes}<circle cx="52" cy="168" r="6" fill="#fff" stroke="var(--${sportNamed(legs[0]!.sport).tint})" stroke-width="3.5"/></svg>`;
  };

  // ---------- The goal card's two tracks (GoalTracks) ----------
  /** One course, in the card's points: up from the bottom, a bend, then level.
   *  With the point where `progress` stops, for its marker. */
  function track(startX: number, level: number, progress: number, tint: string) {
    const [end, bottom, slant] = [369.5, 151, 0.36];
    const rise = bottom - level;
    const bend = rise * 0.48;
    const a = [startX + slant * (rise - bend), level + bend] as const;
    const control = [a[0] + slant * bend, level] as const;
    const b = [a[0] + 1.42 * bend, level] as const;
    const curve = (t: number) => [0, 1].map((axis) => (1 - t) ** 2 * a[axis]! + 2 * t * (1 - t) * control[axis]! + t * t * b[axis]!) as [number, number];
    const points: [number, number][] = [[startX, bottom], ...Array.from({ length: 41 }, (_, index) => curve(index / 40)), [end, level]];
    const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index]![0], point[1] - points[index]![1]));
    let left = sum(lengths) * progress;
    let at = points[0]!;
    lengths.some((length, index) => {
      const [from, to] = [points[index]!, points[index + 1]!];
      const part = Math.min(left / length, 1);
      at = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
      left -= length;
      return left <= 0;
    });
    const course = `M${startX} ${bottom} L${a.join(" ")} Q${control.join(" ")} ${b.join(" ")} L${end} ${level}`;
    return `<path class="course" d="${course}"/>${progress > 0 ? `<path d="${course}" pathLength="1" stroke="${tint}" stroke-dasharray="${progress} 2"/><circle cx="${at[0]}" cy="${at[1]}" r="4.2" fill="${progress >= 1 ? "var(--ink-surface)" : "var(--highlight)"}"/>` : ""}`;
  }

  // ---------- Today ----------
  function todayView() {
    const { sport } = state;
    const outing = state.outings[0]!;
    const water = waterTotal();
    const done = reached();
    const paused = state.pausedFor !== null && !done;
    const title = done
      ? outingsToday() === 0 ? copy.goalReached : outing.sport.isOuting ? copy.outingDone : copy.sessionDone
      : paused ? copy.paused : fill(copy.toGo, { a: span(state.goal - state.minutes) });
    const line = done ? fill(copy.wellDone, { a: span(state.minutes) }) : paused ? copy.pausedLine : copy.toGoLine;
    const weekday = (day: string, index: number) => {
      const number = 11 + index;
      const isToday = index === TODAY;
      const kept = index < TODAY || (isToday && done);
      return `<li class="${kept ? "kept" : ""}${isToday ? " today" : ""}"><b>${day}</b><span>${kept ? icon("check", 1.1) : number}</span></li>`;
    };
    return `
      <div class="scroll" data-scroll="today">
        <header class="today-head">
          <div class="today-top">
            <div><p class="signature">${brand}Foulée</p><p class="date">${copy.date}</p></div>
            <p class="weather">${icon("sun", 1.2, "sun")}21°</p>
            ${round("open-settings", copy.settings, "gearOutline")}
          </div>
          <div class="today-title">
            <h2 class="large-title">${copy.today}</h2>
            <button class="streak-badge" type="button" data-action="open-recap-month" aria-label="${fill(copy.streakLabel, { v: fill(copy.streakDays, { n: streak() }), n: streak(), r: Math.max(state.record, streak()) })}">${icon(paused ? "pause" : "flame", 1)}<b class="numeric">${fill(copy.streakDays, { n: streak() })}</b></button>
          </div>
        </header>

        <section class="goal-card theme-dark" data-hero>
          <div class="goal-text">
            ${done || paused ? "" : `<p class="starts-in">${fill(copy.startsIn, { a: span(SLOT - NOW) })}</p>`}
            <p class="goal-title">${title}</p>
            <p class="goal-line">${line}</p>
          </div>
          <div class="tracks">
            <svg viewBox="0 0 400 136" aria-hidden="true">${track(10, 35.5, done ? 1 : share(state.minutes, state.goal), "var(--piste)")}${track(48, 94.5, share(state.steps, state.stepsGoal), "var(--lilas)")}</svg>
            <button type="button" data-action="open-minutes">${fill(copy.minutesTrack, { a: state.minutes, b: state.goal })}</button>
            <button type="button" data-action="open-steps">${fill(copy.stepsTrack, { a: whole(state.steps), b: whole(state.stepsGoal) })}</button>
          </div>
        </section>

        <div class="start-row">
          <button class="pill primary" type="button" data-action="start">${icon("play", 1)}${fill(copy.start, { a: sport.label })}</button>
          <div class="has-menu">
            ${round("menu-bell", copy.reminders, state.remindersOn ? "bellOutline" : "bellSlash", `regular${state.remindersOn ? "" : " off"}`, `aria-expanded="${state.menu === "bell"}"`)}
            ${menu("bell", `${state.remindersOn && !done ? `<p>${copy.later}</p><button type="button" data-action="snooze" data-minutes="30">${icon("clock", 1.1)}${copy.in30}</button><button type="button" data-action="snooze" data-minutes="60">${icon("clock", 1.1)}${copy.in60}</button>` : ""}<button type="button" class="${state.remindersOn ? "danger" : ""}" data-action="toggle-reminders">${icon(state.remindersOn ? "bellSlash" : "bellOutline", 1.1)}${state.remindersOn ? copy.remindersOff : copy.remindersOn}</button>`)}
          </div>
        </div>
        <button type="button" class="other-sport" data-action="open-sport">${icon("list", 1.1)}${copy.otherSport}</button>
        <hr />

        <button type="button" class="week" data-action="open-recap">
          <span class="week-head"><b>${copy.yourWeek}</b><span>${fill(copy.daysMet, { a: TODAY + (done ? 1 : 0), b: 5 })}${icon("chevronRight", 0.9)}</span></span>
          <ul>${copy.weekdays.map(weekday).join("")}</ul>
        </button>

        <button type="button" class="last-outing" data-action="open-detail">${panorama(
          outing.sport,
          `<small>${outing.sport.isOuting ? copy.lastOuting : copy.lastSession}</small><b>${outing.title}</b><span class="numeric">${[outing.when, outing.km > 0 ? `${decimal(outing.km)} km` : `${whole(outing.kcal)} kcal`, span(minutesOf(outing))].join(" · ")}</span>`,
        )}</button>

        <p class="day-figures numeric"><span>${icon("location", 1.1, "distance")}${decimal(state.km)} km</span><i></i><span>${icon("flame", 1.1, "calories")}${whole(state.kcal)} kcal</span></p>

        <section class="card water-card">
          <div class="water-top">
            <button type="button" class="water-open numeric" data-action="open-hydration">${icon("drop", 1, "teal")}${litres(water)} / ${litres(state.waterGoal)} L</button>
            <button type="button" class="drink" data-action="drink">${icon("drop", 1)}${copy.hadGlass}</button>
          </div>
          <span class="glasses" aria-hidden="true">${Array.from({ length: state.waterGoal / GLASS }, (_, index) => `<i style="--fill:${share(water - index * GLASS, GLASS) * 100}%"></i>`).join("")}</span>
        </section>
      </div>
      <div class="capsule" inert><button class="pill primary" type="button" data-action="start">${icon("play", 1)}${fill(copy.start, { a: sport.label })}</button></div>`;
  }

  // ---------- « Quel sport ? » ----------
  function sportView() {
    const row = (sport: Sport) => {
      const current = sport.id === state.sport.id;
      return `<li>
        <button type="button" class="sport-pick" data-action="pick-sport" data-sport="${sport.id}" aria-pressed="${current}">${glyphTile(sport)}<b>${sport.label}</b>${current ? icon("check", 1.7) : ""}</button>
        ${round("start-sport", fill(copy.startNow, { a: sport.label }), "play", current ? "start" : "ink", `data-sport="${sport.id}"`)}
      </li>`;
    };
    const group = (title: string, favorite: boolean) => `<p class="eyebrow">${title}</p><ul class="sports">${sports.filter((sport) => sport.favorite === favorite).map(row).join("")}</ul>`;
    return `<div class="scroll">${header(copy.whichSport)}${group(copy.favorites, true)}${group(copy.otherSports, false)}</div>`;
  }

  // ---------- The session ----------
  const leadCaption = (sport: Sport) => ({ pace: copy.pace, speed: copy.speed, climb: copy.climbLead, calories: copy.estimatedKcal })[sport.lead];

  function sessionView(session: Session) {
    const { sport } = session;
    const foot = sport.lead === "pace" || sport.lead === "climb";
    const secondary: [string, string][] = [
      ...(foot ? [["steps", copy.stepsUnit] as [string, string]] : []),
      ...(sport.isOuting ? [["kcal", "kcal"] as [string, string]] : []),
      ...(sport.lead === "pace" ? [["climb", copy.climb] as [string, string]] : []),
      ...(foot ? [["descent", copy.descent] as [string, string]] : []),
    ];
    return `<div class="session">
      <div class="scroll">
        <div class="session-head"><h2 data-bind="title">${sport.isOuting ? copy.outingRunning : copy.sessionRunning}</h2><button type="button" class="pill compact" data-action="cancel" data-bind="cancel">${copy.cancel}</button></div>
        <p class="sport-caps" style="color:var(--${sport.tint})">${icon(sport.icon, 1.2)}${sport.label}</p>
        <p class="big-clock numeric" data-bind="clock">${clock(session.seconds)}</p>
        <dl class="main-figures">
          <div><dt>${leadCaption(sport)}</dt><dd class="numeric" data-bind="lead"></dd></div>
          ${sport.isOuting ? `<div><dt>${copy.distanceKm}</dt><dd class="numeric" data-bind="km"></dd></div>` : ""}
        </dl>
        <p class="goal-status" data-bind="goal"></p>
        ${secondary.length > 0 ? `<dl class="secondary-figures">${secondary.map(([bind, caption]) => `<div><dt>${caption}</dt><dd class="numeric" data-bind="${bind}"></dd></div>`).join("")}</dl>` : ""}
        ${sport.isOuting ? `<div class="map" aria-hidden="true">${routeMap([{ sport: sport.id, share: 1 }], true)}<span class="expand">${copy.expand}</span></div>` : `<p class="card watch-hint">${icon("heart", 1.2)}${copy.watchHint}</p>`}
      </div>
      <div class="controls">
        <div class="control">${round("pause", copy.pause, "pause", "pause large", 'data-bind="pause"')}<span data-bind="pause-label" aria-hidden="true">${copy.pause}</span></div>
        <div class="control">
          <button type="button" class="round stop large" data-action="stop" aria-label="${copy.holdToStop}">${icon("stop", 2.6)}${ring(72, 4, 0, "var(--action)", 'data-bind="hold-arc"', "transparent")}</button>
          <span data-bind="stop-label" aria-hidden="true">${copy.holdToStop}</span>
        </div>
      </div>
    </div>`;
  }

  const bound = (bind: string) => app.querySelector<HTMLElement>(`[data-bind="${bind}"]`);

  function updateSession() {
    const session = state.session;
    if (!session) return;
    const set = (bind: string, text: string) => {
      const element = bound(bind);
      if (element && element.textContent !== text) element.textContent = text;
    };
    const { sport } = session;
    set("title", session.paused ? copy.paused : sport.isOuting ? copy.outingRunning : copy.sessionRunning);
    set("clock", clock(session.seconds));
    const waiting = (sport.lead === "pace" || sport.lead === "speed") && session.km < 0.05;
    set(
      "lead",
      waiting
        ? copy.computing
        : { pace: pace(session.seconds / Math.max(session.km, 0.01)), speed: decimal((session.km / Math.max(session.seconds, 1)) * 3600), climb: whole(session.climb), calories: whole(session.kcal) }[sport.lead],
    );
    bound("lead")?.classList.toggle("placeholder", waiting);
    set("km", decimal(session.km, 2));
    set("steps", whole(session.steps));
    set("kcal", whole(session.kcal));
    set("climb", `↑ ${Math.round(session.climb)} m`);
    set("descent", `↓ ${Math.round(session.climb * 0.6)} m`);
    const left = Math.ceil(state.goal - state.minutes - session.seconds / 60);
    const goal = bound("goal");
    if (goal && left > 0) set("goal", fill(copy.toGoal, { n: left }));
    else if (goal && !goal.classList.contains("reached")) {
      goal.classList.add("reached");
      goal.innerHTML = `${icon("check", 1.1)}${copy.goalReached}`;
    }
    const cancel = bound("cancel");
    if (cancel) cancel.hidden = session.seconds > CANCEL;
    bound("route")?.setAttribute("stroke-dasharray", `${Math.min(session.km / (sport.lead === "speed" ? 9 : 3), 1)} 1`);
  }

  function tick() {
    const session = state.session;
    if (!session || session.paused || state.finished) return;
    const { sport } = session;
    const slow = sport.id === "walking" || sport.id === "hiking";
    const metres = { pace: slow ? 1.4 : 2.9, climb: slow ? 1.2 : 2.4, speed: 6, calories: 0 }[sport.lead];
    session.seconds += SPEED;
    session.km += (metres * SPEED) / 1000;
    session.steps += sport.lead === "pace" || sport.lead === "climb" ? (slow ? 1.85 : 2.75) * SPEED : 0;
    session.kcal += sport.kcal * SPEED;
    session.climb += sport.isOuting ? (sport.lead === "climb" ? 0.12 : 0.025) * SPEED : 0;
    updateSession();
  }

  // ---------- The end of a session ----------
  /** The session's three first figures: distance, pace or speed, energy. */
  function headline(outing: Outing): [string, string][] {
    const energy: [string, string] = [`${whole(outing.kcal)} kcal`, copy.energy];
    if (outing.km < 0.05) return [energy];
    const speed: [string, string] = outing.sport.lead === "speed" ? [`${decimal((outing.km / outing.seconds) * 3600)} km/h`, copy.speedLabel] : [`${pace(outing.seconds / outing.km)}/km`, copy.paceLabel];
    return [[`${decimal(outing.km, 2)} km`, copy.distance], speed, energy];
  }
  const banner = (outing: Outing, title: string, corner = "") =>
    panorama(outing.sport, `<em>${icon(outing.sport.icon, 1.2)}${title}</em><strong class="numeric">${clock(outing.seconds)}</strong><span>${outing.range}</span>`, corner);

  function finishedView(outing: Outing) {
    const { noun } = outing.sport;
    const done = reached();
    return `<div class="finished">
      <div class="scroll">
        <h2 class="visually-hidden">${fill(copy.finishedTitle, { a: noun })}</h2>
        ${banner(outing, fill(copy.finishedTitle, { a: noun.charAt(0).toUpperCase() + noun.slice(1) }), `<span class="corner">${icon("check", 2.2)}</span>`)}
        ${outing.sport.isOuting ? `<div class="map" aria-hidden="true">${routeMap(outing.legs)}</div>` : ""}
        ${columns(headline(outing))}
        <section class="card goal-result">
          <span class="goal-ring${done ? " reached" : ""}">${ring(64, 8, share(state.minutes, state.goal), "currentColor")}${done ? icon("check", 2.4) : ""}</span>
          <div>
            <b>${done ? copy.dayGoalReached : fill(copy.minutesLeft, { n: state.goal - state.minutes })}</b>
            <p>${fill(outing.sport.isOuting ? copy.goalLineOuting : copy.goalLineSession, { a: state.minutes, b: state.goal, c: minutesOf(outing) })}</p>
            <p class="streak-line">${icon("flame", 1.1)}${fill(copy.streakLine, { n: streak() })}</p>
          </div>
        </section>
      </div>
      <div class="finish-buttons">
        <button type="button" class="pill" data-action="see-detail">${copy.seeDetail}</button>
        <button type="button" class="pill primary" data-action="finish">${copy.ok}</button>
        ${roundStill("share", "regular")}
      </div>
    </div>`;
  }

  // ---------- The Bilan ----------
  function recapView() {
    const month = state.recapTab === "month";
    const week = weekMinutes();
    const days = month ? [...state.month.minutes, ...week] : week;
    const planned = days.filter((_, index) => !month || (index + 4) % 7 < 5); // May 1 is a Friday; the week-end is for rest
    const met = planned.filter((minutes) => minutes >= state.goal).length;
    const sport = state.outings[0]!.sport;
    const broke = state.pausedFor;

    const bars = () => {
      const busiest = Math.max(...week);
      return `<ul class="bars">${copy.weekdays
        .map((day, index) => {
          const minutes = week[index];
          if (minutes === undefined) return `<li><span class="column"><i class="flat"></i></span><small>${day}</small></li>`;
          return `<li><button type="button" class="${index === state.recapDay ? "on" : ""}" data-action="pick-day" data-day="${index}" aria-pressed="${index === state.recapDay}"><span class="column"><b class="numeric">${minutes}</b><i style="height:${Math.max((minutes / busiest) * 10, 0.8)}em"></i></span><small>${day}</small></button></li>`;
        })
        .join("")}</ul>`;
    };
    const calendar = () =>
      `<div class="calendar">${copy.initials.map((day) => `<b>${day}</b>`).join("")}${"<span></span>".repeat(4)}${Array.from({ length: 31 }, (_, index) => {
        const minutes = days[index];
        return `<span class="day${index === 13 ? " today" : ""}">${ring(44, 3, minutes === undefined ? 0 : share(minutes, state.goal), "var(--minutes)", "", minutes === undefined ? "var(--surface-2)" : "var(--track)")}<small>${index + 1}</small></span>`;
      }).join("")}</div>
      <p class="legend">${ring(16, 2.5, 1, "var(--minutes)")}${copy.goalReached}${ring(16, 2.5, 0.5, "var(--minutes)")}${copy.partial}<i></i>${copy.rest}</p>`;

    const outingRow = (outing: Outing, index: number) => `<button type="button" class="outing-row" data-action="open-detail" data-outing="${index}">
      ${glyphTile(outing.sport)}<span class="outing-text"><b>${outing.title}</b><small>${outing.when} · ${timeOfDay(outing.start)}</small>${outing.legs.length > 1 ? legsBar(outing) : ""}</span>
      <span class="outing-figures numeric"><b>${headline(outing)[0]![0]}</b><small>${span(minutesOf(outing))}</small></span>${icon("chevronRight", 1.2, "chevron")}</button>`;

    const totals = {
      minutes: sum(days),
      steps: sum(state.week.steps) + state.steps + (month ? state.month.steps : 0),
      km: sum(state.week.km) + state.km + (month ? state.month.km : 0),
      sessions: (month ? 11 : 3) + outingsToday(),
    };
    const before = month ? { minutes: 402, steps: 98200, km: 74.9, sessions: 12 } : { minutes: 141, steps: 31200, km: 22.4, sessions: 4 };
    const comparison = (label: string, glyph: string, tint: string, now: number, then: number, text: (value: number) => string) => {
      const change = Math.round((now / then - 1) * 100);
      const top = Math.max(now, then);
      return `<div class="compare" style="--tint:${tint}"><p>${icon(glyph, 1.2)}<b>${label}</b><strong class="numeric">${text(now)}</strong>${now >= then ? `<em>${change === 0 ? "=" : `${icon("arrowUp", 0.9)}${percent(change)}`}</em>` : ""}</p>
        <i style="width:${(now / top) * 100}%"></i><i class="then" style="width:${(then / top) * 100}%"></i>
        <small>${fill(copy.before, { a: text(then) })}${now < then ? `<b>${fill(copy.toMatch, { a: text(then - now) })}</b>` : ""}</small></div>`;
    };
    const best = Math.max(...days);
    const record = Math.max(state.record, streak());

    return `<div class="scroll recap">
      <div class="sheet-head"><h2 class="large-title">${copy.recap}</h2><div class="head-actions">${roundStill("share")}${closeButton()}</div></div>
      <div class="streak-banner">${panorama(sport, `<em>${icon("flame", 1.2)}${copy.daysInARow}</em><strong class="numeric">${streak()}</strong><span>${fill(copy.record, { n: record })}</span>`)}
        <button type="button" class="corner${state.yearShown ? " open" : ""}" data-action="toggle-year" aria-expanded="${state.yearShown}" aria-label="${copy.twelveMonths}">${icon("chevronDown", 1.7)}</button></div>
      <section class="card break">
        <div><b>${broke === null ? copy.sick : `${icon("pause", 0.9)} ${copy.breaks[broke]![1]}`}</b><p>${broke === null ? copy.sickLine : copy.breakLine}</p></div>
        <div class="has-menu">
          <button type="button" class="pill compact" data-action="${broke === null ? "menu-break" : "resume-streak"}" ${broke === null ? `aria-expanded="${state.menu === "break"}"` : ""}>${broke === null ? copy.takeBreak : copy.resume}</button>
          ${menu("break", copy.breaks.map(([label], index) => (index === 0 && reached() ? "" : `<button type="button" data-action="take-break" data-break="${index}">${label}</button>`)).join(""))}
        </div>
      </section>
      ${state.yearShown ? `<section class="card"><b class="card-title">${copy.twelveMonths}</b><dl class="figure-row">${copy.yearFigures.map(([value, caption]) => `<div><dt>${caption}</dt><dd class="numeric">${value}</dd></div>`).join("")}</dl></section>` : ""}
      ${segmented(copy.period, [
        [copy.week, "tab-week", !month],
        [copy.month, "tab-month", month],
      ])}
      <p class="range">${roundStill("chevronLeft")}<b>${month ? copy.monthRange : copy.weekRange}</b>${roundStill("chevronRight", "off")}</p>
      <p class="headline"><b>${fill(copy.activity, { a: span(sum(days)) })}</b><span>${fill(copy.daysMet, { a: met, b: planned.length })}</span></p>
      ${month ? calendar() : bars()}
      <hr />
      <h3>${copy.yourSessions}</h3>
      ${state.outings.map(outingRow).join("")}
      <section class="card">
        <b class="card-title">${month ? copy.sameDaysMonth : copy.sameDaysWeek}</b><p class="sub">${month ? copy.monthBefore : copy.weekBefore}</p>
        ${comparison(copy.minutes, "timer", "var(--minutes)", totals.minutes, before.minutes, span)}
        ${comparison(copy.steps, "shoe", "var(--steps)", totals.steps, before.steps, whole)}
        ${comparison(copy.onFoot, "location", "var(--distance)", totals.km, before.km, (value) => `${decimal(value)} km`)}
        ${comparison(copy.sessions, "calendar", "var(--accent)", totals.sessions, before.sessions, String)}
      </section>
      <div class="highlights">
        <section class="card"><p class="calories">${icon("trophy", 1.1)}${copy.bestDay}</p><b class="numeric">${span(best)}</b></section>
        <section class="card"><p class="danger">${icon("flame", 1.1)}${copy.energy}</p><b class="numeric">${whole((month ? 4210 : 1046) + state.kcal)}</b> <small>${copy.activeKcal}</small></section>
      </div>
    </div>`;
  }

  // ---------- Hydration ----------
  function hydrationView() {
    const total = waterTotal();
    const goal = state.waterGoal / 1000;
    const week = [...state.waterWeek, total / 1000];
    const met = week.filter((value) => value >= goal).length;
    const drop = "M50 2 Q94 60 94 86 A44 44 0 0 1 6 86 Q6 60 50 2z";
    return `<div class="scroll">
      ${header(copy.today, copy.hydration)}
      <section class="card water-hero">
        <svg viewBox="0 0 100 132" aria-hidden="true"><defs><clipPath id="demo-drop"><path d="${drop}"/></clipPath></defs>
          <g clip-path="url(#demo-drop)" fill="var(--water)"><rect width="100" height="132" opacity=".12"/><rect y="${130 - 128 * share(total, state.waterGoal)}" width="100" height="132"/></g><path d="${drop}" fill="none" stroke="var(--water)" stroke-width="2"/></svg>
        <div><p class="water-big"><b class="numeric">${litres(total)}</b> / ${litres(state.waterGoal)} L</p><p class="water-pace">${total >= state.waterGoal ? `${icon("checkCircle", 1.2)}${copy.goalReached}` : `${icon("rabbit", 1.2)}${copy.ahead}`}</p></div>
      </section>
      <div class="servings">${copy.glasses
        .map(
          ([amount, name], index) =>
            `<button type="button" class="card" data-action="add-water" data-ml="${[150, 250, 400, 500][index]}">${icon(["dropOutline", "drop", "dropOutline", "bottle"][index]!, 2.1, "teal")}<b class="numeric">${amount}</b><small>${name}</small></button>`,
        )
        .join("")}</div>
      <section class="card">
        <b class="card-title">${copy.glassByGlass}</b>
        <ol class="timeline">${[...state.water].reverse().map((entry) => `<li><small class="numeric">${timeOfDay(entry.at)}</small><i></i><b class="numeric">${entry.ml} mL</b><span>${entry.source}</span></li>`).join("")}</ol>
      </section>
      <section class="card">
        <b class="card-title">${copy.thisWeek}</b>
        <ul class="water-week">${copy.initials
          .map((day, index) => {
            const value = week[index];
            return `<li>${ring(46, 4.5, value === undefined ? 0 : share(value, goal), "var(--water)")}<b>${day}</b><small class="numeric">${value === undefined ? "" : decimal(value)}</small></li>`;
          })
          .join("")}</ul>
        <p class="water-goal">${icon("checkCircle", 1.2)}${fill(copy.waterGoal, { a: met, b: week.length })} <span>${fill(copy.waterAverage, { a: decimal(sum(week) / week.length) })}</span></p>
      </section>
      <span class="pill still">${icon("sliders", 1.2)}${copy.waterSettings}</span>
    </div>`;
  }

  // ---------- Settings ----------
  function settingsView() {
    const looks: Record<string, [string, string]> = {
      goals: ["target", "var(--hike)"],
      hydration: ["drop", "var(--water)"],
      notifications: ["bell", "var(--danger)"],
      watch: ["watch", "var(--square-lilas)"],
      display: ["circleHalf", "var(--square-indigo)"],
      access: ["hand", "var(--run)"],
      about: ["info", "var(--square-grey)"],
    };
    const row = ([title, detail, key]: string[]) => {
      const [glyph, tint] = looks[key!]!;
      return `<li><span class="square" style="background:${tint}">${icon(glyph, 1.7)}</span><span class="settings-text"><b>${title}</b><small>${detail}</small></span>${icon("chevronRight", 1.2, "chevron")}</li>`;
    };
    return `<div class="scroll">
      ${header(copy.settings, "Foulée")}
      ${[copy.settingsRows.slice(0, 4), copy.settingsRows.slice(4, 6), copy.settingsRows.slice(6)].map((rows) => `<ul class="card settings-list">${rows.map(row).join("")}</ul>`).join("")}
    </div>`;
  }

  // ---------- An outing's detail ----------
  function detailView(outing: Outing) {
    const figures = headline(outing).slice(0, outing.bpm ? 2 : 3);
    if (outing.bpm) figures.push([String(outing.bpm), copy.avgBpm]);
    let from = 0;
    const bands = outing.legs
      .map((leg) => {
        const band = `<rect x="${from * 300}" width="${leg.share * 300}" height="90" fill="var(--${sportNamed(leg.sport).tint})" opacity=".14"/>`;
        from += leg.share;
        return band;
      })
      .join("");
    const curve = "M0 60 C 40 52, 60 50, 100 48 S 160 50, 200 40 S 260 30, 300 22";
    return `<div class="scroll detail">
      <h2 class="visually-hidden">${outing.title}</h2>
      <div class="detail-bar">${round("close", copy.back, "chevronLeft")}${roundStill("share")}</div>
      ${banner(outing, outing.title)}
      ${columns(figures)}
      <p class="sub">${copy.measuredBy}</p>
      ${outing.sport.isOuting ? `<div class="map" aria-hidden="true">${routeMap(outing.legs)}</div>` : ""}
      ${
        outing.legs.length > 1
          ? `<section class="card"><p class="eyebrow">${copy.portions}</p>${legsBar(outing, true)}<p class="sub">${copy.portionsHint}</p>
        ${outing.legs
          .map((leg) => {
            const sport = sportNamed(leg.sport);
            const [km, seconds] = [outing.km * leg.share, outing.seconds * leg.share];
            return `<p class="leg-row" style="--tint:var(--${sport.tint});--label:var(--${sport.tint}-text)">${icon(sport.icon, 1.7)}<span><b>${sport.label}</b><small class="numeric">${decimal(km, 2)} km · ${pace(seconds / km)}/km</small></span><b class="numeric">${clock(seconds)}</b></p>`;
          })
          .join("")}</section>`
          : ""
      }
      ${
        outing.bpm
          ? `<section class="card"><b class="card-title">${icon("heart", 1.1, "danger")} ${copy.heartRate}</b>
        <dl class="figure-row"><div><dt>Min</dt><dd class="numeric">102</dd></div><div><dt>Max</dt><dd class="numeric">131</dd></div></dl>
        <svg class="hr-chart" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true">${bands}<path d="${curve} V90 H0z" fill="var(--danger)" opacity=".18"/><path d="${curve}" fill="none" stroke="var(--danger)" stroke-width="2.5"/></svg></section>`
          : ""
      }
      ${
        outing.steps > 0
          ? `<p class="eyebrow">${copy.statistics}</p><div class="highlights">
        <section class="card"><p class="steps">${icon("shoe", 1.1)}${copy.steps}</p><b class="numeric">${whole(outing.steps)}</b></section>
        <section class="card"><p class="success">${icon("arrowUp", 1.1)}${copy.elevation}</p><b class="numeric">${outing.climb} m</b></section></div>`
          : ""
      }
    </div>`;
  }

  // ---------- Statistics ----------
  function statsView(metric: "steps" | "minutes") {
    const isSteps = metric === "steps";
    const values = isSteps ? [...state.week.steps, state.steps] : weekMinutes();
    const goal = isSteps ? state.stepsGoal : state.goal;
    const top = Math.max(goal, ...values) * 1.25;
    const format = (value: number) => (isSteps ? `${whole(value)} ${copy.stepsUnit}` : span(value));
    const figures: [string, string][] = [
      [format(sum(values)), copy.total],
      [format(Math.round(sum(values) / values.length)), copy.average],
      [format(Math.max(...values)), copy.bestDay],
    ];
    return `<div class="scroll" style="--tint:var(--${metric})">
      <div class="sheet-head"><div class="stats-title"><span class="tile">${icon(isSteps ? "shoe" : "timer", 2.3)}</span><div><p class="eyebrow">${copy.statistics}</p><h2 class="large-title">${isSteps ? copy.steps : copy.minutes}</h2></div></div>${closeButton()}</div>
      ${segmented(copy.period, [copy.dayTab, copy.week, copy.month, copy.year].map((label) => [label, "", label === copy.week]))}
      <section class="card">
        <b class="card-title">${isSteps ? copy.stepsPerDay : copy.minutesPerDay}</b>
        <div class="chart" aria-hidden="true"><span class="goal-mark" style="bottom:${(goal / top) * 100}%">${copy.goal}</span>${copy.initials.map((day, index) => `<i class="${(values[index] ?? 0) >= goal ? "" : "under"}" style="height:${((values[index] ?? 0) / top) * 100}%"><b>${day}</b></i>`).join("")}</div>
      </section>
      <dl class="card figure-row">${figures.map(([value, caption]) => `<div><dt>${caption}</dt><dd class="numeric">${value}</dd></div>`).join("")}</dl>
      ${isSteps ? "" : `<button type="button" class="pill" data-action="stats-recap">${icon("sparkles", 1.1)}${copy.seeRecap}</button>`}
    </div>`;
  }

  // ---------- Layers and navigation ----------
  const base = document.createElement("div");
  base.className = "layer base";
  const cover = document.createElement("div");
  cover.className = "layer cover";
  cover.hidden = true;
  const dim = document.createElement("div");
  dim.className = "dim";
  dim.dataset.action = "close";
  const sheetHost = document.createElement("div");
  sheetHost.className = "sheets";
  // « Rappel à 10:11 », said for a moment over the home.
  const toast = document.createElement("p");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  const brand = root.querySelector("template")!.innerHTML;
  app.replaceChildren(base, cover, dim, sheetHost, toast);
  const openers: (HTMLElement | null)[] = [];

  function keepScroll(layer: HTMLElement, render: () => string) {
    const scroll = layer.querySelector<HTMLElement>(".scroll");
    const top = scroll?.scrollTop ?? 0;
    layer.innerHTML = render();
    const next = layer.querySelector<HTMLElement>(".scroll");
    if (next) next.scrollTop = top;
  }

  function sheetContent(sheet: Sheet) {
    switch (sheet) {
      case "sport":
        return sportView();
      case "recap":
        return recapView();
      case "hydration":
        return hydrationView();
      case "settings":
        return settingsView();
      case "detail":
        return detailView(state.detail ?? state.outings[0]!);
      case "steps":
      case "minutes":
        return statsView(sheet);
    }
  }

  function renderBase() {
    keepScroll(base, todayView);
    watchCapsule();
  }

  function renderSheets() {
    const elements = [...sheetHost.children] as HTMLElement[];
    elements.forEach((element, index) => {
      const sheet = state.sheets[index];
      if (sheet) keepScroll(element, () => sheetContent(sheet));
    });
  }

  function refreshInert() {
    const top = sheetHost.lastElementChild as HTMLElement | null;
    const hasCover = !cover.hidden;
    base.inert = Boolean(top) || hasCover;
    cover.inert = Boolean(top);
    [...sheetHost.children].forEach((element) => ((element as HTMLElement).inert = element !== top));
    app.classList.toggle("has-sheet", Boolean(top));
    app.classList.toggle("has-cover", hasCover);
  }

  function animateIn(element: HTMLElement, className: string) {
    element.classList.add(className);
    if (reducedMotion) return element.classList.remove(className);
    requestAnimationFrame(() => requestAnimationFrame(() => element.classList.remove(className)));
  }

  function animateOut(element: HTMLElement, className: string, done: () => void) {
    if (reducedMotion) return done();
    element.classList.add(className);
    let finished = false;
    const end = () => {
      if (finished) return;
      finished = true;
      done();
    };
    element.addEventListener("transitionend", end, { once: true });
    setTimeout(end, 450);
  }

  function openSheet(sheet: Sheet, opener: HTMLElement | null) {
    if (state.menu) closeMenu();
    state.sheets.push(sheet);
    openers.push(opener);
    const element = document.createElement("div");
    element.className = "layer sheet";
    element.setAttribute("role", "dialog");
    element.setAttribute("aria-modal", "true");
    element.innerHTML = sheetContent(sheet);
    // The dialog is named after its title, as VoiceOver reads a sheet in the app.
    element.setAttribute("aria-label", element.querySelector("h2")?.textContent ?? "");
    sheetHost.append(element);
    animateIn(element, "entering");
    refreshInert();
    element.querySelector<HTMLElement>("[data-action='close'], button")?.focus({ preventScroll: true });
  }

  function closeSheet() {
    const element = sheetHost.lastElementChild as HTMLElement | null;
    if (!element) return;
    state.sheets.pop();
    const opener = openers.pop() ?? null;
    animateOut(element, "leaving", () => {
      element.remove();
      refreshInert();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else app.querySelector<HTMLElement>(".layer:not([inert]) button")?.focus({ preventScroll: true });
    });
    refreshInert();
  }

  function closeAllSheets() {
    state.sheets = [];
    openers.length = 0;
    sheetHost.replaceChildren();
    refreshInert();
  }

  function closeMenu() {
    const name = state.menu;
    state.menu = null;
    renderBase();
    renderSheets();
    if (name) app.querySelector<HTMLElement>(`.layer:not([inert]) [data-action="menu-${name}"]`)?.focus({ preventScroll: true });
  }

  function openMenu(name: Menu) {
    state.menu = name;
    renderBase();
    renderSheets();
    app.querySelector<HTMLElement>(".menu button")?.focus({ preventScroll: true });
  }

  let toastTimer: number | undefined;
  function showToast(text: string) {
    toast.innerHTML = `${icon("checkCircle", 1.2)}${text}`;
    toast.classList.add("shown");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("shown"), 2800);
  }

  /** Swaps what the cover shows: the live session is dark in both themes. */
  function showCover(html: string, isLive: boolean) {
    cover.innerHTML = html;
    cover.classList.toggle("theme-dark", isLive);
    cover.hidden = false;
  }

  let timer: number | undefined;
  function startSession(sport: Sport) {
    state.sport = sport;
    closeAllSheets();
    state.session = { sport, seconds: 0, paused: false, km: 0, steps: 0, kcal: 0, climb: 0 };
    state.finished = null;
    state.menu = null;
    showCover(sessionView(state.session), true);
    animateIn(cover, "entering");
    refreshInert();
    updateSession();
    window.clearInterval(timer);
    timer = window.setInterval(tick, 1000);
    cover.querySelector<HTMLElement>(".round.pause")?.focus({ preventScroll: true });
    renderBase();
  }

  function stopSession() {
    const session = state.session;
    if (!session) return;
    window.clearInterval(timer);
    const { sport } = session;
    const seconds = Math.max(session.seconds, 60);
    const outing: Outing = {
      title: sport.label,
      sport,
      seconds,
      km: Math.round(session.km * 100) / 100,
      climb: Math.round(session.climb),
      kcal: Math.max(1, Math.round(session.kcal)),
      steps: Math.round(session.steps),
      start: NOW,
      when: copy.thisMorning,
      range: fill(copy.todayRange, { a: timeOfDay(NOW), b: timeOfDay(NOW + seconds / 60) }),
      legs: [{ sport: sport.id, share: 1 }],
    };
    state.minutes += minutesOf(outing);
    state.steps += outing.steps;
    if (sport.lead === "pace" || sport.lead === "climb") state.km += outing.km;
    state.kcal += outing.kcal;
    // The goal reached ends a break.
    if (reached()) state.pausedFor = null;
    state.outings.unshift(outing);
    state.finished = outing;
    state.session = null;
    showCover(finishedView(outing), false);
    cover.querySelector<HTMLElement>(".primary")?.focus({ preventScroll: true });
    renderBase();
  }

  /** Leaves the session's cover for the home, at its top. */
  function leaveCover() {
    window.clearInterval(timer);
    state.session = null;
    state.finished = null;
    animateOut(cover, "leaving", () => {
      cover.hidden = true;
      cover.classList.remove("leaving");
      cover.replaceChildren();
      refreshInert();
      base.querySelector<HTMLElement>(".primary")?.focus({ preventScroll: true });
    });
    const scroll = base.querySelector<HTMLElement>(".scroll");
    if (scroll) scroll.scrollTop = 0;
  }

  // The capsule keeps « Démarrer » at the bottom once the hero scrolls away.
  function watchCapsule() {
    const scroll = base.querySelector<HTMLElement>(".scroll");
    const hero = base.querySelector<HTMLElement>("[data-hero]");
    const capsule = base.querySelector<HTMLElement>(".capsule");
    if (!scroll || !hero || !capsule) return;
    const update = () => {
      const shown = scroll.scrollTop > hero.offsetTop + hero.offsetHeight + 20;
      capsule.classList.toggle("shown", shown);
      capsule.inert = !shown;
    };
    scroll.addEventListener("scroll", update, { passive: true });
    update();
  }

  // ---------- Actions ----------
  app.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
    const action = target?.dataset.action;
    // A tap beside an open menu only closes it.
    if (state.menu && !(event.target as HTMLElement).closest(".menu")) return closeMenu();
    if (!target || !app.contains(target)) return;
    const sport = sports.find((candidate) => candidate.id === target.dataset.sport);
    switch (action) {
      case "start":
        return startSession(state.sport);
      case "start-sport":
        return sport && startSession(sport);
      case "pick-sport":
        if (sport) state.sport = sport;
        renderBase();
        return closeSheet();
      case "open-sport":
        return openSheet("sport", target);
      case "open-recap":
        state.recapTab = "week";
        state.recapDay = TODAY;
        return openSheet("recap", target);
      case "stats-recap":
        closeSheet();
        state.recapTab = "week";
        return openSheet("recap", null);
      case "open-recap-month":
        state.recapTab = "month";
        return openSheet("recap", target);
      case "open-hydration":
        return openSheet("hydration", target);
      case "open-settings":
        return openSheet("settings", target);
      case "open-steps":
        return openSheet("steps", target);
      case "open-minutes":
        return openSheet("minutes", target);
      case "open-detail":
        state.detail = state.outings[Number(target.dataset.outing ?? 0)] ?? state.outings[0]!;
        return openSheet("detail", target);
      case "see-detail":
        state.detail = state.finished ?? state.outings[0]!;
        return openSheet("detail", target);
      case "close":
        return closeSheet();
      case "tab-week":
      case "tab-month":
        state.recapTab = action === "tab-month" ? "month" : "week";
        return renderSheets();
      case "pick-day":
        state.recapDay = Number(target.dataset.day);
        renderSheets();
        return app.querySelector<HTMLElement>(`[data-day="${state.recapDay}"]`)?.focus({ preventScroll: true });
      case "toggle-year":
        state.yearShown = !state.yearShown;
        renderSheets();
        return app.querySelector<HTMLElement>('[data-action="toggle-year"]')?.focus({ preventScroll: true });
      case "menu-bell":
        return openMenu("bell");
      case "menu-break":
        return openMenu("break");
      case "snooze":
        closeMenu();
        return showToast(fill(copy.reminderAt, { a: timeOfDay(NOW + Number(target.dataset.minutes)) }));
      case "toggle-reminders":
        state.remindersOn = !state.remindersOn;
        return closeMenu();
      case "take-break":
        state.pausedFor = Number(target.dataset.break);
        return closeMenu();
      case "resume-streak":
        state.pausedFor = null;
        renderBase();
        return renderSheets();
      case "cancel":
        return leaveCover();
      case "drink":
      case "add-water":
        state.water.push({ at: NOW, ml: Number(target.dataset.ml ?? GLASS), source: copy.measuredBy });
        renderBase();
        renderSheets();
        // The button was drawn again: give the new one the focus.
        return app.querySelector<HTMLElement>(`.layer:not([inert]) [data-action="${action}"]${target.dataset.ml ? `[data-ml="${target.dataset.ml}"]` : ""}`)?.focus({ preventScroll: true });
      case "pause": {
        const session = state.session;
        if (!session) return;
        session.paused = !session.paused;
        target.innerHTML = icon(session.paused ? "play" : "pause", 2.6);
        target.setAttribute("aria-label", session.paused ? copy.resume : copy.pause);
        const label = bound("pause-label");
        if (label) label.textContent = session.paused ? copy.resume : copy.pause;
        return updateSession();
      }
      case "stop":
        // « Arrêter » is held about a second in the app; a keyboard press stops at once.
        if ((event as MouseEvent).detail === 0) return stopSession();
        return;
      case "finish":
        return leaveCover();
    }
  });

  let hold: number | undefined;
  const holdArc = () => app.querySelector<SVGCircleElement>('[data-bind="hold-arc"]');
  const cancelHold = () => {
    window.clearTimeout(hold);
    hold = undefined;
    const arc = holdArc();
    if (arc) {
      arc.style.transition = "none";
      arc.style.strokeDashoffset = arc.dataset.length ?? "0";
    }
  };
  app.addEventListener("pointerdown", (event) => {
    const stop = (event.target as HTMLElement).closest(".stop");
    if (!stop) return;
    const arc = holdArc();
    if (arc) {
      arc.style.transition = "stroke-dashoffset 0.9s linear";
      arc.style.strokeDashoffset = "0";
    }
    const label = bound("stop-label");
    if (label) label.textContent = copy.hold;
    hold = window.setTimeout(() => {
      hold = undefined;
      stopSession();
    }, 900);
  });
  for (const type of ["pointerup", "pointerleave", "pointercancel"]) {
    app.addEventListener(type, () => {
      if (hold === undefined) return;
      cancelHold();
      const label = bound("stop-label");
      if (label) label.textContent = copy.holdToStop;
    });
  }

  app.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (state.menu || state.sheets.length > 0)) {
      event.preventDefault();
      if (state.menu) closeMenu();
      else closeSheet();
    }
  });

  renderBase();
  refreshInert();
  root.classList.add("ready");
}
