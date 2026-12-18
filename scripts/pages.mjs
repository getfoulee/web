import { readdirSync } from "node:fs";

/** Every page in dist/, as a path inside it with forward slashes: `index.html`, `assistance/garmin.html`. */
export const htmlFiles = readdirSync("dist", { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".html"))
  .map((file) => file.replaceAll("\\", "/"))
  .sort();

export { address } from "../src/lib/pages.mjs";
