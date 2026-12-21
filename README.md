# Tokenfold

A support bot has to answer now. A job that tags yesterday’s tickets can wait. Tokenfold helps engineers price those jobs separately, compare cheaper models and see which changes are worth testing.

[Open the calculator](https://sahilimamk.github.io/tokenfold/) · [Example report](https://sahilimamk.github.io/tokenfold/?report=2274b0bf-561d-4dc4-93b3-8f69b7dbd7fd) · [30-second video walkthrough](docs/demo.mp4) · [CI](https://github.com/sahilimamk/tokenfold/actions/workflows/ci.yml)

**Project status.** The December 16 setup is documented in [the build log](BUILD_LOG.md). Code commits were made on December 21. The illustrative milestone dates are fabricated and labeled separately. This project does not meet the five-day commit requirement. Codex helped implement the app and write these notes. There are no recorded customer interviews. Live AI extraction and email delivery require credentials and are off in the public demo. “Describe the job” still recognizes common phrases locally. Try “40k support chats a month, plus a nightly job tagging 200k tickets.”

## Verification

All 22 automated checks passed on a clean install. The [mobile Lighthouse run](docs/lighthouse-mobile.json) on December 21 scored 98 for performance, 100 for accessibility and 100 for best practices. Scores vary with device and network conditions.

## Try the numbers

Choose **Support chats**. The example sends 60,000 requests a month, each with 3,000 input and 650 output tokens. At $2 per million input tokens and $10 per million output tokens, that is $360 + $390 = **$750 per month**. The balanced candidate costs $50.40 before batching. If a quarter of those requests can wait, half-price batching saves another $6.30. That leaves **$44.10 per month**. The $705.90 difference is an estimate. Before routing a single chat, replay real conversations and check whether urgent cases still reach a person.

![Workload editor and monthly bill](docs/overview.jpg)

[Mobile view](docs/mobile.jpg) · [Provider price list](docs/prices.jpg) · [Shared result](docs/shared.jpg)

<details><summary>More screenshots</summary>

![Price table with links to provider documentation](docs/prices.jpg)
![Shared report showing the example workload](docs/shared.jpg)

</details>

## Quick start

Use Node.js 24 and npm. No account is needed to run locally.

```sh
npm ci
npm run check
npm run dev
```

Open http://127.0.0.1:4281. Restart after edits. SQLite data stays under the ignored `.local/` folder. For optional integrations copy `.env.example` to `.env` and set `GROQ_API_KEY`, `RESEND_API_KEY` and `REPORT_FROM` with a verified sender. Keep all three on the server. Without keys the calculator, sharing and lead storage work. The app tells users when no email was sent.

## Deploy

1. Run `npm run pages`. It builds the Worker in `dist/server/index.js` and a separate static site under `dist/pages/`. To deploy a fork, first set the public origin and API base in `src/hosting.ts`.
2. Deploy the ESM Worker on Cloudflare with a D1 binding called `DB`. Apply the SQL files in `drizzle/` in order before traffic reaches the Worker. The current deployment uses Sites on Cloudflare, which applies the bundled migration automatically. For a standalone Worker, configure its entry path and D1 binding in Wrangler, apply the SQL migration with `wrangler d1 execute <database> --remote --file <sql-file>`, configure optional secrets with `wrangler secret put`, then run `wrangler deploy`.
3. Select GitHub Actions under repository Settings → Pages. Push to main. CI runs lint, type checks, tests and the build before publishing the static artifact. Only the public Pages origin is allowed cross-origin access. A Pages link loads the saved report in the browser. The alternate [social preview link](https://meterline-llm-cost-audit.distinctscone1024.chatgpt.site/r/2274b0bf-561d-4dc4-93b3-8f69b7dbd7fd) delivers report-specific metadata to crawlers.

## Decisions

1. Calculate locally so dragging a slider costs nothing and remains responsive.
2. Require review after text extraction. A guessed token count can move a bill by thousands of dollars.
3. Compare switching with keeping difficult traffic on the original model. Only the cheaper plan contributes to the headline.
4. Keep the optional contract separate. A team can see what it saves without agreeing to a purchase.
5. Store settings separately from lead details so someone can share their numbers without sharing their email.

## Further reading

[Architecture](ARCHITECTURE.md) · [Tests](TESTS.md) · [Rates](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) · [Intake schema](PROMPTS.md) · [Retrospective](RETRO.md)

[Go-to-market](GTM.md) · [Unit economics](UNIT_ECONOMICS.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md) · [Landing copy](LANDING_COPY.md) · [Metrics](METRICS.md)
