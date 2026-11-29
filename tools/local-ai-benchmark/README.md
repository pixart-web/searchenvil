# Local AI Core benchmark prototype

Run the synthetic text and embedding profiles on a macOS Apple Silicon host with Python 3.11+ and a verified llama.cpp build that supports Unix sockets. The initial run pins [llama.cpp b12847](https://github.com/ggml-org/llama.cpp/releases/tag/b12847) and the official Qwen GGUF files in the [model register](../../docs/ai/MODEL_LICENSE_REGISTER.md). The harness checks SHA-256 for each model before use. Provision the files separately.

```sh
python3 tools/local-ai-benchmark/run.py \
  --server /path/to/llama-server \
  --text /path/to/Qwen3-8B-Q4_K_M.gguf \
  --embed /path/to/Qwen3-Embedding-0.6B-Q8_0.gguf \
  --offline --logs /tmp/searchanvil-ai-logs --output /tmp/searchanvil-ai.json
```

Supply one model flag to run a single profile. Use `--smoke` for one launch and two fixtures per profile. Each normal run measures three fresh server processes per model, ten warm text requests, five disconnect tests, 48 bilingual text cases and 12 semantic ranking pairs. OS file caches remain warm across launches. The harness uses one model at a time, one slot, 4K context and local Metal offload. The server is only reachable through a socket in a private temporary directory. The macOS offline profile verifies that an IP connection blocked by the process sandbox would succeed outside it. No system-wide network configuration changes.

RSS and CPU are sampled approximately every 200 ms. GPU activity is a system-wide I/O Registry estimate sampled roughly once a second where available. Brief peaks, individual GPU allocations, unified-memory pressure and mixed crawler/browser contention require additional measurement. JSON results retain synthetic text for manual review and exact extraction outcomes. Independent bilingual judgment is still required for the qualitative acceptance gate. This harness directly exercises the inference adapter boundary; it is not the product API or a supported deployment.
