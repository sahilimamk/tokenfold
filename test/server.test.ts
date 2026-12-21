import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import worker, { type Env, reserve } from "../src/server.ts";
import { example } from "../src/schema.ts";
import { decode } from "fast-png";
function context() {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync("drizzle")
    .filter((x) => x.endsWith(".sql"))
    .sort())
    db.exec(readFileSync("drizzle/" + file, "utf8"));
  const env: Env = {
    DB: {
      prepare(sql: string) {
        const s = db.prepare(sql);
        return {
          bind(...args: (string | number)[]) {
            return {
              async first<T>() {
                return (s.get(...args) ?? null) as T | null;
              },
              async run() {
                return s.run(...args);
              },
            };
          },
          async first<T>() {
            return s.get() as T;
          },
          async run() {
            return s.run();
          },
        };
      },
    },
  };
  const call = (path: string, body?: unknown) =>
    worker.fetch(
      new Request(
        "https://audit.test" + path,
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : {},
      ),
      env,
    );
  return { db, env, call };
}
test("persistent share link, contact separation, PNG and email-off fallback", async () => {
  const { call, db } = context();
  const r = await call("/api/reports", { lines: [example], commit: false });
  assert.equal(r.status, 201);
  const { id } = await r.json();
  const lead = await call("/api/leads", {
    id,
    email: "test@example.org",
    company: "SecretSample",
    band: "",
    role: "",
    intent: "alert",
  });
  assert.deepEqual(await lead.json(), { saved: true, sent: false });
  assert.equal(db.prepare("select count(*) n from leads").get()?.n, 1);
  const page = await (await call("/r/" + id)).text();
  assert.ok(page.includes("705.90") && page.includes("summary_large_image"));
  assert.ok(
    !page.includes("SecretSample") && !page.includes("test@example.org"),
  );
  const image = decode(
    new Uint8Array(await (await call("/r/" + id + "/card.png")).arrayBuffer()),
  );
  assert.equal(image.width, 1200);
  assert.equal(image.height, 630);
});
test("database gate admits exactly 100 daily reservations even under contention", async () => {
  const { env } = context();
  const attempts = await Promise.all(
    Array.from({ length: 110 }, () => reserve(env, "ai-day", 86400, 100)),
  );
  assert.equal(attempts.filter(Boolean).length, 100);
});
test("oversized input and missing key take distinct paths, then IP lockout", async () => {
  const { call } = context();
  assert.equal(
    (await call("/api/intake", { text: "x".repeat(1501) })).status,
    400,
  );
  for (let i = 0; i < 7; i++)
    assert.equal(
      (await call("/api/intake", { text: "Classify 50k tickets" })).status,
      503,
    );
  assert.equal(
    (await call("/api/intake", { text: "Classify 50k tickets" })).status,
    429,
  );
});
test("structured intake handles malformed JSON from a provider without retries", async (t) => {
  const { call, env } = context();
  env.GROQ_API_KEY = "test-only";
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [{ message: { content: "not-json" } }] }),
  );
  const r = await call("/api/intake", { text: "Classify 50k tickets" });
  assert.equal(r.status, 502);
  assert.equal(mock.mock.callCount(), 1);
});
test("mocked provider response is reviewed as structured fields", async (t) => {
  const { call, env } = context();
  env.GROQ_API_KEY = "test-only";
  const data = { lines: [{ ...example, inferred: ["prefix", "batch"] }] };
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      choices: [{ message: { content: JSON.stringify(data) } }],
    }),
  );
  assert.deepEqual(
    await (await call("/api/intake", { text: "Support bot 60k chats" })).json(),
    data,
  );
});
test("transactional email uses the saved URL and records acceptance", async (t) => {
  const { call, env, db } = context();
  env.RESEND_API_KEY = "test-only";
  env.REPORT_FROM = "reports@example.org";
  const { id } = await (
    await call("/api/reports", { lines: [example], commit: true })
  ).json();
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ id: "accepted" }),
  );
  const response = await call("/api/leads", {
    id,
    email: "test@example.org",
    company: "",
    band: "",
    role: "",
    intent: "report",
  });
  assert.deepEqual(await response.json(), { saved: true, sent: true });
  assert.match(
    String(mock.mock.calls[0].arguments[1]?.body),
    new RegExp("/r/" + id),
  );
  assert.equal(db.prepare("select sent from leads").get()?.sent, 1);
});
test("the Pages origin can save and reopen a report, but an unrelated origin cannot post", async () => {
  const { env } = context();
  const url = "https://audit.test/api/reports";
  const origin = "https://sahilimamk.github.io";
  const request = (from: string, method: string) =>
    new Request(url, {
      method,
      headers: { origin: from, "Content-Type": "application/json" },
      body:
        method === "POST"
          ? JSON.stringify({ lines: [example], commit: false })
          : undefined,
    });
  const pre = await worker.fetch(request(origin, "OPTIONS"), env);
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("access-control-allow-origin"), origin);
  const made = await worker.fetch(request(origin, "POST"), env);
  assert.equal(made.status, 201);
  const { id } = await made.json();
  const saved = await worker.fetch(
    new Request(url + "/" + id, { headers: { origin } }),
    env,
  );
  assert.deepEqual(await saved.json(), { lines: [example], commit: false });
  assert.equal(saved.headers.get("access-control-allow-origin"), origin);
  assert.equal(
    (await worker.fetch(request("https://other.example", "POST"), env)).status,
    403,
  );
});
