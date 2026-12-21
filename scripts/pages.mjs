import { mkdirSync, writeFileSync } from "node:fs";
import worker from "../dist/server/index.js";
import { home, service } from "../src/hosting.ts";
const folder = "dist/pages";
mkdirSync(folder, { recursive: true });
const get = (path) => worker.fetch(new Request(new URL(path, service)), {});
let html = await (await get("/")).text();
html = html
  .replaceAll('href="/', 'href="./')
  .replaceAll('src="/', 'src="./')
  .replaceAll(service + "/", home);
writeFileSync(folder + "/index.html", html);
for (const file of ["app.js", "app.css", "dm.woff2", "icon.svg", "card.png"]) {
  const response = await get("/" + file);
  if (!response.ok) throw Error("Missing asset " + file);
  const bytes =
    file === "app.css"
      ? (await response.text()).replaceAll("url(/dm.woff2)", "url(./dm.woff2)")
      : new Uint8Array(await response.arrayBuffer());
  writeFileSync(folder + "/" + file, bytes);
}
writeFileSync(folder + "/.nojekyll", "");
