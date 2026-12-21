export const tasks = [
  "Chat",
  "Classification / extraction",
  "Summarisation",
  "Code generation",
  "RAG / Q&A",
  "Agentic / multi-step",
] as const;
export const requirements = [
  "Cheapest that works",
  "Good enough is fine",
  "Must stay frontier",
] as const;
export const tiers = ["Basic", "Balanced", "Frontier"] as const;
export const pricesAsOf = "2026-12-21";
export const sources = {
  OpenAI: "https://developers.openai.com/api/docs/pricing/",
  Anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  Google: "https://ai.google.dev/gemini-api/docs/pricing",
  Mistral: "https://docs.mistral.ai/models",
  DeepSeek: "https://api-docs.deepseek.com/quick_start/pricing",
  Groq: "https://console.groq.com/docs/models",
};
export type Provider = keyof typeof sources;
export interface Model {
  id: string;
  name: string;
  provider: Provider;
  input: number;
  output: number;
  read: number | null;
  write: number;
  min: number;
  batch: boolean;
  ranks: number[];
  source: string;
}
// Ranks follow the task order above. Zero means no recommendation.
function model(
  provider: Provider,
  id: string,
  name: string,
  input: number,
  output: number,
  read: number | null,
  min: number,
  score: string,
  batch = true,
  slug = "",
): Model {
  const write =
    provider === "OpenAI" || provider === "Anthropic" ? input * 1.25 : input;
  const source = slug
    ? "https://docs.mistral.ai/models/" + slug
    : sources[provider];
  return {
    provider,
    id,
    name,
    input,
    output,
    read,
    min,
    write,
    ranks: [...score].map(Number),
    batch,
    source,
  };
}
export const catalog = [
  model("OpenAI", "astra", "GPT-6.3 Astra", 8, 40, 0.4, 1024, "333333"),
  model("OpenAI", "sol", "GPT-6.2 Sol", 2, 10, 0.1, 1024, "233222"),
  model("OpenAI", "terra", "GPT-6.1 Terra", 1, 5, 0.05, 1024, "222222"),
  model("OpenAI", "luna", "GPT-6 Luna", 0.1, 0.5, 0.01, 1024, "121110"),
  model("Anthropic", "fable", "Claude Fable 5.2", 8, 40, 0.2, 512, "333333"),
  model("Anthropic", "opus", "Claude Opus 5.5", 4, 20, 0.2, 512, "333333"),
  model("Anthropic", "sonnet", "Claude Sonnet 5.5", 2, 10, 0.1, 512, "233232"),
  model(
    "Anthropic",
    "haiku",
    "Claude Haiku 5.5",
    0.1,
    0.5,
    0.01,
    512,
    "122110",
  ),
  model("Google", "carbon", "Gemini Carbon", 4, 20, 0.2, 4096, "333333"),
  model("Google", "neon", "Gemini Neon", 3, 15, 0.15, 4096, "233232"),
  model(
    "Google",
    "hydrogen",
    "Gemini Hydrogen",
    1.5,
    7.5,
    0.075,
    4096,
    "222222",
  ),
  model(
    "Google",
    "lite",
    "Gemini 3.5 Flash-Lite",
    0.3,
    2.5,
    0.03,
    4096,
    "121110",
  ),
  model(
    "Mistral",
    "large",
    "Mistral Large 4",
    0.7,
    2.1,
    0.07,
    4096,
    "233222",
    true,
    "mistral-large-4-0",
  ),
  model(
    "Mistral",
    "small",
    "Mistral Small 4",
    0.15,
    0.6,
    null,
    0,
    "222121",
    true,
    "mistral-small-4-0-26-03",
  ),
  model(
    "Mistral",
    "mini",
    "Ministral 3 (3B)",
    0.1,
    0.1,
    null,
    0,
    "111000",
    true,
    "ministral-3-3b-25-12",
  ),
  model(
    "DeepSeek",
    "pro",
    "DeepSeek V4 Pro",
    1.32,
    3.96,
    0.044,
    4096,
    "233232",
    false,
  ),
  model(
    "DeepSeek",
    "flash",
    "DeepSeek V4.1 Flash",
    0.3,
    1.2,
    0.006,
    4096,
    "222222",
    false,
  ),
  model("Groq", "oss120", "GPT-OSS 120B", 0.33, 0.71, 0.165, 4096, "222222"),
  model(
    "Groq",
    "qwen",
    "Qwen3.8 27B (preview)",
    0.8,
    4,
    null,
    0,
    "222221",
    false,
  ),
  model("Groq", "oss20", "GPT-OSS 20B", 0.17, 0.36, 0.085, 4096, "122111"),
];
export function byId(id: string) {
  const item = catalog.find((m) => m.id === id);
  if (!item) throw new RangeError("Unknown model");
  return item;
}
