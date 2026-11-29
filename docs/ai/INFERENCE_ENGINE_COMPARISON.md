# Inference engine comparison

| Dimension | llama.cpp | Ollama | MLX and MLX-LM |
| --- | --- | --- | --- |
| Apple Silicon and Metal | Native Metal backend; first benchmark candidate | Apple GPU support; convenient comparison baseline | Apple-focused unified-memory framework; compare native quantized models |
| Memory | GGUF quantizations, context/batch and offload controls | Quantized models; daemon, keep-alive and parallel contexts influence RAM | Quantized MLX weights; Python process, KV cache and batching influence RAM |
| Packaging and model support | Bundle pinned native binary; broad GGUF support, test architectures and projectors individually | Separate daemon and model store; convenient catalog/import; audit exact artifacts separately | Bundle pinned Python/runtime and model-family support; embeddings and vision may require separate integrations |
| Structured JSON and streaming | Schemas/grammar and streaming via server | Structured outputs and streaming via local API | Streaming available; portable schema enforcement requires an adapter and benchmark |
| Cancellation and parallelism | Slots and bounded parallel requests; prove release after cancellation, recycle process if needed | Queue and parallel settings; prove cancellation and model eviction | Adapter owns cancellation, batching and worker lifecycle; validate capabilities |
| Offline and security | Stage verified files, isolate native worker, disable tools and network | Preinstall models, disable cloud, isolate local ports and daemon; test runtime egress | Pre-stage weights, forbid remote code and network, sandbox dependencies |
| License and portability | MIT; macOS/Linux/Windows builds, validate each backend | MIT; macOS/Linux/Windows; validate distribution and bundled dependencies | MIT; choose only if target-platform support and packaging meet gates |

Recommend llama.cpp for the first prototype because it offers controllable packaging, GGUF and structured outputs behind a portable adapter. Use Ollama for comparison, with cloud disabled and preinstalled weights. Evaluate MLX if native Mac results warrant an extra adapter. The available Ollama CLI reported 0.40.16; no engines were benchmarked. Throughput, cancellation latency and peak memory are open measurements.

Sources: [llama.cpp](https://github.com/ggml-org/llama.cpp), [builds](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md), [server](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md), [Ollama](https://github.com/ollama/ollama), [Ollama FAQ](https://docs.ollama.com/faq), [structured outputs](https://docs.ollama.com/capabilities/structured-outputs), [MLX](https://github.com/ml-explore/mlx), [MLX-LM](https://github.com/ml-explore/mlx-lm).
