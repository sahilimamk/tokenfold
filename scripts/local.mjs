import { createServer } from "node:http";
import { mkdirSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import app from "../dist/server/index.js";
if (existsSync(".env")) process.loadEnvFile(".env");
mkdirSync(".local", { recursive: true });
const db = new DatabaseSync(".local/tokenfold.sqlite");
db.exec("CREATE TABLE IF NOT EXISTS migrations (file TEXT PRIMARY KEY)");
for (const file of readdirSync("drizzle")
  .filter((f) => f.endsWith(".sql"))
  .sort()) {
  if (!db.prepare("select 1 from migrations where file=?").get(file)) {
    db.exec("BEGIN");
    db.exec(readFileSync("drizzle/" + file, "utf8"));
    db.prepare("insert into migrations values (?)").run(file);
    db.exec("COMMIT");
  }
}
const DB = {
  prepare(sql) {
    const s = db.prepare(sql);
    return {
      bind(...args) {
        return {
          first: async () => s.get(...args),
          run: async () => s.run(...args),
        };
      },
    };
  },
};
const port = Number(process.env.PORT || 4281);
createServer(async (req, res) => {
  try {
    const headers = new Headers(req.headers);
    headers.set("cf-connecting-ip", req.socket.remoteAddress);
    const request = new Request("http://" + req.headers.host + req.url, {
      method: req.method,
      headers,
      ...(req.method === "POST" ? { body: req, duplex: "half" } : {}),
    });
    const r = await app.fetch(request, { ...process.env, DB });
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end("Local request failed");
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
