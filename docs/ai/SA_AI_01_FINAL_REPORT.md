# SA-AI-01 final report

**READY FOR LOCAL AI CORE IMPLEMENTATION**

Architecture is ready for a scoped prototype after product owner approval. Performance, quality, hardware support and production distribution remain validation gates.

## Desktop baseline

SearchAnvil 0.1.4 remains the approved internal baseline at `db242fa26cdbc336ce41c127d6a5c9b0e0887bbe`. Tests cover grouped evidence, distinct affected-page counts, stored scoring, replay, API and CSV compatibility. Lint, type checking and compilation passed, along with 333 automated tests (including 74 API E2E). The packaged app passed 11 recovery checkpoints. See [Desktop QA](../desktop/qa/SA_AI_01_DESKTOP_REGRESSION.md).

## Architecture and models

Use a product-managed local sidecar with a protected local socket, a shared versioned capability client, and app/tenant-scoped mutable state. Begin with llama.cpp (MIT), compare Ollama and MLX (MIT), and use Metal on Apple Silicon. The API covers text generation and analysis, extraction, classification, embeddings, vision, streaming, cancellation, and health, catalog and resource reads. Optional shared and private-server modes require separate identity and isolation validation. [Architecture](LOCAL_AI_CORE_ARCHITECTURE.md) · [Deployment](DEPLOYMENT_ARCHITECTURE.md) · [API](LOCAL_AI_API_SPECIFICATION.md) · [Engine comparison](INFERENCE_ENGINE_COMPARISON.md)

Begin with Qwen3-8B Q4_K_M and Qwen3-Embedding-0.6B Q8_0, official Apache-2.0 artifacts with upstream-published SHA-256 values. Combined file size is approximately 5.67 GB. Reserve 12 GB for staging and recommend 20 GiB free on the 32 GiB profile. Estimated resident use is 7–11 GiB for text and 1–2 GiB for embeddings, loaded subject to the scheduler budget. Qwen3-4B Q4_K_M is the 16 GiB profile candidate. Qwen vision is optional. Mistral 24B and Gemma remain deferred pending exact distribution review. [Model evaluation](MODEL_EVALUATION.md) · [Licenses and checksums](MODEL_LICENSE_REGISTER.md)

The development Mac is Apple M4, 10 CPU and 10 GPU cores, 32 GB unified memory and Metal, with macOS 27.2.1 and 99 GiB free at inspection. Desktop QA measured about 989 MiB summed idle RSS on one run. Profiles of 16/32/64 GiB and AI memory budgets are estimates. No model downloads, inference executions or AI benchmark results. [Hardware assessment](HARDWARE_REQUIREMENTS.md) · [Benchmark method](BENCHMARK_SPECIFICATION.md)

## Product and security

Acquire versioned, opt-in content snapshots with tenant retention and provide a separate evidence-based content score. Studio supports manual editing, local suggestions and explicitly approved batch changes. The future WordPress connector starts with read-only discovery, and field-level writes need revision preconditions, backups and verified rollback. Key risks are memory contention, PT-PT quality, native packaging, artifact supply chain, prompt injection, tenant leakage and publishing conflicts. Use signed manifests, sandboxing, scoped authorization, validated results, offline egress controls and human approval before mutations. [Content Intelligence](SEARCHANVIL_CONTENT_INTELLIGENCE.md) · [Studio](OPTIMIZATION_STUDIO_SPECIFICATION.md) · [WordPress](WORDPRESS_CONNECTOR_SPECIFICATION.md) · [Security](SECURITY_AND_PRIVACY.md)

## Approvals and milestones

Approve the app-managed sidecar and text/embeddings prototype scope. Separately approve the initial 5.67 GB weight download and signed manifest, with quantization and benchmark targets. Confirm minimum hardware support, model distribution mode, and retention before product rollout. Vision, shared runtime, private deployment and WordPress writes require separate decisions. Dependencies include controlled fixtures and PT-PT/EN reviewers, native packaging/signing, target test hardware and exact artifact compliance. Deliver the benchmark harness first, then the core vertical slice, snapshots/content score, Studio and finally an authorized WordPress pilot. [Decisions](ARCHITECTURE_DECISIONS.md) · [Roadmap](IMPLEMENTATION_ROADMAP.md)
