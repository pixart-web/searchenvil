# Local AI benchmark on Apple M4

## Scope and reproducibility

Internal prototype using llama.cpp b12847 (commit `e18d1b215`) on Apple M4/32 GB, macOS 27.2.1. The official ARM64 release archive SHA-256 was `98d01b2e0b675989ca05da49c861ea42f5f9c1d17c89f76bf62e88a605eb3b98`. The harness restricts requests to an owner-only Unix socket and runs the inference process under a macOS policy denying outbound IP. It checks denial against a local TCP listener before starting the worker. The models run separately with one slot and 4K context. Inputs are synthetic. [Harness](../../tools/local-ai-benchmark/README.md) · [Benchmark plan](BENCHMARK_SPECIFICATION.md)

| Model | Official repository revision | Quantization |
| --- | --- | --- |
| Qwen/Qwen3-8B-GGUF | `7c41481f57cb95916b40956ab2f0b139b296d974` | Q4_K_M |
| Qwen/Qwen3-Embedding-0.6B-GGUF | `370f27d7550e0def9b39c1f16d3fbaa13aa67728` | Q8_0 |

Both repositories publish Apache-2.0 licensing. The harness verifies the exact weights against the upstream SHA-256 before local inference. [Model license register](MODEL_LICENSE_REGISTER.md)

## Embeddings

The existing cache contained the approved artifact and its SHA-256 matched. All 36 returned vectors were finite and 1,024-dimensional. The relevant result outranked the distractor in 11/12 pairs, 6/6 in PT-PT and 5/6 in EN-GB. The failure was `embedding-08`, where the accessibility question ranked the parking passage ahead of the step-free entrance. Treat embedding similarity as retrieval evidence with false positives possible, especially on a small synthetic sample.

Fresh-process startup took 0.319–5.159 s across three launches, with OS caches left intact. The highest sampled process RSS was about 1,206 MiB. The engine log confirmed 29/29 model layers offloaded to Apple M4 Metal. This test used a single model with no concurrent crawl. RSS is sampled and omits system-wide memory pressure. System GPU readings include unrelated processes. Median request time was 40 ms for each batch of three short strings. [Raw embedding results](results/apple-m4-qwen-embeddings.json)
