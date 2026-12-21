import { writeFileSync, readFileSync } from "node:fs";
import { catalog, sources, pricesAsOf } from "../src/catalog.ts";
import { prompt, outputSchema } from "../src/intake.ts";
const format = (n) => "$" + Number(n.toFixed(6));
let price =
  "# Token prices\n\nChecked " +
  pricesAsOf +
  ". All rates are USD per million text tokens at standard paid list prices. Input is capped at 100,000 and output at 8,192 per call. Supply billed reasoning tokens as part of output. No free allowances, tool fees, storage, enterprise terms, FX or tax. A dash means no credit is modeled.\n";
for (const provider of Object.keys(sources)) {
  price += "\n## " + provider + "\n\n";
  for (const m of catalog.filter((m) => m.provider === provider)) {
    price +=
      "- " +
      m.name +
      " — input " +
      format(m.input) +
      " / output " +
      format(m.output) +
      " per 1M tokens — [official price](" +
      m.source +
      ") — checked " +
      pricesAsOf +
      "\n";
    price +=
      "  - Prompt caching — " +
      (m.read === null
        ? "no credit assumed"
        : "write " +
          format(m.write) +
          " / read " +
          format(m.read) +
          " per 1M, " +
          m.min.toLocaleString("en-US") +
          "-token modeling floor") +
      ". " +
      (m.batch
        ? "Batch input " +
          format(m.input / 2) +
          " / output " +
          format(m.output / 2) +
          "."
        : "No batch credit assumed.") +
      " [Source](" +
      m.source +
      ") — checked " +
      pricesAsOf +
      "\n";
  }
}
price += `
## Applying discounts

- [OpenAI](https://developers.openai.com/api/docs/guides/prompt-caching/) uses the standard 30-minute write rate. [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) uses a five-minute write. The default write premium for these entries is 25%. Their respective pricing pages above list separate half-price batch rates.
- [Google](https://ai.google.dev/gemini-api/docs/caching) uses implicit caching only. The base write rate applies at this snapshot. Recheck the announced Gemini 4 change on January 12, 2027 before using this snapshot afterward. The Google pricing page lists batch rates.
- [Mistral batch](https://docs.mistral.ai/inference/batch-processing) gives 50% off. Only Large 4 gets the explicit cached input rate in its model card. [Mistral caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) depends on actual hits.
- [Groq caching](https://console.groq.com/docs/prompt-caching) and [Groq batch](https://console.groq.com/docs/batch) each discount supported GPT-OSS traffic by 50%. Neither is assumed for preview Qwen.
- [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) lists two direct model versions. The off-peak switch halves all three token rates. V4 Pro costs $0.66 input, $1.98 output and $0.022 per hit. Flash costs $0.15, $0.60 and $0.003. Peak is Monday through Friday 01:00–04:00 and 06:00–10:00 UTC outside Chinese public holidays. Split mixed windows across lines. Recommendations from other providers use peak rates conservatively.
- Where no surcharge is modeled, writes are charged at normal input rates. For Groq, Mistral, DeepSeek and Flash-Lite, 4,096 tokens is a conservative modeling threshold. It is not a promise of eligibility. The 80% hit share and all routing shares are assumptions.
- Meterline’s 20% commitment is fictional and optional. The model applies it to remaining spend, giving the contractual scenario a separate line. No contract is purchased by this app.

Every linked rate and discount was checked on 2026-12-21. Regenerate this list after verifying and changing the catalog with \`node scripts/reference.mjs\`.
`;
writeFileSync("PRICING_SOURCES.md", price);
const links = {
  OpenAI: "https://developers.openai.com/api/docs/models",
  Anthropic: sources.Anthropic,
  Google: "https://ai.google.dev/gemini-api/docs/models",
  DeepSeek: sources.DeepSeek,
  Groq: sources.Groq,
};
const reasons = {
  astra:
    "Flagship reasoning and coding model. Use as a difficult-case baseline.",
  sol: "Balanced generalist. Allow high marks on bounded extraction and summary tasks.",
  terra:
    "General purpose middle tier. Require a replay set for reasoning-heavy jobs.",
  luna: "Economy model for volume. Short labels are more constrained than tool loops.",
  fable: "Provider positions it for hard reasoning and long agent runs.",
  opus: "High-end coding and sustained knowledge work. Use as a reference before routing.",
  sonnet:
    "Speed and intelligence generalist. Prefer it for document work over long agent sequences.",
  haiku:
    "Provider explicitly emphasizes extraction and routing. Keep complex code off this tier.",
  carbon:
    "Top reasoning and engineering candidate. Keep latency in the evaluation.",
  neon: "Capable generalist for document and retrieval tasks. Multi-step reliability needs a separate trial.",
  hydrogen:
    "Lower-priced Gemini 4 option. Conservative middle tier pending workload tests.",
  lite: "Lightweight, high-volume candidate for simple labeling and short tasks.",
  large:
    "Largest selected Mistral family. Test structured extraction before considering a coding migration.",
  small:
    "Useful for constrained chat and simple document tasks. Keep agent recommendations conservative.",
  mini: "Small open model. Restrict it to low-risk language tasks with easy verification.",
  pro: "Higher-end direct DeepSeek endpoint. Stronger working assumption for document and retrieval tasks.",
  flash:
    "Lower-cost direct model with agent improvements. Keep a balanced rating until a replay confirms gains.",
  oss120:
    "Larger production open-weight model. Check answer quality on the target distribution.",
  qwen: "Preview availability increases operational risk. Avoid relying on it for long tool chains.",
  oss20:
    "Small, fast hosted model. Reserve higher ratings for easily checked structured output.",
};
let tiers =
  "# Task-specific model tiers\n\nF = frontier candidate, B = balanced, E = economy, — = excluded. Each row links the provider evidence used for all six judgments. These are screening hypotheses. Providers do not certify equivalence between models. A recommendation is a candidate for a replay test.\n\n| Model and evidence | Chat | Extract | Summary | Code | RAG | Agent | Why |\n|---|---|---|---|---|---|---|---|\n";
