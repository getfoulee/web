// The interactive demo in the home page's phone (src/components/DemoApp.astro):
// the app's screens redrawn from its v1.72.0 captures, with what they do. Today,
// « Quel sport ? », a session that runs (ten times faster than life), its end,
// the Bilan, the hydration sheet, the settings and an outing's detail. Nothing
// leaves the page: the numbers are the demo's, and a reload starts over.
import { icon } from "./demo-icons";
import type { demoCopy, demoSports } from "../lib/demo-copy";

type Copy = (typeof demoCopy)["fr"];
type SportData = (typeof demoSports)[number];
interface Sport {
  id: string;
  kind: "foot" | "ride" | "gym";
  icon: string;
  tint: string;
  favorite: boolean;
  label: string;
  title: string;
  noun: string;
}
interface Leg {
  tint: string;
  share: number;
}
interface Outing {
  title: string;
  icon: string;
  tint: string;
  seconds: number;
  km: number;
  climb: number;
  kcal: number;
  steps: number;
  start: number;
  when: string;
  legs: Leg[];
  isToday: boolean;
  noun?: string;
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

const NOW = 9 * 60 + 41; // 09:41, the status bar's time, as on the store boards
const SPEED = 10; // a session runs ten times faster than life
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
    kind: sport.kind as Sport["kind"],
    icon: sport.icon,
    tint: sport.tint,
    favorite: sport.favorite,
    label: sport[locale][0],
    title: sport[locale][1],
    noun: sport[locale][2],
  }));
  const app = root.querySelector<HTMLElement>(".app")!;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Formats, in the page's language ----------
  const tag = locale === "fr" ? "fr-FR" : "en-US";
  const integer = new Intl.NumberFormat(tag);
  const decimal = (value: number, digits = 1) => value.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w)\}/g, (_, key: string) => String(values[key] ?? ""));
  const pad = (value: number) => String(value).padStart(2, "0");
  const clock = (seconds: number) => {
    const whole = Math.floor(seconds);
    const hours = Math.floor(whole / 3600);
    return hours > 0 ? `${hours}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}` : `${pad(Math.floor(whole / 60))}:${pad(whole % 60)}`;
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
  const pace = (secondsPerKm: number) => `${Math.floor(secondsPerKm / 60)}'${pad(Math.round(secondsPerKm % 60))}"`;
  const litres = (millilitres: number) => decimal(millilitres / 1000);

  // ---------- The demo's day: Thursday, May 14, 09:41 ----------
  const state = {
    sport: sports[0]!,
    steps: 6420,
    stepsGoal: 10000,
    minutes: 22,
    goal: 30,
    km: 4.4,
    kcal: 286,
    streak: 34,
    record: 41,
    week: { minutes: [38, 33, 36], steps: [10450, 9120, 10720], km: [7.1, 6.4, 8.9], kcal: [352, 330, 364] },
    water: [
      { at: 8 * 60 + 10, ml: 250, source: copy.measuredBy },
      { at: 8 * 60 + 55, ml: 500, source: "Apple Watch" },
      { at: 9 * 60 + 30, ml: 250, source: copy.measuredBy },
    ],
    waterGoal: 2000,
    waterWeek: [1.2, 2.0, 2.2],
    outings: [
      {
        title: copy.lastOutingTitle,
        icon: "figureArms",
        tint: "run",
        seconds: 42 * 60,
        km: 4.2,
        climb: 12,
        kcal: 310,
        steps: 5640,
        start: 12 * 60 + 5,
        when: copy.yesterday,
        legs: [
          { tint: "walk", share: 0.43 },
          { tint: "run", share: 0.57 },
        ],
        isToday: false,
      },
    ] as Outing[],
    session: null as Session | null,
    finished: null as Outing | null,
    sheets: [] as Sheet[],
    detail: null as Outing | null,
    recapTab: "week" as "week" | "month",
  };
  const today = () => ({
    walked: state.outings.some((outing) => outing.isToday),
    reached: state.minutes >= state.goal,
  });
  const streak = () => state.streak + (today().reached ? 1 : 0);
  const waterTotal = () => state.water.reduce((sum, entry) => sum + entry.ml, 0);

  // ---------- Pieces ----------
  const ring = (size: number, width: number, progress: number, stroke: string, track = "var(--track)", extra = "") => {
    const radius = (size - width) / 2;
    const length = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(progress, 1));
    return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size / 10}em" height="${size / 10}em" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${track}" stroke-width="${width}"/>
      <circle class="arc" ${extra} cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"
        stroke-dasharray="${length}" stroke-dashoffset="${length * (1 - clamped)}" transform="rotate(-90 ${size / 2} ${size / 2})" data-length="${length}"/>
    </svg>`;
  };
  const gradients = `<svg width="0" height="0" class="defs" aria-hidden="true"><defs>
    <linearGradient id="demo-accent" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d97aff"/><stop offset=".5" stop-color="#bf5af2"/><stop offset="1" stop-color="#7c3aed"/></linearGradient>
    <linearGradient id="demo-activity" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--activity-1)"/><stop offset=".5" stop-color="var(--activity-2)"/><stop offset="1" stop-color="var(--activity-3)"/></linearGradient>
  </defs></svg>`;
  const header = (eyebrow: string, title: string, actions = "") => `
    <div class="sheet-head">
      <div><p class="eyebrow">${eyebrow}</p><h2 class="large-title">${title}</h2></div>
      <div class="head-actions">${actions}<button class="round" type="button" data-action="close" aria-label="${copy.close}">${icon("xmark", 1)}</button></div>
    </div>`;
  const legsBar = (legs: Leg[]) => `<span class="legs" aria-hidden="true">${legs.map((leg) => `<i style="flex:${leg.share};background:var(--sport-${leg.tint})"></i>`).join("")}</span>`;
  const outingLine = (outing: Outing) =>
    [outing.when, outing.km > 0 ? `${decimal(outing.km)} km` : "", outing.climb > 0 ? `↑ ${outing.climb} m` : ""].filter(Boolean).join(" · ");

  // ---------- Today ----------
  function todayView() {
    const { walked, reached } = today();
    const sport = state.sport;
    const outing = state.outings[0];
    const water = waterTotal();
    const weekSteps = state.week.steps.reduce((a, b) => a + b, 0) + state.steps;
    const weekMinutes = state.week.minutes.reduce((a, b) => a + b, 0) + state.minutes;
    const weekKm = state.week.km.reduce((a, b) => a + b, 0) + state.km;
    const weekKcal = state.week.kcal.reduce((a, b) => a + b, 0) + state.kcal;
    const left = Math.max(state.goal - state.minutes, 0);
    const minutesText = `<span class="green">${span(walked ? state.minutes : left)}</span>`;
    const heroText = walked ? fill(copy.wellDone, { a: minutesText }) : fill(copy.toGo, { a: minutesText });
    const chip = walked
      ? `<span class="chip green-chip">${icon("check", 1.1)}${copy.finished}</span>`
      : reached
        ? `<span class="chip green-chip">${icon("target", 1.1)}${copy.goalReached}</span>`
        : `<span class="chip purple-chip">${icon("target", 1.1)}${copy.dayGoal}</span>`;
    const center = walked
      ? `<span class="ring-center done">${icon("check", 3, "accent")}<b>${copy.done}</b></span>`
      : `<span class="ring-center">${icon(sport.icon, 3, "accent")}</span>`;
    const segments = Math.round(state.waterGoal / GLASS);
    return `
      <div class="scroll" data-scroll="today">
        <header class="today-head">
          <div><p class="eyebrow">${copy.date}</p><h2 class="large-title">${copy.today}</h2></div>
          <div class="today-actions">
            <button class="streak-badge" type="button" data-action="open-recap-month" aria-label="${fill(copy.streakLabel, { v: fill(copy.streakDays, { n: streak() }), n: streak() })}">${icon("flame", 1)}<b>${fill(copy.streakDays, { n: streak() })}</b></button>
            <button class="gear" type="button" data-action="open-settings" aria-label="${copy.settings}">${icon("gear", 1)}</button>
          </div>
        </header>

        <section class="card hero" data-hero>
          <div class="hero-row">
            <div class="hero-ring">
              <div class="dual-ring">
                ${ring(128, 13, state.steps / state.stepsGoal, "url(#demo-accent)")}
                <span class="inner">${ring(100, 13, state.minutes / state.goal, "url(#demo-activity)")}</span>
                ${center}
              </div>
              <p class="legend"><i class="dot steps-dot"></i>${fill(copy.legendSteps, { n: integer.format(state.steps) })}<br /><i class="dot minutes-dot"></i>${fill(copy.legendMinutes, { n: state.minutes })}</p>
            </div>
            <div class="hero-copy">
              ${chip}
              <p class="title3">${heroText}</p>
              <p class="weather">${icon("sun", 1.1, "sun")}${copy.weather}</p>
            </div>
          </div>
          <button class="primary" type="button" data-action="start">${icon(sport.icon, 1.1)}${fill(copy.start, { a: sport.label })}</button>
          <div class="hero-links">
            <button type="button" data-action="open-recap">${icon("sparkles", 1)}${copy.recap}</button>
            <span class="divider" aria-hidden="true"></span>
            <button type="button" data-action="open-sport">${icon("list", 1)}${copy.otherSport}</button>
          </div>
        </section>

        <section class="card stats">
          <button type="button" class="stat" data-action="open-steps">
            <span class="stat-label steps">${icon("shoe", 1.1)}${copy.steps}</span>
            <span class="stat-value"><b>${integer.format(state.steps)}</b><small> / ${integer.format(state.stepsGoal)}</small></span>
            <span class="stat-week">${copy.week} <b>${integer.format(weekSteps)}</b></span>
          </button>
          <button type="button" class="stat" data-action="open-minutes">
            <span class="stat-label minutes">${icon("timer", 1.1)}${copy.minutes}</span>
            <span class="stat-value"><b>${state.minutes}</b><small> / ${state.goal}</small></span>
            <span class="stat-week">${copy.week} <b>${span(weekMinutes)}</b></span>
          </button>
          <div class="stat">
            <span class="stat-label distance">${icon("location", 1.1)}${copy.onFoot}</span>
            <span class="stat-value"><b>${decimal(state.km)} km</b></span>
            <span class="stat-week">${copy.week} <b>${decimal(weekKm)} km</b></span>
          </div>
          <div class="stat">
            <span class="stat-label calories">${icon("flame", 1.1)}${copy.calories}</span>
            <span class="stat-value"><b>${integer.format(state.kcal)}</b><small> kcal</small></span>
            <span class="stat-week">${copy.week} <b>${integer.format(weekKcal)}</b></span>
          </div>
        </section>

        ${
          outing
            ? `<button type="button" class="card last-outing" data-action="open-detail">
            <span class="tile" style="color:var(--sport-${outing.tint})">${icon(outing.icon, 2.6)}</span>
            <span class="last-body">
              <span class="last-top"><b>${outing.title}</b><b class="numeric">${clock(outing.seconds)}</b></span>
              ${legsBar(outing.legs)}
              <span class="sub">${outingLine(outing)}</span>
            </span>
            ${icon("chevronRight", 1.3, "chevron")}
          </button>`
            : ""
        }

        <section class="card water-card">
          <div class="water-top">
            <button type="button" class="water-open" data-action="open-hydration">${icon("drop", 1.1, "teal")}<b>${litres(water)} / ${litres(state.waterGoal)} L</b></button>
            <button type="button" class="pill-teal" data-action="drink">${icon("drop", 1)}${copy.hadGlass}</button>
          </div>
          <span class="segments" aria-hidden="true">${Array.from({ length: segments }, (_, index) => `<i class="${index < Math.round(water / GLASS) ? "full" : ""}"></i>`).join("")}</span>
        </section>
      </div>
      <button class="capsule" type="button" data-action="start" tabindex="-1" aria-hidden="true">${icon(sport.icon, 1.1)}${fill(copy.start, { a: sport.label })}</button>`;
  }

  // ---------- « Quel sport ? » ----------
  function sportView() {
    const row = (sport: Sport) => `
      <li class="sport-row${sport.id === state.sport.id ? " selected" : ""}">
        <button type="button" class="sport-pick" data-action="pick-sport" data-sport="${sport.id}" aria-pressed="${sport.id === state.sport.id}">
          <span class="sport-tile" style="background:var(--sport-${sport.tint})">${icon(sport.icon, 1.4)}</span>
          <b>${sport.label}</b>
          ${sport.id === state.sport.id ? icon("check", 1.2, "accent") : ""}
        </button>
        <button type="button" class="sport-go" data-action="start-sport" data-sport="${sport.id}" aria-label="${fill(copy.startNow, { a: sport.label })}">${icon("play", 1)}</button>
      </li>`;
    return `<div class="scroll">
      ${header(copy.otherSport.toUpperCase(), copy.whichSport)}
      <p class="section-title">${copy.favorites}</p>
      <ul class="card list">${sports.filter((sport) => sport.favorite).map(row).join("")}</ul>
      <p class="section-title">${copy.otherSports}</p>
      <ul class="card list">${sports.filter((sport) => !sport.favorite).map(row).join("")}</ul>
    </div>`;
  }

  // ---------- The session ----------
  function sessionView(session: Session) {
    const sport = session.sport;
    const foot = sport.kind === "foot";
    const ride = sport.kind === "ride";
    return `<div class="scroll session">
      <span class="chip progress-chip">${copy.inProgress}</span>
      <h2 class="large-title">${sport.title}</h2>
      <p class="big-clock numeric" data-bind="clock">${clock(session.seconds)}</p>
      <p class="caption-caps">${copy.duration}</p>
      <p class="sport-caps" style="color:var(--sport-${sport.tint})">${sport.label.toUpperCase()}</p>
      <div class="lead-row">
        <div><b class="lead-left numeric" data-bind="lead">—</b><span>${foot ? copy.pace : ride ? copy.speed : "bpm"}</span></div>
        <div class="right"><b class="lead-right numeric" data-bind="km">${foot || ride ? decimal(session.km, 2) : integer.format(session.kcal)}</b><span>${foot || ride ? "km" : "kcal"}</span></div>
      </div>
      <div class="goal-row">
        <div class="goal-ring">
          ${ring(170, 20, 0, "url(#demo-accent)", "var(--track)", 'data-bind="goal-arc"')}
          <span class="goal-center"><b data-bind="goal-left"></b><small data-bind="goal-caption">${copy.toGoal}</small></span>
        </div>
        <dl class="mini-grid">
          <div><dt>${copy.stepsUnit}</dt><dd class="numeric" data-bind="steps">0</dd></div>
          <div><dt>kcal</dt><dd class="numeric" data-bind="kcal">0</dd></div>
          <div><dt>${copy.climb}</dt><dd class="numeric" data-bind="climb">↑ 0 m</dd></div>
          <div><dt>${copy.descent}</dt><dd class="numeric">↓ 0 m</dd></div>
        </dl>
      </div>
      ${foot || ride ? `<div class="map-strip" aria-hidden="true"><span class="expand">${copy.expand}</span><svg viewBox="0 0 300 80" preserveAspectRatio="none"><path d="M40 70 C 80 60, 110 40, 150 44 S 210 30, 240 12" fill="none" stroke="var(--sport-${sport.tint})" stroke-width="5" stroke-linecap="round"/></svg><span class="map-dot" style="background:var(--sport-${sport.tint})">${icon(sport.icon, 1.2)}</span></div>` : ""}
      <div class="controls">
        <div class="control">
          <button type="button" class="stop" data-action="stop" aria-label="${copy.stop}">
            ${ring(68, 4, 0, "var(--stop)", "transparent", 'data-bind="hold-arc"')}<i></i>
          </button>
          <span data-bind="stop-label">${copy.stop}</span>
        </div>
        <div class="control">
          <button type="button" class="pause-button" data-action="pause" aria-label="${session.paused ? copy.resume : copy.pause}" data-bind="pause">${icon(session.paused ? "play" : "pause", 3.2)}</button>
          <span data-bind="pause-label">${session.paused ? copy.resume : copy.pause}</span>
        </div>
      </div>
    </div>`;
  }

  function updateSession() {
    const session = state.session;
    if (!session) return;
    const set = (bind: string, text: string) => {
      const element = app.querySelector<HTMLElement>(`[data-bind="${bind}"]`);
      if (element && element.textContent !== text) element.textContent = text;
    };
    const sport = session.sport;
    set("clock", clock(session.seconds));
    if (sport.kind === "foot") set("lead", session.km > 0.05 ? pace(session.seconds / session.km) : "—");
    else if (sport.kind === "ride") set("lead", session.seconds > 20 ? decimal((session.km / session.seconds) * 3600) : "—");
    else set("lead", session.seconds > 20 ? String(118 + Math.round(Math.sin(session.seconds / 40) * 6)) : "—");
    set("km", sport.kind === "gym" ? integer.format(Math.round(session.kcal)) : decimal(session.km, 2));
    set("steps", integer.format(Math.round(session.steps)));
    set("kcal", integer.format(Math.round(session.kcal)));
    set("climb", `↑ ${Math.round(session.climb)} m`);
    const done = state.minutes + session.seconds / 60;
    const left = Math.ceil(state.goal - done);
    set("goal-left", left > 0 ? `${left} min` : "✓");
    set("goal-caption", left > 0 ? copy.toGoal : copy.goalReached);
    const arc = app.querySelector<SVGCircleElement>('[data-bind="goal-arc"]');
    if (arc) arc.style.strokeDashoffset = String(Number(arc.dataset.length) * (1 - Math.min(done / state.goal, 1)));
  }

  function tick() {
    const session = state.session;
    if (!session || session.paused || state.finished) return;
    session.seconds += SPEED;
    const perSecond = { foot: session.sport.id === "walk" || session.sport.id === "hike" ? 1.4 : 2.9, ride: 6, gym: 0 }[session.sport.kind];
    session.km += (perSecond * SPEED) / 1000;
    session.steps += session.sport.kind === "foot" ? (session.sport.id === "walk" || session.sport.id === "hike" ? 1.85 : 2.75) * SPEED : 0;
    session.kcal += (session.sport.kind === "gym" ? 0.14 : session.sport.kind === "ride" ? 0.13 : 0.09) * SPEED;
    if (session.sport.kind !== "gym" && Math.floor(session.seconds / 40) !== Math.floor((session.seconds - SPEED) / 40)) session.climb += 1;
    updateSession();
  }

  // ---------- The end of a session ----------
  function finishedView(outing: Outing) {
    const minutes = state.minutes;
    const reached = minutes >= state.goal;
    const outingMinutes = Math.max(1, Math.round(outing.seconds / 60));
    const sport = sports.find((candidate) => candidate.icon === outing.icon) ?? state.sport;
    const figures: [string, string][] = [
      [clock(outing.seconds), copy.durationLabel],
      sport.kind === "gym" ? [`${integer.format(outing.steps)}`, copy.stepsUnit] : [`${decimal(outing.km, 2)} km`, copy.distance],
      sport.kind === "foot" && outing.km > 0.05 ? [pace(outing.seconds / outing.km), copy.paceLabel] : sport.kind === "ride" ? [`${decimal((outing.km / outing.seconds) * 3600)} km/h`, copy.paceLabel] : ["118 bpm", copy.hrAvg],
      [`${integer.format(outing.kcal)} kcal`, copy.calories],
    ];
    return `<div class="scroll finished">
      ${sport.kind === "gym" ? `<div class="finished-badge" style="background:var(--sport-${outing.tint})">${icon(outing.icon, 4)}</div>` : `<div class="route-card" aria-hidden="true"><svg viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice"><rect width="400" height="190" fill="var(--map-bg)"/><path d="M0 60h400M0 130h400M90 0v190M230 0v190M330 0v190" stroke="var(--map-street)" stroke-width="10"/><path d="M60 150 C 100 120, 120 70, 180 80 S 270 120, 330 40" fill="none" stroke="var(--sport-${outing.tint})" stroke-width="7" stroke-linecap="round"/><circle cx="60" cy="150" r="9" fill="#30d158" stroke="#fff" stroke-width="3"/><circle cx="330" cy="40" r="9" fill="#ff453a" stroke="#fff" stroke-width="3"/></svg></div>`}
      <p class="hours">${timeOfDay(outing.start)} → ${timeOfDay(outing.start + outing.seconds / 60)}</p>
      <h2 class="large-title">${fill(copy.finishedTitle, { a: outing.noun ?? "" })}</h2>
      <dl class="figures">${figures.map(([value, caption]) => `<div><dd class="numeric">${value}</dd><dt>${caption}</dt></div>`).join("")}</dl>
      <section class="card goal-card">
        ${ring(64, 9, minutes / state.goal, "url(#demo-activity)")}
        <div>
          <b>${reached ? copy.dayGoalReached : fill(copy.minutesLeft, { n: state.goal - minutes })}</b>
          <span class="sub">${fill(copy.goalLine, { a: minutes, b: state.goal, c: outingMinutes })}</span>
          <span class="streak-line">${icon("flame", 1)}${fill(copy.streakLine, { n: streak() })}</span>
        </div>
      </section>
      <div class="finish-buttons">
        <button type="button" class="secondary" data-action="see-detail">${copy.seeDetail}</button>
        <button type="button" class="primary" data-action="finish">${copy.finish}</button>
      </div>
    </div>`;
  }

  // ---------- The Bilan ----------
  function recapView() {
    const { reached } = today();
    const days = [...state.week.minutes, state.minutes];
    const met = days.filter((minutes) => minutes >= state.goal).length;
    const total = days.reduce((a, b) => a + b, 0);
    const month = state.recapTab === "month";
    const monthDaysMet = 10 + (reached ? 0 : -1);
    const ringValue = month ? `${monthDaysMet}/${10}` : `${met}/${days.length}`;
    const perfect = month ? monthDaysMet === 10 : met === days.length;
    const line = perfect ? (month ? copy.perfectMonth : copy.perfectWeek) : fill(copy.goalMet, { a: month ? monthDaysMet : met, b: month ? 10 : days.length });
    const monthTotal = 7 * 60 + 24 - 42 + total - 149;
    const dayRing = (minutes: number | null, index: number) => {
      const isToday = index === 3;
      if (minutes === null) return `<li><span class="day-ring empty"></span><b>${copy.weekdays[index]}</b><small></small></li>`;
      return `<li class="${isToday ? "today" : ""}">${ring(48, 6, minutes / state.goal, "var(--activity-2)")}<b>${copy.weekdays[index]}</b><small>${minutes}</small></li>`;
    };
    const monthGrid = () => {
      const cells: string[] = [];
      for (let blank = 0; blank < 4; blank++) cells.push("<span></span>");
      for (let day = 1; day <= 31; day++) {
        const past = day < 14 || (day === 14 && reached);
        const rest = day % 7 === 2 || day % 7 === 3;
        const isToday = day === 14;
        cells.push(
          `<span class="cal${past && !rest ? " met" : ""}${rest && day < 14 ? " rest" : ""}${isToday ? " today" : ""}${day > 14 ? " future" : ""}">${day}</span>`,
        );
      }
      return `<div class="cal-grid">${copy.weekdays.map((label) => `<b>${label}</b>`).join("")}${cells.join("")}</div>`;
    };
    const todays = state.outings.filter((outing) => outing.isToday);
    const listed = month ? state.outings : [...todays, ...state.outings.filter((outing) => !outing.isToday)];
    const count = listed.length + (month ? 9 : 2);
    return `<div class="scroll">
      ${header(copy.recapEyebrow, copy.yourRecap, `<span class="round ghost" aria-hidden="true">${icon("share", 1)}</span>`)}
      <section class="card streak-card">
        <div class="streak-top">
          <span class="flame-tile">${icon("flame", 2.4)}</span>
          <div><p class="eyebrow">${copy.currentStreak}</p><p class="streak-big"><b>${streak()}</b> ${copy.days}</p></div>
        </div>
        <p class="record-line"><b>${fill(copy.toRecord, { n: state.record - streak() })}</b><span>${streak()} / ${state.record}</span></p>
        <span class="bar"><i style="width:${(streak() / state.record) * 100}%"></i></span>
      </section>
      <div class="segmented" role="tablist">
        <button type="button" role="tab" aria-selected="${!month}" data-action="tab-week">${copy.week}</button>
        <button type="button" role="tab" aria-selected="${month}" data-action="tab-month">${copy.month}</button>
      </div>
      <p class="range">${icon("chevronLeft", 1.2)}<b>${month ? copy.monthRange : copy.weekRange}</b>${icon("chevronRight", 1.2, "faint")}</p>
      <section class="card week-goal">
        <div class="week-ring">${ring(150, 22, perfect ? 1 : month ? monthDaysMet / 10 : met / days.length, "var(--activity-2)")}<span><b>${ringValue}</b><small>${copy.goals}</small></span></div>
        <div><p class="week-total">${span(month ? monthTotal : total)}</p><p class="week-line">${line}</p></div>
      </section>
      <section class="card">
        <p class="card-title">${month ? copy.monthGlance : copy.dayByDay}</p>
        ${month ? monthGrid() : `<ul class="day-rings">${[...days, null, null, null].map(dayRing).join("")}</ul>`}
        <p class="key"><i class="key-met"></i>${copy.goalHeld}<i class="key-rest"></i>${copy.restDay}</p>
      </section>
      <section class="card">
        <p class="card-title row"><b>${copy.weekOutings}</b><small>${fill(copy.outingsCount, { n: count, a: span(month ? monthTotal : total) })}</small></p>
        ${listed
          .map(
            (outing) => `<button type="button" class="recap-outing" data-action="open-detail" data-outing="${state.outings.indexOf(outing)}">
            <span class="tile small" style="color:var(--sport-${outing.tint})">${icon(outing.icon, 2)}</span>
            <span class="last-body"><span class="last-top"><b>${outing.title}</b><b>${Math.round(outing.seconds / 60)} min</b></span>
            <span class="sub">${timeOfDay(outing.start)}${outing.km > 0 ? ` · ${decimal(outing.km)} km` : ""} · ${integer.format(outing.kcal)} kcal</span>${legsBar(outing.legs)}</span>
          </button>`,
          )
          .join("")}
      </section>
    </div>`;
  }

  // ---------- Hydration ----------
  function hydrationView() {
    const total = waterTotal();
    const level = Math.min(total / state.waterGoal, 1);
    const week = [...state.waterWeek, total / 1000];
    const met = week.filter((value) => value >= state.waterGoal / 1000).length;
    const average = week.reduce((a, b) => a + b, 0) / week.length;
    const amounts = [150, 250, 400, 500];
    const glassIcons = ["dropOutline", "drop", "dropOutline", "bottle"];
    return `<div class="scroll">
      ${header(copy.hydrationEyebrow, copy.today)}
      <section class="card water-hero">
        <svg class="big-drop" viewBox="0 0 100 130" aria-hidden="true"><defs><clipPath id="demo-drop"><path d="M50 4 C 50 4 6 60 6 86 a44 44 0 0 0 88 0 C 94 60 50 4 50 4z"/></clipPath><linearGradient id="demo-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ee6f0"/><stop offset="1" stop-color="#00b5c8"/></linearGradient></defs>
          <g clip-path="url(#demo-drop)"><rect width="100" height="130" fill="var(--drop-empty)"/><rect class="drop-level" y="${130 - 126 * level}" width="100" height="130" fill="url(#demo-water)"/></g>
          <path d="M50 4 C 50 4 6 60 6 86 a44 44 0 0 0 88 0 C 94 60 50 4 50 4z" fill="none" stroke="#3fd3e0" stroke-width="2"/></svg>
        <div><p class="water-big"><b>${litres(total)}</b><small> / ${litres(state.waterGoal)} L</small></p><p class="pace-line">${icon("rabbit", 1.2)}${copy.ahead}</p></div>
      </section>
      <div class="glass-grid">${amounts
        .map(
          (amount, index) =>
            `<button type="button" class="card glass" data-action="add-water" data-ml="${amount}">${icon(glassIcons[index]!, 1.6, "teal")}<b>${copy.glasses[index]![0]}</b><small>${copy.glasses[index]![1]}</small></button>`,
        )
        .join("")}</div>
      <section class="card">
        <p class="card-title">${copy.glassByGlass}</p>
        <ol class="timeline">${[...state.water]
          .reverse()
          .map((entry) => `<li><small>${timeOfDay(entry.at)}</small><i></i><b>${entry.ml} mL</b><span>${entry.source}</span></li>`)
          .join("")}</ol>
      </section>
      <section class="card">
        <p class="card-title">${copy.thisWeek}</p>
        <ul class="day-rings water-rings">${[...week, null, null, null]
          .map((value, index) =>
            value === null
              ? `<li><span class="day-ring empty"></span><b>${copy.weekdays[index]}</b><small></small></li>`
              : `<li>${ring(48, 6, value / (state.waterGoal / 1000), "var(--water)")}<b>${copy.weekdays[index]}</b><small>${decimal(value)}</small></li>`,
          )
          .join("")}</ul>
        <p class="key teal-text">${icon("checkCircle", 1.2)}${fill(copy.waterGoal, { a: met, b: week.length })} <span class="sub">${fill(copy.waterAverage, { a: decimal(average) })}</span></p>
      </section>
      <p class="settings-link">${icon("sliders", 1.2)}${copy.waterSettings}</p>
    </div>`;
  }

  // ---------- Settings ----------
  function settingsView() {
    const tints: Record<string, string> = {
      goals: "#30d158",
      schedule: "#5e5ce6",
      hydration: "#00b5c8",
      routines: "#5e5ce6",
      gyms: "#5e5ce6",
      notifications: "#ff453a",
      access: "#ff9f0a",
      appearance: "#bf5af2",
      garmin: "#7c3aed",
      about: "#8e8e93",
    };
    const icons: Record<string, string> = {
      goals: "target",
      schedule: "calendar",
      hydration: "drop",
      routines: "figureStrength",
      gyms: "building",
      notifications: "bell",
      access: "hand",
      appearance: "circleHalf",
      garmin: "watch",
      about: "info",
    };
    const groups = [copy.settingsRows.slice(0, 5), copy.settingsRows.slice(5, 8), copy.settingsRows.slice(8)];
    return `<div class="scroll">
      ${header(copy.settingsEyebrow, copy.settings)}
      ${groups
        .map(
          (rows) =>
            `<ul class="card list settings-list">${rows
              .map(
                ([title, detail, key]) =>
                  `<li><span class="settings-icon" style="background:${tints[key]}">${icon(icons[key]!, 1.3)}</span><span class="settings-text"><b>${title}</b><small>${detail}</small></span>${icon("chevronRight", 1.1, "chevron")}</li>`,
              )
              .join("")}</ul>`,
        )
        .join("")}
    </div>`;
  }

  // ---------- An outing's detail ----------
  function detailView(outing: Outing) {
    const end = outing.start + outing.seconds / 60;
    const date = outing.isToday ? fill(copy.detailDate, { a: timeOfDay(outing.start), b: timeOfDay(end) }) : copy.yesterdayDate;
    const figures = [
      outing.km > 0 ? [`${decimal(outing.km, 2)} km`, copy.distance] : [integer.format(outing.steps), copy.stepsUnit],
      [`↑ ${outing.climb} m`, copy.climb],
      [`${integer.format(outing.kcal)} kcal`, copy.calories],
      ["114", "bpm"],
    ];
    return `<div class="scroll detail">
      <div class="nav-bar">
        <button class="round" type="button" data-action="close" aria-label="${copy.back}">${icon("chevronLeft", 1.1)}</button>
        <b>${copy.detail}</b>
        <span class="round ghost" aria-hidden="true">${icon("share", 1)}</span>
      </div>
      <section class="card detail-hero">
        <p class="eyebrow">${date}</p>
        <p class="detail-time numeric">${clock(outing.seconds)}</p>
        <p class="sub">${outing.title} · ${copy.measuredBy}</p>
        <dl class="figures">${figures.map(([value, caption]) => `<div><dd class="numeric">${value}</dd><dt>${caption}</dt></div>`).join("")}</dl>
      </section>
      <section class="card">
        <p class="eyebrow">${copy.parts}</p>
        ${legsBar(outing.legs).replace('class="legs"', 'class="legs thick"')}
        ${outing.legs
          .map((leg) => {
            const sport = sports.find((candidate) => candidate.tint === leg.tint && candidate.kind !== "gym") ?? state.sport;
            const seconds = outing.seconds * leg.share;
            return `<p class="leg-row"><span style="color:var(--sport-${leg.tint})">${icon(sport.icon, 1.6)}</span><span><b style="color:var(--sport-${leg.tint})">${outing.legs.length > 1 ? sport.label : outing.title}</b><small>${outing.km > 0 ? `${decimal(outing.km * leg.share, 2)} km` : ""}</small></span><b class="numeric">${clock(seconds)}</b></p>`;
          })
          .join("")}
      </section>
      <section class="card">
        <p class="card-title row"><b>${icon("heart", 1.1, "red")} ${copy.heartRate}</b><b class="red">114 bpm</b></p>
        <dl class="figures three"><div><dd>102</dd><dt>${copy.hrMin}</dt></div><div><dd>114</dd><dt>${copy.hrAvg}</dt></div><div><dd>131</dd><dt>${copy.hrMax}</dt></div></dl>
        <svg class="hr-chart" viewBox="0 0 300 90" preserveAspectRatio="none" aria-hidden="true"><rect width="${300 * (outing.legs[0]?.share ?? 1)}" height="90" fill="var(--sport-${outing.legs[0]?.tint ?? outing.tint})" opacity=".14"/><rect x="${300 * (outing.legs[0]?.share ?? 1)}" width="300" height="90" fill="var(--sport-${outing.legs[1]?.tint ?? outing.tint})" opacity=".14"/><path d="M0 60 C 40 52, 60 50, 100 48 S 160 50, 200 40 S 260 30, 300 22" fill="none" stroke="#ff453a" stroke-width="2.5"/></svg>
      </section>
    </div>`;
  }

  // ---------- Stats ----------
  function statsView(metric: "steps" | "minutes") {
    const values = metric === "steps" ? [...state.week.steps, state.steps] : [...state.week.minutes, state.minutes];
    const goal = metric === "steps" ? state.stepsGoal : state.goal;
    const top = metric === "steps" ? 12000 : 45;
    const total = values.reduce((a, b) => a + b, 0);
    const best = Math.max(...values);
    const format = (value: number) => (metric === "steps" ? `${integer.format(value)} ${copy.stepsUnit}` : span(value));
    return `<div class="scroll">
      ${header(locale === "fr" ? "STATISTIQUES" : "STATISTICS", metric === "steps" ? copy.steps : copy.minutes)}
      <section class="card">
        <div class="bars" aria-hidden="true">
          <span class="goal-line" style="bottom:${(goal / top) * 100}%"></span>
          ${values.map((value, index) => `<i class="${metric}${value >= goal ? "" : " under"}" style="height:${(value / top) * 100}%"><b>${copy.weekdays[index]}</b></i>`).join("")}
          ${[0, 0, 0].map(() => "<i class='empty'></i>").join("")}
        </div>
      </section>
      <dl class="card figures three"><div><dd>${format(total)}</dd><dt>Total</dt></div><div><dd>${format(Math.round(total / values.length))}</dd><dt>${locale === "fr" ? "Moyenne / jour" : "Average / day"}</dt></div><div><dd>${format(best)}</dd><dt>${locale === "fr" ? "Meilleur jour" : "Best day"}</dt></div></dl>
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
  app.replaceChildren();
  app.insertAdjacentHTML("afterbegin", gradients);
  app.append(base, cover, dim, sheetHost);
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
    state.sheets.push(sheet);
    openers.push(opener);
    const element = document.createElement("div");
    element.className = "layer sheet";
    element.setAttribute("role", "dialog");
    element.setAttribute("aria-modal", "true");
    element.innerHTML = sheetContent(sheet);
    // The dialog is named after its title, as VoiceOver reads a sheet in the app.
    element.setAttribute("aria-label", element.querySelector(".large-title, .nav-bar b")?.textContent ?? "");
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

  let timer: number | undefined;
  function startSession(sport: Sport) {
    state.sport = sport;
    closeAllSheets();
    state.session = { sport, seconds: 0, paused: false, km: 0, steps: 0, kcal: 0, climb: 0 };
    state.finished = null;
    cover.innerHTML = sessionView(state.session);
    cover.hidden = false;
    animateIn(cover, "entering");
    refreshInert();
    updateSession();
    window.clearInterval(timer);
    timer = window.setInterval(tick, 1000);
    cover.querySelector<HTMLElement>(".pause-button")?.focus({ preventScroll: true });
    renderBase();
  }

  function stopSession() {
    const session = state.session;
    if (!session) return;
    window.clearInterval(timer);
    const minutes = Math.max(1, Math.round(session.seconds / 60));
    const outing: Outing = {
      title: session.sport.label,
      icon: session.sport.icon,
      tint: session.sport.tint,
      seconds: Math.max(session.seconds, 60),
      km: session.sport.kind === "gym" ? 0 : Math.round(session.km * 100) / 100,
      climb: Math.round(session.climb),
      kcal: Math.max(5, Math.round(session.kcal)),
      steps: Math.round(session.steps),
      start: NOW,
      when: copy.justNow,
      legs: [{ tint: session.sport.tint, share: 1 }],
      isToday: true,
      noun: session.sport.noun.charAt(0).toUpperCase() + session.sport.noun.slice(1),
    };
    state.minutes += minutes;
    state.steps += outing.steps;
    if (session.sport.kind === "foot") state.km = Math.round((state.km + outing.km) * 10) / 10;
    state.kcal += outing.kcal;
    state.outings.unshift(outing);
    state.finished = outing;
    state.session = null;
    cover.innerHTML = finishedView(outing);
    cover.querySelector<HTMLElement>(".primary")?.focus({ preventScroll: true });
    renderBase();
  }

  function finish() {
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
    const update = () => capsule.classList.toggle("shown", scroll.scrollTop > hero.offsetTop + hero.offsetHeight - 40);
    scroll.addEventListener("scroll", update, { passive: true });
    update();
  }

  // ---------- Actions ----------
  app.addEventListener("click", (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!target || !app.contains(target)) return;
    const action = target.dataset.action;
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
        return openSheet("recap", target);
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
      case "drink":
      case "add-water":
        state.water.push({ at: NOW, ml: Number(target.dataset.ml ?? GLASS), source: copy.measuredBy });
        renderBase();
        renderSheets();
        target.classList.add("pulse");
        return;
      case "pause": {
        const session = state.session;
        if (!session) return;
        session.paused = !session.paused;
        target.innerHTML = icon(session.paused ? "play" : "pause", 3.2);
        target.setAttribute("aria-label", session.paused ? copy.resume : copy.pause);
        const label = app.querySelector<HTMLElement>('[data-bind="pause-label"]');
        if (label) label.textContent = session.paused ? copy.resume : copy.pause;
        return;
      }
      case "stop":
        // « Arrêter » is held about a second in the app; a keyboard press stops at once.
        if ((event as MouseEvent).detail === 0) return stopSession();
        return;
      case "finish":
        return finish();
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
    const label = app.querySelector<HTMLElement>('[data-bind="stop-label"]');
    if (label) label.textContent = copy.holdToStop;
    hold = window.setTimeout(() => {
      hold = undefined;
      stopSession();
    }, 900);
  });
  for (const type of ["pointerup", "pointerleave", "pointercancel"]) {
    app.addEventListener(type, () => {
      if (hold === undefined) return;
      cancelHold();
      const label = app.querySelector<HTMLElement>('[data-bind="stop-label"]');
      if (label) setTimeout(() => (label.textContent = copy.stop), 900);
    });
  }

  app.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.sheets.length > 0) {
      event.preventDefault();
      closeSheet();
    }
  });

  renderBase();
  refreshInert();
  root.classList.add("ready");
}
