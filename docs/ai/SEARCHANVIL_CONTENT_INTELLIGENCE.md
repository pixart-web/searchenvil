# SearchAnvil Content Intelligence

The crawler has the response body during fetch and parsing. Current CrawlPage persistence stores technical facts including metadata, word count, headings, image attributes and structured data. That supports baseline checks but leaves no durable main-text passages, provenance spans or visual context for semantic analysis. See `packages/crawler`, `apps/worker/src/crawl/persist-crawl-result.ts` and `packages/database/prisma/schema.prisma`.

Propose an opt-in, tenant-scoped ContentSnapshot keyed by page/crawl, normalized hash and extraction version. Extract before dropping transient HTML. Use a bounded DOM parser, remove scripts, navigation, forms, sidebars and repeated boilerplate, then retain ordered sections with headings, body spans and offsets, detected locale/confidence, relevant links and image source/alt/caption/section references. Preserve hierarchy and distinguish verified pixels from surrounding text. Fetch approved image bytes only through crawler restrictions and with explicit vision opt-in. Keep sanitization, canonicalization and language detector versions and source digest. Deduplicate identical content within the same tenant, without cross-tenant addressing.

Initial proposed limits are 128 KiB normalized text per page, 5 MiB decoded image input budget per job, 250 MiB project storage, 30 days and at most three snapshots per URL. Truncation and coverage are visible. Evict old unreferenced snapshots, expire pinned analysis according to policy, cascade authorized deletion to snapshots, embeddings and recommendations, and enforce export and retention permissions. Strip private query fragments and bypass authenticated/private content by default. Preserve the existing crawl and Search Health pipeline when capture is disabled.

## Content optimization score v1

Calculate weighted evidence-based rubric values in [0,1]. Retain rule version, rubric inputs, model/template revision where applicable, evidence IDs and coverage. Favor deterministic checks and validated evidence. Use a declared page intent and target locale where available. Record keyphrase candidates and intent evidence without fabricated search volumes, competition or rankings. No criterion for meta keywords.

| Dimension | Weight |
| --- | ---: |
| Main content quality, readability and completeness | 20 |
| Search intent, primary and secondary keyphrases, semantic relevance | 20 |
| Headings, title and meta description | 20 |
| Internal link opportunities | 10 |
| Image alt text and relevance | 10 |
| Duplication and content gaps within observed corpus | 15 |
| Supported structured data opportunities | 5 |

Per criterion use 0 for evidenced deficiency, 0.5 for partial attainment, 1 for evidenced attainment. Show reason and evidence, plus missing or explicitly inapplicable states. Exclude only verified inapplicable criteria from the denominator. Coverage is evidenced applicable weight divided by applicable weight. Publish a score only at ≥70% coverage with evidence for main content and intent. At that threshold use 10 × weighted earned points / applicable weight, round once to one decimal. Missing evidence contributes no earned points and is labelled separately from a confirmed defect. At lower coverage show insufficient evidence and evaluated criteria without a score. For example 60 points earned with 80 evidenced weight out of 100 applicable yields 6.0 and 80% coverage. Reanalysis preserves prior versions. Search Health remains the technical score and receives no input from this rubric.
