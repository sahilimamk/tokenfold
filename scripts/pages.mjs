import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { build } from "esbuild";
import worker from "../dist/server/index.js";
import { home } from "../src/hosting.ts";

const folder = "dist/pages";
mkdirSync(folder, { recursive: true });
for (const file of readdirSync(folder))
  if (/^app(?:\.[a-f\d]{12})?\.(js|css)$/.test(file))
    unlinkSync(folder + "/" + file);

// Render the shell and assets in-process at build time. Only static files are published.
const publicUrl = new URL(process.env.RENDER_EXTERNAL_URL || home);
const origin = publicUrl.origin;
const get = (path) => worker.fetch(new Request(new URL(path, origin)), {});
const csp =
  "default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'";
let html = await (await get("/")).text();
html = html
  .replace(
    "<head>",
    `<head><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer">`,
  )
  .replaceAll('href="/', 'href="./')
  .replaceAll('src="/', 'src="./')
  .replaceAll(origin + "/", publicUrl.href);

const client = await build({
  entryPoints: ["src/client.ts"],
  bundle: true,
  minify: true,
  target: "es2022",
  format: "esm",
  platform: "browser",
  write: false,
  legalComments: "inline",
  define: { STATIC_BUILD: "true" },
});
const js = client.outputFiles[0].text;
if (js.includes("fetch(") || js.includes('"/api/'))
  throw Error("The static calculator must run without an API.");

for (const file of ["app.js", "app.css", "dm.woff2", "icon.svg", "card.png"]) {
  const response = await get("/" + file);
  if (!response.ok) throw Error("Missing asset " + file);
  const bytes =
    file === "app.js"
      ? js
      : file === "app.css"
        ? (await response.text()).replaceAll(
            "url(/dm.woff2)",
            "url(./dm.woff2)",
          )
        : new Uint8Array(await response.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const filename =
    file === "app.js" || file === "app.css"
      ? file.replace(".", "." + digest + ".")
      : file;
  html = html.replaceAll("./" + file, "./" + filename);
  writeFileSync(folder + "/" + filename, bytes);
}
writeFileSync(folder + "/index.html", html);
writeFileSync(folder + "/.nojekyll", "");
