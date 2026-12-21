# Task-specific model tiers

F = frontier candidate, B = balanced, E = economy, — = excluded. Each row links the provider evidence used for all six judgments. These are screening hypotheses. Providers do not certify equivalence between models. A recommendation is a candidate for a replay test.

| Model and evidence | Chat | Extract | Summary | Code | RAG | Agent | Why |
|---|---|---|---|---|---|---|---|
| [GPT-6.3 Astra](https://developers.openai.com/api/docs/models) | F | F | F | F | F | F | Flagship reasoning and coding model. Use as a difficult-case baseline. |
| [GPT-6.2 Sol](https://developers.openai.com/api/docs/models) | B | F | F | B | B | B | Balanced generalist. Allow high marks on bounded extraction and summary tasks. |
| [GPT-6.1 Terra](https://developers.openai.com/api/docs/models) | B | B | B | B | B | B | General purpose middle tier. Require a replay set for reasoning-heavy jobs. |
| [GPT-6 Luna](https://developers.openai.com/api/docs/models) | E | B | E | E | E | — | Economy model for volume. Short labels are more constrained than tool loops. |
| [Claude Fable 5.2](https://platform.claude.com/docs/en/about-claude/pricing) | F | F | F | F | F | F | Provider positions it for hard reasoning and long agent runs. |
| [Claude Opus 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | F | F | F | F | F | F | High-end coding and sustained knowledge work. Use as a reference before routing. |
| [Claude Sonnet 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | B | F | F | B | F | B | Speed and intelligence generalist. Prefer it for document work over long agent sequences. |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | E | B | B | E | E | — | Provider explicitly emphasizes extraction and routing. Keep complex code off this tier. |
| [Gemini Carbon](https://ai.google.dev/gemini-api/docs/models) | F | F | F | F | F | F | Top reasoning and engineering candidate. Keep latency in the evaluation. |
| [Gemini Neon](https://ai.google.dev/gemini-api/docs/models) | B | F | F | B | F | B | Capable generalist for document and retrieval tasks. Multi-step reliability needs a separate trial. |
| [Gemini Hydrogen](https://ai.google.dev/gemini-api/docs/models) | B | B | B | B | B | B | Lower-priced Gemini 4 option. Conservative middle tier pending workload tests. |
| [Gemini 3.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models) | E | B | E | E | E | — | Lightweight, high-volume candidate for simple labeling and short tasks. |
| [Mistral Large 4](https://docs.mistral.ai/models/mistral-large-4-0) | B | F | F | B | B | B | Largest selected Mistral family. Test structured extraction before considering a coding migration. |
| [Mistral Small 4](https://docs.mistral.ai/models/mistral-small-4-0-26-03) | B | B | B | E | B | E | Useful for constrained chat and simple document tasks. Keep agent recommendations conservative. |
| [Ministral 3 (3B)](https://docs.mistral.ai/models/ministral-3-3b-25-12) | E | E | E | — | — | — | Small open model. Restrict it to low-risk language tasks with easy verification. |
| [DeepSeek V4 Pro](https://api-docs.deepseek.com/quick_start/pricing) | B | F | F | B | F | B | Higher-end direct DeepSeek endpoint. Stronger working assumption for document and retrieval tasks. |
| [DeepSeek V4.1 Flash](https://api-docs.deepseek.com/quick_start/pricing) | B | B | B | B | B | B | Lower-cost direct model with agent improvements. Keep a balanced rating until a replay confirms gains. |
| [GPT-OSS 120B](https://console.groq.com/docs/models) | B | B | B | B | B | B | Larger production open-weight model. Check answer quality on the target distribution. |
| [Qwen3.8 27B (preview)](https://console.groq.com/docs/models) | B | B | B | B | B | E | Preview availability increases operational risk. Avoid relying on it for long tool chains. |
| [GPT-OSS 20B](https://console.groq.com/docs/models) | E | B | B | E | E | E | Small, fast hosted model. Reserve higher ratings for easily checked structured output. |

The tier assignments reflect product judgment based on provider descriptions, size, deployment status and task complexity. They are not measured benchmark scores. The hosting catalog confirms availability and operating limits for the Groq entries. See also the [GPT-OSS model family](https://openai.com/index/introducing-gpt-oss/). Treat these placements and the cross-provider frontier boundary as the least certain parts of the model.

Before switching, replay at least 100 representative examples, deliberately including failures. Compare extraction exact match, support escalation accuracy, summary omissions, code test pass rate, grounded citations or completed tool tasks as appropriate. Reject changes that violate the user’s error budget. Measure latency and billed token counts again after a tokenizer change.
