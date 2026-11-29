# Model evaluation

| Candidate | Role and evaluation | Artifact disk | Initial resident planning range |
| --- | --- | ---: | ---: |
| Qwen3-8B Q4_K_M | First text candidate for reasoning, SEO, PT-PT/EN, extraction, classification, technical documentation and code explanation. Test consistent non-thinking profile where supported; use fixed templates and schemas. | 5.03 GB | 7–11 GiB at 4–8K |
| Qwen3-4B Q4_K_M | Minimum profile baseline for the same tasks; compare fidelity and PT-PT quality | 2.5 GB | 4–7 GiB |
| Qwen3-Embedding-0.6B Q8_0 | Semantic retrieval, duplicate candidates and relevance. Validate PT-PT and English independently, record vector dimensions and version. | 639 MB | 1–2 GiB |
| Qwen3-VL-8B-Instruct Q4_K_M and Q8 projector | Optional image semantics, alt-text evidence and page-image relevance. Bound input pixels and score factual claims against annotated images. | ~5.78 GB | 8–13 GiB |
| Mistral Small 3.2 24B Instruct 2506 | Advanced multilingual/technical and vision comparator. Keep advanced runtime experiments sequential. | ~14–16 GB Q4, unselected | 19–27 GiB |
| Gemma 3 4B IT | Multilingual and vision comparator on paper. Excluded from first shortlist pending custom-terms review and artifact selection. | Deferred | Deferred |

Artifact sizes for the Qwen candidates are from upstream listings. Other sizes and all resident ranges are planning estimates with engine-dependent context/batch settings. Start with Qwen3-8B and embeddings: approximately 5.67 GB downloaded and at least 12 GB for staging, with 20 GiB free recommended. Keep vision unloaded during the first text/embedding milestone. Compare Q5 only if Q4 quality misses targets and memory allows. Separate model comparison from licensing admission. [Model license register](MODEL_LICENSE_REGISTER.md)
