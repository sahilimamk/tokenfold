# Architecture

```mermaid
flowchart LR
  A[Manual editor] --> E[Validated workload]
  B[Text intake] --> C[Worker quota gate]
  C --> D[Groq JSON and Zod]
  D --> R[Editable review]
  R --> E
  D -->|failure| A
  E --> F[Local pricing engine]
  F --> G[Report view]
  G -->|explicit save| H[(D1 reports)]
  H --> I[Public URL and PNG]
  G -->|opt in| J[(D1 leads)]
  J --> K[Resend]
```

## Stack and boundaries

Vanilla TypeScript suits a small form with a deterministic result and no login. It keeps the calculation synchronous and testable in Node. Esbuild bundles the editor for GitHub Pages and a Web Standard fetch handler for Cloudflare. Pages serves its own scripts, font and icons. The Worker handles reports, optional intake, email and the second URL for rich link previews. The only additional browser origin allowed by the API is the configured Pages origin. Local development uses Node SQLite with a small adapter to exercise the same SQL as D1. The trade-off is explicit DOM rendering and a rebuild after each source edit.

The browser keeps up to eight accepted lines in local storage. Optional intake accepts at most 1,500 characters. A strict schema constrains the model, then the Worker and browser both parse the result. Review mode hides estimates until confirmation. A failure returns the user to the manual form. With no key, a small local parser handles counts and common task names. It flags defaults for review, and leaves the current estimate untouched when it cannot find a volume. The estimate never depends on an AI answer.

## Calculation order

1. Price each line at uncached list rates. The user supplies billed output, including reasoning tokens. The baseline assumes no existing discounts.
2. Filter models by task and quality, then quote eligible replacements. Compare a separate trial keeping the current model on hard cases. Balanced requests alone allow easy fractions of 35% for extraction, 25% for summaries, 20% for chat, 15% for retrieval and 10% for code. Structured outputs are easier to check. Agent sequences are indivisible. A real deployment needs a tested classifier.
3. For each candidate use its own rates. Cache only whole repeated tokens above the modeled floor. Assume up to 80% hits, at least one initial write and a write on every miss. On deferrable traffic take whichever is cheaper, cached real-time or half-price batch. The batch bar shows only the improvement over caching.
4. Pick the cheapest plan, including the unchanged baseline. Show a warning when the baseline misses the chosen quality floor and a qualifying model costs more. In that case the headline is a pricing-only opportunity. Apply optional committed capacity last. A higher replacement list price offsets its discounted savings before drawing the chart. Round only for display.

## Public and private data

Sharing issues a random UUID. The public schema accepts only numeric settings, enumerated identifiers and booleans. Links omit the description, contact details and lead intent. Opening a saved workload recalculates against the deployed catalog. It is not a frozen historical invoice. Saving contact details creates a separate lead linked by report ID. Email goes to Resend only if a sender and key are configured. Acceptance and delivery are separate states. Leads and reports persist until removed by the operator. Add a retention policy and deletion workflow before commercial use.

## Quotas and failure

POST bodies are capped at 16 KiB. Atomic SQLite upserts in D1 cap intake and lead writes separately at eight per IP per UTC hour, and reports at sixty. The edge supplies the IP, which is hashed with a rotating UTC day. If absent, visitors share a conservative bucket. The global UTC-day gate reserves five cents before each upstream call, with 100 reservations and no refunds or retries. Even the entire 131,072-token context at the higher $0.36 per million output rate costs under $0.048. The model and endpoint are fixed. This bounds this app at the verified rates. Use a dedicated key, recheck pricing before changing the model and prevent unrelated clients from using that key. The cap, missing credentials, timeout, invalid JSON or a storage outage all leave manual estimates available. Failed email delivery leaves a copyable link.

## At 10,000 reports per day

Keep recalculation local. Persist a catalog revision on each snapshot, cache social images by report and revision, and monitor D1 write contention, denied intake and share latency. Index lead intent and timestamps only when needed. Move transactional mail to an idempotent queue with failure visibility. Add bot challenges on repeated attempts, handle consent withdrawal and remove expired data. If the daily budget stays fixed, only the first 100 intake calls can use the upstream service. Display availability before visitors type.
