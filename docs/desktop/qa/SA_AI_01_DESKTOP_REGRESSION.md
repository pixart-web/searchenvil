# SA-AI-01 desktop baseline regression

Approved baseline: SearchAnvil 0.1.4 for Apple Silicon, source commit `db242fa26cdbc336ce41c127d6a5c9b0e0887bbe`. Existing DMG SHA-256 `2357c8470d6da10d92d88aa2fca37e968592de20dbd048e5cf6c1dafd262df48`. No replacement installer was required because only tests and documentation changed.

## Rule inventory and score

Reviewed the registered rules and their evaluate methods. `broken-internal-link` and `internal-link-to-redirect` emit one finding for each matching link, so either can emit multiple findings on a source page. Other registered rules emit at most one finding per rule and page or a single site-level result. For example, mixed content combines matching resources into one page finding, duplicate metadata groups pages under one matching key per page, and structured data aggregates details before emitting.

A **finding** is a rule-specific observation with its own evidence. The worker groups observations by rule and page before passing issues to scoring and prioritization. An **affected page** counts once per issue. Persistence stores one occurrence per issue/page, matching the database composite uniqueness constraint. Multi-finding evidence is stored as an ordered `{findings: [...]}` array and single evidence retains its original object.

**Severity** is fixed per rule and supplies the base penalty. **Search Health penalty** is severity base × confidence × weight/10 × affected ratio. The ratio uses distinct affected pages divided by crawl page count, or the measured page count for performance, capped at 1. The low-level score calculator receives already grouped issues from the worker and counts normalized occurrences; direct callers must pass the grouped representation. Category scores start at 100, floor at zero and feed the existing applicable-category mean. **Issue priority** derives from the penalty multiplied by the rule's ease factor (1.2, 1.0 or 0.8), which changes ranking without modifying Search Health. Existing scoring version and historic scores were preserved. [Scoring methodology](../../SCORING.md)

## Regression evidence

Lint, type checking and compilation passed. The final source run passed 333 automated tests: 259 repository and gateway tests and 74 API E2E tests. The full desktop QA run passed all ten phases; the last two redirect cases affect source tests only and were verified in the final repository run.

- Parameterized PostgreSQL-backed worker tests cover both multi-finding rules, one and two impacted pages, mixed grouped and single evidence, score breakdown counts, uniqueness and idempotent completed replay.
- Existing worker recovery tests verify transactional persistence and replay after interruption. The desktop recovery harness exercised interruptions during engine and persistence phases and reconciled local state.
- API E2E verifies grouped issue evidence is returned without transformation, and CSV export retains its existing aggregate shape with grouped evidence in the source. The issue detail renderer displays the evidence as JSON and was reviewed in code. The packaged UI smoke opened Audits; it did not assert a rendered grouped issue detail.
- The existing packaged app passed startup and local registration, invalid password and cancellation handling, project persistence after restart, bundled Chromium offline fixture, pre-migration backup, port contention and immediate relaunch. Force-exit tests verified child cleanup, gateway closure and recovery.
- All 11 recovery checkpoints passed: queue, discovery, sitemap, HTTP crawl, page persistence, link resolution, audit engine, audit persistence, performance, completion and crawl completion.

The QA command was `pnpm qa:desktop` with the existing packaged executable, bundled PostgreSQL/Redis binaries and live recovery enabled. The final source validation repeated lint, typecheck and the disposable repository suite after adding redirect cases. Local QA used disposable services and app data. Public-site smoke was not enabled. Resource observations are in the [hardware assessment](../../ai/HARDWARE_REQUIREMENTS.md).
