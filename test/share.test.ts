import test from "node:test";
import assert from "node:assert/strict";
import { readReport, reportCsv, reportLink } from "../src/share.ts";
import { catalog, tasks, requirements } from "../src/catalog.ts";
import { home } from "../src/hosting.ts";
import { example } from "../src/schema.ts";
const sample = { lines: [example], commit: false };

test("eight workloads round-trip using only a URL fragment", () => {
  for (const { id } of catalog) {
    const data = {
      lines: Array.from({ length: 8 }, (_, i) => ({
        ...example,
        requests: 1_000_000_000,
        model: id,
        task: tasks[i % tasks.length],
        quality: requirements[i % requirements.length],
        offPeak: i % 2 === 0,
      })),
      commit: true,
    };
    const url = new URL(reportLink(home + "?discard=1#old", data));
    assert.deepEqual(readReport(url), data);
    url.hash = "";
    assert.equal(url.href, home);
    assert.equal(readReport(url), null);
  }
});
test("shared links reject extra contact fields, free text and invalid workload values", () => {
  for (const unsafe of [
    { ...sample, email: "test@example.org" },
    { ...sample, description: "private" },
    { ...sample, lines: [{ ...example, requests: -5 }] },
  ]) {
    assert.throws(() => reportLink(home, unsafe));
    const encoded = Buffer.from(JSON.stringify(unsafe)).toString("base64url");
    assert.throws(() => readReport(new URL(home + "#report=v1." + encoded)));
  }
});
test("a broken, oversized or unknown report link does not open the default example", () => {
  for (const fragment of [
    "#report=",
    "#report=v1.bad",
    "#report=v2.123",
    "#report=v1." + "a".repeat(4100),
    "?report=__proto__",
    "?report=unknown",
  ])
    assert.throws(() => readReport(new URL(home + fragment)));
});
test("all three original sample report links still open on Pages", () => {
  for (const id of [
    "2274b0bf-561d-4dc4-93b3-8f69b7dbd7fd",
    "29c72361-0114-4691-b353-70f77cb25e04",
  ])
    assert.deepEqual(readReport(new URL(home + "?report=" + id)), sample);
  const two = readReport(
    new URL(home + "?report=86777467-747b-4c2e-bd2f-7762d207d1b6"),
  )!;
  assert.equal(two.commit, true);
  assert.deepEqual(
    two.lines.map((l) => [l.model, l.requests, l.batch]),
    [
      ["sonnet", 40000, 0],
      ["sol", 200000, 100],
    ],
  );
});
test("CSV exports a priced row for each workload, with monthly and annual savings", () => {
  const csv = reportCsv({ lines: [example, example], commit: false });
  const rows = csv.trim().split("\r\n");
  assert.equal(rows.length, 3);
  assert.match(rows[1], /,750\.00,44\.10,705\.90,8470\.80$/);
  assert.equal(rows[1], rows[2]);
});
