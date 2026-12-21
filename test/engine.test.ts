import test from "node:test";
import assert from "node:assert/strict";
import { byId, catalog, requirements, tasks } from "../src/catalog.ts";
import { example, reportSchema, intakeSchema } from "../src/schema.ts";
import { quote, analyzeLine, analyze } from "../src/engine.ts";
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-6, a + " != " + b);
const m = byId("sonnet");
test("computes both directions per million tokens", () =>
  near(quote(example, m).list, 750));
test("respects cache floors and first writes", () => {
  near(quote({ ...example, prefix: 10 }, m).cache, 0);
  near(quote({ ...example, requests: 1 }, m).cache, 0);
  near(
    quote(example, m).cache,
    (60000 * 1800 * (2 - 0.8 * 0.1 - 0.2 * 2.5)) / 1e6,
  );
});
test("overlapping batch and cache cannot spend the same dollar twice", () => {
  const all = quote({ ...example, batch: 100 }, m);
  near(all.cost, 375);
  near(all.cache + all.batch, 375);
  const inputHeavy = quote(
    { ...example, input: 10000, prefix: 100, output: 1, batch: 100 },
    m,
  );
  near(inputHeavy.batch, 0);
});
test("a switch prices caching on the destination only", () => {
  const row = analyzeLine(example);
  assert.equal(row.target.id, "small");
  near(row.levers.cache, 0);
  near(row.cost, ((60000 * (3000 * 0.15 + 650 * 0.6)) / 1e6) * 0.875);
});
test("frontier disables routing and enforces the quality floor", () => {
  const row = analyzeLine({
    ...example,
    model: "astra",
    quality: "Must stay frontier",
  });
  assert.equal(row.route, null);
  assert.ok(row.options.every((x) => x.tier === 3));
});
test("optional commitment applies once to the remaining bill", () => {
  const a = analyze({ lines: [example, example], commit: true });
  near(a.after, analyzeLine(example).cost * 1.6);
  near(a.annual, a.saving * 12);
});
test("an efficient baseline can return zero savings", () => {
  near(
    analyzeLine({
      ...example,
      model: "mini",
      prefix: 0,
      batch: 0,
      quality: "Cheapest that works",
    }).savings,
    0,
  );
});
test("DeepSeek time windows and no batch", () => {
  const x = quote({ ...example, offPeak: true, batch: 100 }, byId("pro"));
  near(x.list, quote(example, byId("pro")).list / 2);
  near(x.batch, 0);
});
test("a winning route preserves the hard share and forgoes a replacement", () => {
  const row = analyzeLine({ ...example, model: "small", batch: 0 });
  assert.equal(row.route?.fraction, 0.2);
  near(row.levers.model, 0);
  near(
    row.cost,
    0.8 * row.baseline.list + 0.2 * quote(example, byId("mini")).list,
  );
});
test("all 360 model / task / requirement combinations reconcile with no negative levers", () => {
  for (const model of catalog)
    for (const task of tasks)
      for (const quality of requirements) {
        const x = analyzeLine(
          {
            ...example,
            model: model.id,
            task,
            quality,
            input: 12000,
            prefix: 90,
          },
          true,
        );
        assert.ok(x.cost >= 0 && x.cost <= x.baseline.list + 1e-7);
        assert.equal(x.options.length, 3);
        assert.ok(Object.values(x.levers).every((v) => v >= -1e-7));
        near(
          Object.values(x.levers).reduce((a, b) => a + b, 0),
          x.savings,
        );
      }
});
test("intake validates typed lines and inferred flags", () => {
  assert.ok(
    intakeSchema.safeParse({
      lines: [{ ...example, inferred: ["model", "prefix"] }],
    }).success,
  );
});
test("intake rejects invented models and invalid ranges", () => {
  for (const patch of [
    { model: "unavailable" },
    { prefix: 101 },
    { requests: "50000" },
    { output: 0 },
    { inferred: ["company"] },
  ])
    assert.equal(
      intakeSchema.safeParse({
        lines: [{ ...example, inferred: [], ...patch }],
      }).success,
      false,
    );
});
test("public schema excludes contact details and free text", () => {
  for (const patch of [
    { email: "e@example.com" },
    { company: "Acme" },
    { description: "private" },
  ])
    assert.equal(
      reportSchema.safeParse({
        lines: [{ ...example, ...patch }],
        commit: false,
      }).success,
      false,
    );
});

import { quickFill } from "../src/quick-fill.ts";
test("local fill splits support and overnight work and labels missing token counts", () => {
  const { lines } = quickFill(
    "We run 40k support chats a month with Claude Sonnet, plus a nightly job tagging 200k tickets.",
  );
  assert.equal(lines.length, 2);
  assert.equal(lines[0].requests, 40000);
  assert.equal(lines[0].model, "sonnet");
  assert.ok(lines[0].inferred.includes("input"));
  assert.equal(lines[1].batch, 100);
  assert.equal(lines[1].task, "Classification / extraction");
});
test("local fill handles daily usage and rejects descriptions without a volume", () => {
  const { lines } = quickFill(
    "2,500 calls per day, 800 input tokens, 90 output tokens",
  );
  assert.equal(lines[0].requests, 75000);
  assert.equal(lines[0].input, 800);
  assert.equal(lines[0].output, 90);
  assert.throws(() => quickFill("we run a chatbot"));
});
