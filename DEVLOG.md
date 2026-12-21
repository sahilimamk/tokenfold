# Tokenfold development log

## December 21, 2026 · Implementation and release

The [build log](BUILD_LOG.md) covers project setup on December 16 and the daily record. This log follows the implementation commits on [main](https://github.com/sahilimamk/tokenfold/commits/main/). Times are in IST.

| Time | Change | Why it mattered |
| --- | --- | --- |
| 20:33 | [Set up TypeScript checks and CI](https://github.com/sahilimamk/tokenfold/commit/7ec03c7d6c670c85401c789b720c8c6a741ad102) | Each push to main runs lint, type checks, tests and a build. |
| 20:37 | [Price model changes, caching, batching and routing](https://github.com/sahilimamk/tokenfold/commit/7b04efa3e4dfcef47a27abfc2051df2ad9087dce) | When a request qualifies for both caching and batching, the calculator uses the cheaper price. It credits batching only for the additional savings. |
| 20:45 | [Add the report API](https://github.com/sahilimamk/tokenfold/commit/0762abf3f9ad4e2087760d61bfc2d2c55ef7b7f9) and [workload editor](https://github.com/sahilimamk/tokenfold/commit/9fc7ca48e919e43927bbf1519adfc2055fd92485) | Each workload has its own quality and delay settings. Public reports exclude contact details and free text. |
| 20:48 | [Fix mobile comparisons](https://github.com/sahilimamk/tokenfold/commit/f938bd0e441c35c5e3e2621a935d0bccabed71a7) | Stacking the provider and model fields gives long model names room to show their version numbers. |
| 21:00 | [Add local workload parsing](https://github.com/sahilimamk/tokenfold/commit/9b9d7fef27f4b9f408478494a273c80696acf63e) | A description with live chats and overnight ticket tagging can become two editable jobs. Users review inferred values before calculation. |
| 21:23–21:48 | [Move sharing into the browser](https://github.com/sahilimamk/tokenfold/commit/90a7e662db92aed6aee9e69573a3727c43cb7b94) and [publish the Render URL](https://github.com/sahilimamk/tokenfold/commit/bd42c3f87d2300de3c61dd585e3fd31f39a943e6) | Links carry workload settings and recalculate using current prices. CSV export preserves the quoted amounts. |

## Verification and remaining work

With Node.js 24, run `npm ci` and `npm run check`. The [test inventory](TESTS.md) covers 27 checks, including overlapping discounts, invalid intake data, report privacy and CSV output.

The [public calculator](https://tokenfold-mi7y.onrender.com/) runs in the browser. The [optional server](ARCHITECTURE.md#optional-server-version) supports model-assisted intake, lead storage and email. Live intake and email delivery still need verification with provider credentials. The [retrospective](RETRO.md) describes the AI assistance used during development.
