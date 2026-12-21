import { reportSchema, example, type Report } from "./schema.ts";
import { analyze } from "./engine.ts";
import { pricesAsOf } from "./catalog.ts";

// Keep the three published examples from the first release working by ID.
// The two support-chat demos had identical settings.
const support = { lines: [example], commit: false };
const chat = {
  ...example,
  requests: 40000,
  input: 1000,
  output: 250,
  prefix: 0,
  batch: 0,
};
const samples = new Map<string, Report>([
  ["2274b0bf-561d-4dc4-93b3-8f69b7dbd7fd", support],
  ["29c72361-0114-4691-b353-70f77cb25e04", support],
  [
    "86777467-747b-4c2e-bd2f-7762d207d1b6",
    {
      lines: [
        chat,
        {
          ...chat,
          requests: 200000,
          model: "sol",
          task: "Classification / extraction",
          batch: 100,
        },
      ],
      commit: true,
    },
  ],
]);

// The fragment stays in the browser. It is readable by anyone with the URL.
export function reportLink(base: string, data: Report) {
  const report = reportSchema.parse(data);
  const bytes = new TextEncoder().encode(JSON.stringify(report));
  const payload = btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const url = new URL("./", base);
  url.hash = "report=v1." + payload;
  return url.href;
}

export function readReport(url: URL): Report | null {
  if (!url.hash.startsWith("#report=")) {
    const id = url.searchParams.get("report");
    return id === null ? null : reportSchema.parse(samples.get(id));
  }
  const value = url.hash.slice(8);
  if (value.length > 4096 || !/^v1\.[A-Za-z0-9_-]+$/.test(value))
    throw Error("Invalid report link");
  const binary = atob(value.slice(3).replaceAll("-", "+").replaceAll("_", "/"));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return reportSchema.parse(
    JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
  );
}

export function reportCsv(data: Report) {
  const report = reportSchema.parse(data);
  const result = analyze(report);
  const header = [
    "Price date",
    "Task",
    "Current model",
    "Monthly requests",
    "Input per request",
    "Output per request",
    "Quality",
    "Repeated prefix %",
    "Can wait %",
    "Off peak",
    "Capacity commitment",
    "Proposed plan",
    "List USD/month",
    "Estimated USD/month",
    "Savings USD/month",
    "Savings USD/year",
  ];
  const rows = result.rows.map(
    ({ line, current, route, target, baseline, cost, savings }) => [
      pricesAsOf,
      line.task,
      current.name,
      line.requests,
      line.input,
      line.output,
      line.quality,
      line.prefix,
      line.batch,
      line.offPeak,
      report.commit,
      route
        ? Math.round(route.fraction * 100) +
          "% to " +
          route.model.name +
          ", rest to " +
          current.name
        : target.name,
      baseline.list.toFixed(2),
      cost.toFixed(2),
      savings.toFixed(2),
      (savings * 12).toFixed(2),
    ],
  );
  return (
    [header, ...rows]
      .map((row) =>
        row
          .map((value) =>
            typeof value === "string" && !/^-?\d+\.\d{2}$/.test(value)
              ? '"' + value.replaceAll('"', '""') + '"'
              : String(value),
          )
          .join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
