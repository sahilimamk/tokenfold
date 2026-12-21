# Automated checks

Use Node 24. Run `npm ci` followed by `npm test`. For the same gates as CI use `npm run check`. Tests use Node’s runner and in-memory SQLite. No live provider calls or credentials are required.

## test/engine.test.ts

Run `node test/engine.test.ts` for this group.

- Computes both directions per million tokens.
- Respects cache floors and first writes.
- Overlapping batch and cache cannot spend the same dollar twice.
- A switch prices caching on the destination only.
- Frontier disables routing and enforces the quality floor.
- Optional commitment applies once to the remaining bill.
- An efficient baseline can return zero savings.
- DeepSeek time windows and no batch.
- A winning route preserves the hard share and forgoes a replacement.
- All 360 model / task / requirement combinations reconcile with no negative levers.
- Intake validates typed lines and inferred flags.
- Intake rejects invented models and invalid ranges.
- Public schema excludes contact details and free text.
- Local fill splits support and overnight work and labels missing token counts.
- Local fill handles daily usage and rejects descriptions without a volume.

## test/server.test.ts

Run `node test/server.test.ts` for this group.

- Persistent share link, contact separation, PNG and email-off fallback.
- Database gate admits exactly 100 daily reservations even under contention.
- Oversized input and missing key take distinct paths, then IP lockout.
- Structured intake handles malformed JSON from a provider without retries.
- Mocked provider response is reviewed as structured fields.
- Transactional email uses the saved URL and records acceptance.
- The optional server accepts same-origin reports and denies cross-origin writes.

## test/share.test.ts

Run `node test/share.test.ts` for this group.

- Eight workloads round-trip using only a URL fragment.
- Shared links reject extra contact fields, free text and invalid workload values.
- A broken, oversized or unknown report link does not open the default example.
- All three original sample report links still open on Pages.
- CSV exports a priced row for each workload, with monthly and annual savings.
