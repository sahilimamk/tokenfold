import { build } from "esbuild";
import { readFileSync } from "node:fs";
const base = {
  bundle: true,
  minify: true,
  target: "es2022",
  format: "esm",
  platform: "browser",
  legalComments: "inline",
};
const client = await build({
  ...base,
  entryPoints: ["src/client.ts"],
  write: false,
  define: { STATIC_BUILD: "false" },
});
const define = {
  CLIENT_JS: JSON.stringify(client.outputFiles[0].text),
  STYLES: JSON.stringify(readFileSync("src/styles.css", "utf8")),
  FONT: JSON.stringify(
    readFileSync(
      "node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
      "base64",
    ),
  ),
};
await build({
  ...base,
  define,
  entryPoints: ["src/server.ts"],
  outfile: "dist/server/index.js",
});
console.log("Built client and Worker");
