# Implementation roadmap

| Milestone | Scope and exit evidence |
| --- | --- |
| 0. Approval | Confirm sidecar, resource profiles, benchmark and first artifact scope. Pin approved binaries and weights, verify terms and sign install manifests. |
| 1. Benchmark harness | Version fixtures and ability to compare local configurations. Collect offline, structured output, quality, cancellation and mixed-crawl results on target devices before engine/model selection. |
| 2. Local Core vertical slice | Native supervisor, models, authenticated socket, queue, bounded text/structured/embedding capabilities, typed client, audit metrics and independent desktop startup. Gate on tenant isolation, install/uninstall/rollback and offline tests. |
| 3. SearchAnvil snapshots and content intelligence | Opt-in acquisition and retention. Version rubric and traces. Gate on crawl overhead, evidence integrity, deletion, PT-PT and EN reviewer quality. |
| 4. Optimization Studio | Manual edits, assisted proposals, per-field approvals and export. Gate on stale revision and content validation tests. |
| 5. WordPress pilot | Separate connector approval. Start with read-only discovery, then verified test-site field updates, backups and rollback under approval. |
| Later | Evaluate shared runtime and private server only after demand, security verification and supported platform benchmarks. |

Dependencies include macOS signing/notarization and process isolation, exact engine and GGUF packaging, test hardware, model and dependency compliance, fixtures and PT-PT/English reviewers, snapshot retention and authorized WordPress test instances. Open questions are minimum OS/RAM support, redistribution versus customer installation, storage defaults, resource caps, content retention and appetite for vision or private networking. Product owner approval precedes implementation and any weight download.
