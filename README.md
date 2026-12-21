# Tokenfold · Simulated timeline

> [!WARNING]
> **Simulated history. The dates on this branch are fabricated.**
> All six commits were created on December 21, 2026. Each uses 6 pm IST on an illustrative date for both Git timestamps.
> The original commits were made on December 21. This reconstruction provides no evidence of work or submission on earlier days.
> [See the actual commit history on main](https://github.com/sahilimamk/tokenfold/commits/main/).

## Reconstructed milestones

Each row links to a real project snapshot. Only the README and build log have been edited for this illustration. Early snapshots show work in progress. The [public calculator](https://tokenfold-mi7y.onrender.com/) runs from the main branch.

| Illustrative date | What changed | Actual source |
| --- | --- | --- |
| Dec 16 | Set up TypeScript, linting and CI | [`7ec03c7`](https://github.com/sahilimamk/tokenfold/commit/7ec03c7d6c670c85401c789b720c8c6a741ad102) |
| Dec 17 | Calculate model costs, cache hits and batch discounts | [`7b04efa`](https://github.com/sahilimamk/tokenfold/commit/7b04efa3e4dfcef47a27abfc2051df2ad9087dce) |
| Dec 18 | Add the report API, intake limits and preview images | [`0762abf`](https://github.com/sahilimamk/tokenfold/commit/0762abf3f9ad4e2087760d61bfc2d2c55ef7b7f9) |
| Dec 19 | Build the workload editor and savings comparison | [`9fc7ca4`](https://github.com/sahilimamk/tokenfold/commit/9fc7ca48e919e43927bbf1519adfc2055fd92485) |
| Dec 20 | Clarify quality warnings and fix narrow-screen comparisons | [`f938bd0`](https://github.com/sahilimamk/tokenfold/commit/f938bd0e441c35c5e3e2621a935d0bccabed71a7) |
| Dec 21 | Finish local sharing, CSV export and the Render release | [`bd42c3f`](https://github.com/sahilimamk/tokenfold/commit/bd42c3f87d2300de3c61dd585e3fd31f39a943e6) |

---

## Original project README

A support bot has to answer now. A job that tags yesterday’s tickets can wait. Tokenfold helps engineers price those jobs separately, compare cheaper models and see which changes are worth testing.

[Open the calculator](https://tokenfold-mi7y.onrender.com/) · [Example report](https://tokenfold-mi7y.onrender.com/?report=2274b0bf-561d-4dc4-93b3-8f69b7dbd7fd) · [30-second video walkthrough](docs/demo.mp4) · [CI](https://github.com/sahilimamk/tokenfold/actions/workflows/ci.yml)

**Project status.** The December 16 setup is documented in [the build log](BUILD_LOG.md). Code commits were made on December 21. The illustrative milestone dates are fabricated and labeled separately. This project does not meet the five-day commit requirement. Codex helped implement the app and write these notes. There are no recorded customer interviews. The public calculator runs on Render. It handles your inputs in the browser. You can share a link, download a CSV or print a PDF. The optional server version supports lead capture, AI extraction and email. “Describe the job” still recognizes common phrases locally. Try “40k support chats a month, plus a nightly job tagging 200k tickets.”

## Verification

The suite includes 27 automated checks. The [mobile Lighthouse run on Render](docs/lighthouse-mobile.json) on December 21 scored 99 for performance, 100 for accessibility and 100 for best practices. Scores vary with device and network conditions.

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

### Render

The [public site](https://tokenfold-mi7y.onrender.com/) deploys from `main` as a Render Static Site. Set `NODE_VERSION` to `24`, build with `npm ci --include=dev && npm run pages` and publish `dist/pages`. The build uses the service URL for link previews. Shared reports use the same host as the calculator.

### GitHub Pages mirror

The [mirror](https://sahilimamk.github.io/tokenfold/) keeps earlier report links working. Run `npm run pages` to produce `dist/pages/`. For a fork, set the canonical URL in `src/hosting.ts`, choose GitHub Actions under Settings → Pages and push to main. CI runs lint, types, tests and the build before publishing. The published files include the font, icons, calculator and three original examples. No backend or API key is needed.

**Share** puts the workload settings in the part of the URL after `#`. Anyone with the link can read them. The browser recalculates the estimate using the current catalog. Keep a CSV or PDF if you need the numbers as they appeared today. Shared links get a generic social preview.

### Optional full-stack deployment

The same repository also builds a standalone Cloudflare Worker at `dist/server/index.js`. To run that version, bind D1 as `DB` in Wrangler, apply the files in `drizzle/` in order with `wrangler d1 execute <database> --remote --file <sql-file>`, set any optional keys with `wrangler secret put`, then run `wrangler deploy`. That version serves its own UI and same-origin API, stores reports by ID, renders custom link previews and can collect contact details. Both static deployments run independently of this server.

## Decisions

1. Calculate locally so dragging a slider costs nothing and remains responsive.
2. Require review after text extraction. A guessed token count can move a bill by thousands of dollars.
3. Compare switching with keeping difficult traffic on the original model. Only the cheaper plan contributes to the headline.
4. Keep the optional contract separate. A team can see what it saves without agreeing to a purchase.
5. Share just the settings needed to reproduce a quote. Job descriptions and email addresses stay out of the link.

## Further reading

[Architecture](ARCHITECTURE.md) · [Tests](TESTS.md) · [Rates](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) · [Intake schema](PROMPTS.md) · [Retrospective](RETRO.md)

[Go-to-market](GTM.md) · [Unit economics](UNIT_ECONOMICS.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md) · [Landing copy](LANDING_COPY.md) · [Metrics](METRICS.md)
