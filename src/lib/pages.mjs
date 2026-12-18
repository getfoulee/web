// Where a page lives in dist/ and where it is served: with build.format
// "file", /assistance/garmin is assistance/garmin.html and / is index.html.

/** The file a built page is written to, from its pathname: `assistance/garmin` or `/` → `assistance/garmin.html`, `index.html`.
 *  @param {string} pathname */
export function htmlFile(pathname) {
  return `${pathname.replace(/^\/|\/$/g, "") || "index"}.html`;
}

/** The address a page is served at, from its file: `assistance/garmin.html` → `/assistance/garmin`, `index.html` → `/`.
 *  @param {string} file */
export function address(file) {
  return `/${file.replace(/^\//, "").replace(/(index)?\.html$/, "")}`;
}
