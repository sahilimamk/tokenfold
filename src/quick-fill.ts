import { catalog } from "./catalog.ts";
import { intakeSchema, type Intake, type Line } from "./schema.ts";

// Local shorthand for common billing exports. Never transmit the description.
export function quickFill(text: string): Intake {
  const chunks = text
    .toLowerCase()
    .split(
      /\n|;|\bplus\b|\band\s+(?=(?:a |an )?(?:nightly|daily|weekly|another|we |\d[\d,.]*[km]?\s+(?:chats|requests|tickets)))/,
    )
    .map((s) => s.trim())
    .filter(Boolean);
  if (!chunks.length || chunks.length > 8)
    throw Error("Use one line per job, up to eight at a time.");
  const lines = chunks.map((raw) => {
    const s = raw.replace(/(\d),(?=\d{3}\b)/g, "$1");
    const quantity = s.match(
      /\b(\d+(?:\.\d+)?)\s*([km]?)\s*(?:support |api |customer |daily |monthly |weekly )?(?:chats?|tickets?|requests?|calls?|documents?|summaries|reviews?|queries|jobs?|messages?)\b/,
    );
    if (!quantity)
      throw Error(
        "Add a volume like “40k chats a month” for each job, or type the numbers below.",
      );
    const n =
      Number(quantity[1]) *
      (quantity[2] === "m" ? 1000000 : quantity[2] === "k" ? 1000 : 1);
    const period = /per day|a day|\/day|\bdaily\b/.test(s)
      ? 30
      : /per week|a week|\/week|\bweekly\b/.test(s)
        ? 52 / 12
        : 1;
    const task: Line["task"] = /classif|extract|tag|label/.test(s)
      ? "Classification / extraction"
      : /summar/.test(s)
        ? "Summarisation"
        : /code|coding/.test(s)
          ? "Code generation"
          : /agent/.test(s)
            ? "Agentic / multi-step"
            : /\brag\b|retrieval|q&a/.test(s)
              ? "RAG / Q&A"
              : "Chat";
    const identified = catalog.find((m) => s.includes(m.name.toLowerCase()));
    const alias = catalog.find(
      (m) => m.id.length >= 4 && s.split(/[^a-z0-9]+/).includes(m.id),
    );
    const input = s.match(/(\d+)\s*(?:input|prompt)\s*tokens?/);
    const output = s.match(/(\d+)\s*(?:output|response)\s*tokens?/);
    const inferred: Intake["lines"][number]["inferred"] = [
      "prefix",
      "quality",
      "batch",
      "task",
      "offPeak",
    ];
    if (!identified) inferred.push("model");
    if (!input) inferred.push("input");
    if (!output) inferred.push("output");
    if (period !== 1) inferred.push("requests");
    return {
      requests: Math.round(n * period),
      model: identified?.id ?? alias?.id ?? "sol",
      input: Number(input?.[1] ?? 1000),
      output: Number(output?.[1] ?? 250),
      prefix: 0,
      batch: /nightly|overnight|batch/.test(s) ? 100 : 0,
      task,
      quality: /frontier/.test(s)
        ? "Must stay frontier"
        : /cheapest/.test(s)
          ? "Cheapest that works"
          : "Good enough is fine",
      offPeak: false,
      inferred,
    };
  });
  const result = intakeSchema.safeParse({ lines });
  if (!result.success)
    throw Error(
      "One of those counts is outside the supported range. Check the manual fields.",
    );
  return result.data;
}
