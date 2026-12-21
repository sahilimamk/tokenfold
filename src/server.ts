import { home } from "./hosting.ts";
import { z } from "zod";
import { reportSchema, leadSchema, type Report } from "./schema.ts";
import { analyze } from "./engine.ts";
import { extract } from "./intake.ts";
import { png } from "./preview.ts";
declare const CLIENT_JS: string, STYLES: string, FONT: string;
type Param = number | string;
interface Statement {
  bind(...args: Param[]): {
    first<T>(): Promise<T | null>;
    run(): Promise<unknown>;
  };
}
export interface Env {
  DB: { prepare(query: string): Statement };
  GROQ_API_KEY?: string;
  RESEND_API_KEY?: string;
  REPORT_FROM?: string;
}
const json = (obj: unknown, status = 200) =>
  Response.json(obj, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error: string, status = 400) => json({ error }, status);
const now = () => Math.floor(Date.now() / 1000);
export async function reserve(
  env: Env,
  key: string,
  seconds: number,
  max: number,
) {
  const slot = Math.floor(now() / seconds);
  const hit = await env.DB.prepare(
    "INSERT INTO quotas(bucket,hits,expires) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits < ? RETURNING hits",
  )
    .bind(key + "-" + slot, (slot + 1) * seconds, max)
    .first<{ hits: number }>();
  return !!hit;
}
async function lookup(env: Env, id: string) {
  const row = await env.DB.prepare("SELECT payload FROM reports WHERE id=?")
    .bind(id)
    .first<{ payload: string }>();
  return row ? reportSchema.parse(JSON.parse(row.payload)) : null;
}
async function readBody(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw Error();
  const stream = req.body?.getReader();
  if (!stream) throw Error();
  const buf = new Uint8Array(16384);
  let offset = 0;
  while (true) {
    const { value, done } = await stream.read();
    if (done) break;
    if (offset + value.length > buf.length) {
      await stream.cancel();
      throw Error();
    }
    buf.set(value, offset);
    offset += value.length;
  }
  return JSON.parse(new TextDecoder().decode(buf.subarray(0, offset)));
}
async function api(req: Request, env: Env, url: URL) {
  const path = url.pathname;
  if (!["/api/reports", "/api/leads", "/api/intake"].includes(path))
    return fail("Not found", 404);
  if (
    req.headers.has("origin") &&
    req.headers.get("origin") !== url.origin &&
    req.headers.get("origin") !== new URL(home).origin
  )
    return fail("Please use this site directly.", 403);
  const ip = req.headers.get("cf-connecting-ip") ?? "local";
  const key = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(ip + Math.floor(now() / 86400)),
    ),
  );
  if (
    !(await reserve(
      env,
      path + key.slice(0, 12).join("."),
      3600,
      path === "/api/reports" ? 60 : 8,
    ))
  )
    return fail("Hourly limit reached. Please try again later.", 429);
  if (key[0] < 12)
    await env.DB.prepare("DELETE FROM quotas WHERE expires < ?")
      .bind(now())
      .run();
  let body: unknown;
  try {
    body = await readBody(req);
  } catch {
    return fail("Send valid JSON under 16 KB.");
  }
  if (path === "/api/intake") {
    const input = z
      .strictObject({ text: z.string().trim().min(8).max(1500) })
      .safeParse(body);
    if (!input.success)
      return fail("Describe the workload in 8 to 1,500 characters.");
    if (!env.GROQ_API_KEY)
      return fail("AI intake is off. Enter your workload manually below.", 503);
    // The entire 131,072-token context at the higher $0.36/M output rate is
    // <$0.048. Reserve $0.05 before fetch, even on timeout, with no retries.
    if (!(await reserve(env, "ai-day", 86400, 100)))
      return fail("The daily AI budget is spent. Use manual input today.", 429);
    try {
      return json(await extract(input.data.text, env.GROQ_API_KEY));
    } catch {
      return fail(
        "AI could not validate this description. Use manual input below.",
        502,
      );
    }
  }
  if (path === "/api/reports") {
    const input = reportSchema.safeParse(body);
    if (!input.success) return fail("Check your workload fields.");
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO reports(id,payload,created) VALUES(?,?,?)",
    )
      .bind(id, JSON.stringify(input.data), now())
      .run();
    return json({ id }, 201);
  }
  const input = leadSchema.safeParse(body);
  if (!input.success) return fail("Check your email and optional details.");
  const l = input.data;
  if (!(await lookup(env, l.id))) return fail("Report unavailable.", 404);
  const id = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO leads(id,report,email,company,role,band,intent,created) VALUES(?,?,?,?,?,?,?,?)",
  )
    .bind(id, l.id, l.email, l.company, l.role, l.band, l.intent, now())
    .run();
  if (!env.RESEND_API_KEY || !env.REPORT_FROM)
    return json({ saved: true, sent: false });
  try {
    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": id,
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: env.REPORT_FROM,
        to: [l.email],
        subject: "Your Tokenfold cost report",
        text:
          "View your LLM cost breakdown and model comparisons at " +
          url.origin +
          "/r/" +
          l.id +
          "\nAnyone with that link can view the workload estimates.",
      }),
    });
    if (sent.ok)
      await env.DB.prepare("UPDATE leads SET sent=1 WHERE id=?").bind(id).run();
    return json({ saved: true, sent: sent.ok });
  } catch {
    return json({ saved: true, sent: false });
  }
}
const brand =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" rx="7" fill="#165746"/><path fill="#f2f4c1" d="M6 8h24l-4 6H10zm7 9h10l-5 12z"/></svg>';
function page(url: URL, report: Report | null, env: Env) {
  const total = report ? analyze(report).saving : 0;
  const title = report
    ? "$" + total.toFixed(2) + " monthly savings · Tokenfold"
    : "Tokenfold · What could you save on your model bill?";
  const meta =
    "Compare model prices, prompt caching and batch discounts for your LLM workload.";
  const image = url.origin + (report ? url.pathname : "") + "/card.png";
  const data = JSON.stringify({
    report,
    ai: !!env.GROQ_API_KEY,
    mail: !!env.RESEND_API_KEY && !!env.REPORT_FROM,
  }).replaceAll("<", "\\u003c");
  const html =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    title +
    '</title><meta name="description" content="' +
    meta +
    '"><meta property="og:type" content="website"><meta property="og:title" content="' +
    title +
    '"><meta property="og:description" content="' +
    meta +
    '"><meta property="og:image" content="' +
    image +
    '"><meta property="og:url" content="' +
    url.origin +
    url.pathname +
    '"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="' +
    image +
    '"><meta name="twitter:title" content="' +
    title +
    '"><link rel="icon" href="/icon.svg"><link rel="preload" href="/dm.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/app.css"></head><body><div id="app"></div><noscript>Enable JavaScript to calculate costs.</noscript><script id="state" type="application/json">' +
    data +
    '</script><script type="module" src="/app.js"></script></body></html>';
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": report ? "noindex" : "all",
    },
  });
}
const asset = (body: BodyInit, type: string) =>
  new Response(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public,max-age=0,must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    try {
      const url = new URL(req.url),
        p = url.pathname;
      if (p.startsWith("/api/")) {
        const pages = new URL(home).origin;
        const allow = req.headers.get("origin") === pages;
        const headers = {
          "Access-Control-Allow-Origin": pages,
          "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          Vary: "Origin",
        };
        if (req.method === "OPTIONS")
          return new Response(null, {
            status: allow ? 204 : 403,
            headers: allow ? headers : {},
          });
        const id = p.match(/^\/api\/reports\/([a-f0-9-]{36})$/)?.[1];
        let response: Response;
        if (req.method === "GET" && id) {
          const record = await lookup(env, id);
          response = record
            ? json(record)
            : fail("That report was not found.", 404);
        } else if (req.method === "GET" && p === "/api/features") {
          response = json({
            ai: !!env.GROQ_API_KEY,
            mail: !!env.RESEND_API_KEY && !!env.REPORT_FROM,
          });
        } else
          response =
            req.method === "POST"
              ? await api(req, env, url)
              : fail("Not found", 404);
        if (allow)
          for (const [name, value] of Object.entries(headers))
            response.headers.set(name, value);
        return response;
      }
      if (!["GET", "HEAD"].includes(req.method))
        return fail("Method not allowed", 405);
      if (p === "/app.js") return asset(CLIENT_JS, "text/javascript");
      if (p === "/app.css") return asset(STYLES, "text/css");
      if (p === "/dm.woff2")
        return asset(
          Uint8Array.from(atob(FONT), (c) => c.charCodeAt(0)),
          "font/woff2",
        );
      if (p === "/icon.svg") return asset(brand, "image/svg+xml");
      if (p === "/") return page(url, null, env);
      if (p === "/card.png") return asset(new Uint8Array(png(0)), "image/png");
      const match = p.match(/^\/r\/([a-f0-9-]{36})(\/card\.png)?$/);
      if (match) {
        const report = await lookup(env, match[1]);
        if (report)
          return match[2]
            ? asset(new Uint8Array(png(analyze(report).saving)), "image/png")
            : page(url, report, env);
      }
      return new Response(
        "Report not found. Start a new audit at the home page.",
        { status: 404 },
      );
    } catch {
      return fail(
        "Service temporarily unavailable. Your manual calculation still works.",
        503,
      );
    }
  },
};