for (const m of catalog)
  tiers +=
    "| [" +
    m.name +
    "](" +
    (links[m.provider] ?? m.source) +
    ") | " +
    m.ranks.map((v) => ["—", "E", "B", "F"][v]).join(" | ") +
    " | " +
    reasons[m.id] +
    " |\n";
tiers +=
  "\nThe tier assignments reflect product judgment based on provider descriptions, size, deployment status and task complexity. They are not measured benchmark scores. The hosting catalog confirms availability and operating limits for the Groq entries. See also the [GPT-OSS model family](https://openai.com/index/introducing-gpt-oss/). Treat these placements and the cross-provider frontier boundary as the least certain parts of the model.\n\nBefore switching, replay at least 100 representative examples, deliberately including failures. Compare extraction exact match, support escalation accuracy, summary omissions, code test pass rate, grounded citations or completed tool tasks as appropriate. Reject changes that violate the user’s error budget. Measure latency and billed token counts again after a tokenizer change.\n";
writeFileSync("MODEL_TIERS.md", tiers);
writeFileSync(
  "PROMPTS.md",
  "# Workload intake\n\nThe sole generation request uses [Groq structured output](https://console.groq.com/docs/structured-outputs) with openai/gpt-oss-20b, strict JSON schema, low reasoning effort, a 2,048-token completion limit and a ten-second timeout. The user message is the exact trimmed text, passed separately. There are no other prompts. With no key, a local pattern matcher recognizes counts such as “40k chats” and “200k tickets.” It flags uncertain fields for review. It is not an LLM. An upstream error still falls back to manual entry.\n\n## System message\n\n~~~text\n" +
    prompt +
    "\n~~~\n\n## Output schema\n\n~~~json\n" +
    JSON.stringify(outputSchema, null, 2) +
    "\n~~~\n\n## Design and limits\n\nOne record per job prevents a batchable nightly task from inheriting the chat latency constraint. IDs restrict model choice to the reviewed price catalog. Explicit defaults and inferred-field labels make guesses editable. The provider never receives instructions to calculate savings. The validator rejects unknown fields, numeric strings, invented IDs and invalid ranges. For example, the string “50000” fails the integer schema. A malformed JSON fixture also forces the manual fallback. No live prompt comparison has been performed. The markers depend on the model disclosing its inferences correctly.\n",
);
let tests =
  "# Automated checks\n\nUse Node 24. Run \`npm ci\` followed by \`npm test\`. For the same gates as CI use \`npm run check\`. Tests use Node’s runner and in-memory SQLite. No live provider calls or credentials are required.\n";
for (const file of [
  "test/engine.test.ts",
  "test/server.test.ts",
  "test/share.test.ts",
]) {
  const names = Array.from(
    readFileSync(file, "utf8").matchAll(/test\(\s*"([^"]+)"/g),
    (m) => m[1],
  );
  tests +=
    "\n## " +
    file +
    "\n\nRun \`node " +
    file +
    "\` for this group.\n\n" +
    names.map((n) => "- " + n[0].toUpperCase() + n.slice(1) + ".").join("\n") +
    "\n";
}
writeFileSync("TESTS.md", tests);
