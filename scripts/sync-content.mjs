// Copies the app's documents that the site shows into src/content/, from a
// checkout of getfoulee/foulee (`../foulee` by default, or the path given as
// the first argument), and the watches the Garmin app supports, from one of
// getfoulee/garmin (`../garmin`, or the second argument). Links
// between the app's documents become the site's addresses. Also writes the
// app's GitHub releases to src/content/releases.json, for the « Nouveautés »
// and « What's new » pages (GH_TOKEN, when set, lifts the API's rate limit).
// Prints each file that changed; the sync workflow turns a change into a pull
// request.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const app = process.argv[2] ?? "../foulee";
const garmin = process.argv[3] ?? "../garmin";

/** File in its repository (the app's unless said) → copy in the site, with the links to rewrite. */
const copies = [
  { from: "docs/privacy.md", to: "src/content/privacy.md", links: { "privacy.en.md": "/en/privacy" } },
  { from: "docs/privacy.en.md", to: "src/content/privacy.en.md", links: { "privacy.md": "/confidentialite" } },
  {
    from: "docs/faq-garmin.md",
    to: "src/content/faq-garmin.md",
    links: { "privacy.md": "/confidentialite", "faq-garmin.en.md": "/en/support/garmin" },
  },
  {
    from: "docs/faq-garmin.en.md",
    to: "src/content/faq-garmin.en.md",
    links: { "privacy.en.md": "/en/privacy", "faq-garmin.md": "/assistance/garmin" },
  },
  { repository: garmin, from: "devices.json", to: "src/content/garmin-devices.json" },
];

/** A file's text with LF line endings: a Windows checkout turns LF into CRLF. */
const read = (path) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

/** Writes the file when its content changed, and says so. */
function update(to, text, from) {
  if (existsSync(to) && read(to) === text) return;
  writeFileSync(to, text);
  console.log(`${to} ← ${from}`);
}

for (const { repository = app, from, to, links = {} } of copies) {
  let text = read(join(repository, from));
  for (const [link, address] of Object.entries(links)) {
    text = text.replaceAll(`](${link})`, `](${address})`);
  }
  const unmapped = text.match(/\]\((?!https?:|\/|#)[^)]*\.md\)/);
  if (unmapped) throw new Error(`${from} links to another document with no address on the site: ${unmapped[0]}`);
  // Astro keeps raw HTML in markdown, and the build allows every inline script
  // it writes (src/integrations/csp.ts): a tag stops the copy instead. An
  // autolink like <https://…> is not a tag.
  const tag = from.endsWith(".md") && text.match(/<\/?[a-z][a-z0-9-]*(?:\s[^>]*)?\/?>|<!--/i);
  if (tag) throw new Error(`${from} holds raw HTML, which the site does not copy: ${tag[0]}`);
  update(to, text, from);
}

/**
 * A release's notes as highlights: each line is `- **Title.** Text`, the
 * format the app's release workflow writes, or `- **Title** : text` (`- **Title**:
 * text` in English), whose colon then ends the title. Anything else stops the
 * sync rather than show half a note.
 */
function highlights(tag, body) {
  return body
    .split(/\r?\n/)
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const match = line.match(/^- \*\*(.+?)\*\*( ?:)? (.+)$/);
      if (!match || /[*_`[\]<>]/.test(match[1] + match[3])) throw new Error(`${tag}: a note line the site cannot show: ${line}`);
      return { title: match[1] + (match[2] ?? ""), text: match[3] };
    });
}

const response = await fetch("https://api.github.com/repos/getfoulee/foulee/releases?per_page=100", {
  headers: { Accept: "application/vnd.github+json", ...(process.env.GH_TOKEN && { Authorization: `Bearer ${process.env.GH_TOKEN}` }) },
});
if (!response.ok) throw new Error(`GitHub releases: ${response.status} ${response.statusText}`);

// The app's versions only (`v1.55.0`): the Garmin packages have their own
// `garmin-v…` releases, with notes for the store, not for people.
const releases = (await response.json())
  .filter((release) => /^v\d+\.\d+\.\d+$/.test(release.tag_name) && !release.draft && !release.prerelease)
  .map((release) => {
    // The French notes, then the English ones under « ## English »: an older
    // release has the French only.
    const [fr, en = ""] = (release.body ?? "").split(/^## English[ \t]*\r?$/m);
    return {
      version: release.tag_name.slice(1),
      date: release.published_at.slice(0, 10),
      highlights: { fr: highlights(release.tag_name, fr), en: highlights(release.tag_name, en) },
    };
  })
  .filter((release) => release.highlights.fr.length > 0)
  .sort((a, b) => b.date.localeCompare(a.date));

// A token that sees the app's drafts gets a page full of them, and no version.
if (releases.length === 0) throw new Error("GitHub releases: no published version in the answer");

update("src/content/releases.json", `${JSON.stringify(releases, null, 2)}\n`, "getfoulee/foulee releases");
