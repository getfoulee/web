// Checks a deployment as iOS and a browser see it: the Universal Links file
// served as JSON naming the app, and the security headers on a page. Run by
// CI after each deploy, with the deployment's address:
// `node scripts/check-deploy.mjs https://<id>.getfoulee.pages.dev`.
const base = process.argv[2];
if (!base) throw new Error("usage: node scripts/check-deploy.mjs <deployment URL>");
const failures = [];

/** A fetch that waits out the first seconds of a fresh deployment. */
async function get(path) {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(new URL(path, base), { redirect: "manual" });
    if (response.ok || attempt === 5) return response;
    await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
  }
}

const association = await get("/.well-known/apple-app-site-association");
if (association.status !== 200) failures.push(`apple-app-site-association: ${association.status}, not 200`);
if (association.headers.get("content-type")?.split(";")[0] !== "application/json")
  failures.push(`apple-app-site-association: served as ${association.headers.get("content-type")}, not application/json`);
try {
  const appIDs = (await association.json()).applinks?.details?.flatMap((detail) => detail.appIDs ?? []) ?? [];
  if (!appIDs.includes("9U4EJ5RF35.com.eno33.foulee")) failures.push("apple-app-site-association: Foulée's app ID is missing");
} catch {
  failures.push("apple-app-site-association: not valid JSON");
}

for (const path of ["/", "/en"]) {
  const page = await get(path);
  if (page.status !== 200) failures.push(`${path}: ${page.status}, not 200`);
  for (const header of ["content-security-policy", "strict-transport-security", "x-content-type-options", "referrer-policy", "x-frame-options", "permissions-policy"]) {
    if (!page.headers.get(header)) failures.push(`${path}: no ${header}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`Deployment OK: ${base}`);
