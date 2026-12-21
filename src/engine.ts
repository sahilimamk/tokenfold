import { catalog, byId, tasks, requirements, type Model } from "./catalog.ts";
import type { Line, Report } from "./schema.ts";
const unit = 1_000_000;
const sum = (a: number, b: number) => a + b;
export function quote(l: Line, m: Model, n = l.requests) {
  const factor = (m.provider === "DeepSeek" && l.offPeak ? 0.5 : 1) / unit;
  const list = (m.input * l.input + m.output * l.output) * factor * n;
  const prefix = Math.floor((l.input * l.prefix) / 100);
  const canCache = prefix >= m.min && m.read !== null;
  // One compulsory write, then at most 80% hits. Charge all other prefixes as writes.
  const hits = Math.min(Math.floor(n * 0.8), Math.max(0, n - 1));
  const reuse = canCache
    ? Math.max(
        0,
        (hits * (m.input - m.read!) - (n - hits) * (m.write - m.input)) *
          prefix *
          factor,
      )
    : 0;
  // Pick the cheaper option on deferrable traffic. Only real-time calls can also
  // claim savings from caching when the remaining requests take the batch price.
  const waiting = m.batch ? Math.floor((n * l.batch) / 100) : 0;
  const batch =
    waiting > 0 ? Math.max(0, ((list * 0.5 - reuse) * waiting) / n) : 0;
  return { list, cache: reuse, batch, cost: list - reuse - batch };
}
export function analyzeLine(l: Line, commit = false) {
  const task = tasks.indexOf(l.task),
    floor = requirements.indexOf(l.quality) + 1;
  const current = byId(l.model),
    baseline = quote(l, current);
  const acceptable = catalog.filter((m) => m.ranks[task] >= floor);
  const options = acceptable
    .map((m) => ({ m, tier: m.ranks[task], ...quote(l, m) }))
    .sort(
      (a, b) =>
        a.cost - b.cost || Number(b.m === current) - Number(a.m === current),
    );
  // Separate experiment: keep the original on hard requests. Never lower a
  // frontier requirement. A successful routing trial is a prerequisite.
  const fraction =
    floor === 2 && current.ranks[task] >= floor
      ? [0.2, 0.35, 0.25, 0.1, 0.15, 0][task]
      : 0;
  const easyN = Math.floor(l.requests * fraction),
    hard = quote(l, current, l.requests - easyN);
  const easy = catalog
    .filter((m) => m.ranks[task] >= 1 && m !== current)
    .map((m) => ({ m, ...quote(l, m, easyN) }))
    .sort((a, b) => a.cost - b.cost)[0];
  const best = options[0];
  const route =
    easyN > 0 &&
    hard.cost + easy.cost < Math.min(best.cost, baseline.cost) - 1e-9;
  const switchModel = !route && best.cost < baseline.cost - 1e-9;
  const target = switchModel ? best.m : current;
  const chosen = switchModel ? best : baseline;
  const scenario = route
    ? {
        list: easy.list + hard.list,
        cache: easy.cache + hard.cache,
        batch: easy.batch + hard.batch,
        cost: easy.cost + hard.cost,
      }
    : chosen;
  const lower = baseline.list - scenario.list;
  const levers = {
    model: route ? 0 : Math.max(0, lower),
    routing: route ? Math.max(0, lower) : 0,
    cache: scenario.cache,
    batch: scenario.batch,
    capacity: commit ? scenario.cost * 0.2 : 0,
  };
  // A model with higher list rates can win on cache savings. Attribute its premium
  // against those savings so the chart always reconciles to the net change.
  if (lower < 0) {
    const offset = Math.min(-lower, levers.cache);
    levers.cache -= offset;
    levers.batch = Math.max(0, levers.batch + lower + offset);
  }
  const cost = scenario.cost - levers.capacity;
  const needsUpgrade = current.ranks[task] < floor && !switchModel;
  const reason = route
    ? "Keep the tricky cases on your current model. Try the cheaper one on requests you can check automatically."
    : switchModel
      ? "This is the lowest monthly bill among the models that meet your quality setting."
      : needsUpgrade
        ? "Your current model falls below the tier you picked. Moving up would cost more."
        : "Keep this model. After discounts, switching wouldn’t lower your bill.";
  return {
    line: l,
    current,
    target,
    options: options.slice(0, 3),
    route: route ? { model: easy.m, fraction } : null,
    baseline,
    cost,
    savings: baseline.list - cost,
    levers,
    reason,
    needsUpgrade,
    alternative: easyN
      ? { fraction, model: easy.m, cost: hard.cost + easy.cost }
      : null,
  };
}
export function analyze(report: Report) {
  const rows = report.lines.map((l) => analyzeLine(l, report.commit));
  const before = rows.map((x) => x.baseline.list).reduce(sum, 0);
  const after = rows.map((x) => x.cost).reduce(sum, 0);
  const levers = { model: 0, routing: 0, cache: 0, batch: 0, capacity: 0 };
  for (const row of rows)
    for (const key of Object.keys(levers) as (keyof typeof levers)[])
      levers[key] += row.levers[key];
  return {
    rows,
    before,
    after,
    saving: before - after,
    annual: 12 * (before - after),
    levers,
  };
}
