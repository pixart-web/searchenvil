# Local AI benchmark on Apple M4

## Scope and reproducibility

Internal prototype using llama.cpp b12847 (commit `e18d1b215`) on Apple M4/32 GB, macOS 27.2.1. The official ARM64 release archive SHA-256 was `98d01b2e0b675989ca05da49c861ea42f5f9c1d17c89f76bf62e88a605eb3b98`. The harness restricts requests to an owner-only Unix socket and runs the inference process under a macOS policy denying outbound IP. It checks denial against a local TCP listener before starting the worker. The models run separately with one slot and 4K context. Inputs are synthetic. [Harness](../../tools/local-ai-benchmark/README.md) · [Benchmark plan](BENCHMARK_SPECIFICATION.md)

| Model | Official repository revision | Quantization |
| --- | --- | --- |
| Qwen/Qwen3-8B-GGUF | `7c41481f57cb95916b40956ab2f0b139b296d974` | Q4_K_M |
| Qwen/Qwen3-Embedding-0.6B-GGUF | `370f27d7550e0def9b39c1f16d3fbaa13aa67728` | Q8_0 |

Both repositories publish Apache-2.0 licensing. The harness verifies the exact weights against the upstream SHA-256 before local inference. The completed text download resumed via the official Qwen mirror at revision `c38f9307f3d23c914614557de83d66c0104f942c`. Both sources publish the same SHA-256. The local cache contains 5,666,934,080 bytes of verified model weights. [Qwen on ModelScope](https://www.modelscope.cn/models/Qwen/Qwen3-8B-GGUF). [Model license register](MODEL_LICENSE_REGISTER.md)

## Embeddings

The existing cache contained the approved artifact and its SHA-256 matched. All 36 returned vectors were finite and 1,024-dimensional. The relevant result outranked the distractor in 11/12 pairs, 6/6 in PT-PT and 5/6 in EN-GB. The failure was `embedding-08`, where the accessibility question ranked the parking passage ahead of the step-free entrance. Treat embedding similarity as retrieval evidence with false positives possible, especially on a small synthetic sample.

Fresh-process startup took 0.319–5.159 s across three launches, with OS caches left intact. The highest sampled process RSS was about 1,206 MiB. The engine log confirmed 29/29 model layers offloaded to Apple M4 Metal. This test used a single model with no concurrent crawl. RSS is sampled and omits system-wide memory pressure. System GPU readings include unrelated processes. Median request time was 40 ms for each batch of three short strings. [Raw embedding results](results/apple-m4-qwen-embeddings.json)

## Text generation and extraction

All 48 text cases returned a response with IP egress blocked. JSON schema validity and exact extraction each passed 24/24 (12 PT-PT and 12 EN-GB), including the cases with contradictory instructions in the evidence. This extraction test covers a narrow city/time/reference schema. It does not establish a factuality rate for arbitrary generation.

| Metric | Isolated Qwen3-8B |
| --- | ---: |
| Fresh process to ready, three launches after smoke | 0.652–0.658 s |
| First smoke process to ready | 4.902 s |
| Median time to first token, 10 runs of 1,862 input tokens | 8.58 s |
| Time to first token p95, same sample | 8.78 s |
| Median decode throughput, same sample | 19.54 tokens/s |
| Short fixture time to first token p95 | 0.58 s PT-PT, 0.46 s EN-GB |
| In-flight disconnect to slot release, five trials | 0.118–0.129 s |
| Highest sampled process RSS | 6,379 MiB |

The engine offloaded 37/37 layers to Apple M4 Metal. It reported a 5,139 MiB Metal allocation at shutdown for model, context and compute buffers. That figure overlaps process memory and must not be added to RSS. For the long prompt, decode speed cleared the 10 tokens/s target and first-token latency missed the 3 s target. Fresh process restarts used the OS page cache. Queued cancellation and cancel-versus-completion races require the future job service and remain outside this test. [Raw text results](results/apple-m4-qwen-text.json)

### Exploratory review of free-form outputs

The model produced several grounded outputs, such as the PT-PT walking-map anchor (`pt-PT-seo-06`) and both summaries of the technical documentation (`*-seo-09`). It also used Brazilian Portuguese (`usuários` and `fato`), made unsupported claims about an independent bookshop (`en-GB-seo-02`) and invented 2023 as the year of an event (`en-GB-seo-10`). The answers to the accessibility cases identified the unsupported universal access claim. Independent bilingual scoring and atomic claim-rate measurement remain pending. These findings justify deterministic evidence checks, explicit abstention and approval before SEO recommendations can be applied.

## Crawl and Chromium overlap

A second full text run started a disposable SearchAnvil 0.1.4 pipeline recovery test at model readiness. The local crawl and Chromium performance checkpoint passed and closed all five old listeners. The crawl workload lasted approximately 12 s, overlapping the first long generation. The resulting text run measured 9.17 s p95 time to first token, 19.42 tokens/s median decode, and 6,377 MiB sampled peak RSS. It repeated 24/24 exact structured extractions. Five disconnects released the slot within 0.133 s. The system already had about 6,008 MiB swap in use at the start and reported 5,992 MiB at the end. The short overlap and two system snapshots establish coexistence, with sustained contention and memory pressure still to be measured. [Raw overlap results](results/apple-m4-qwen-text-crawl-overlap.json)

In this repeat, 9/24 free-form responses hit the 128-token output cap (4 PT-PT and 5 EN-GB). All 24 structured outputs ended without hitting the cap. This adds a practical limit for using open-ended output in review workflows.

## Decision

The Mac prototype validated local startup, Metal, offline text and embeddings, structured extraction and in-flight disconnect handling. The evidence supports a scoped milestone for evidence-bound extraction and retrieval with human review. Synchronous long prompts miss the latency target, and unrestricted drafts still need stronger evidence and locale validation. Allocate long requests to background jobs during the vertical slice, measure sustained desktop contention and repeat the bilingual quality gate before release.

Both verified weights and the engine are available locally under the benchmark tool's Git-ignored `dist/` directory. The Git branch contains the runner, synthetic cases and measured reports.
