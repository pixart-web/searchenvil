# Architecture decisions proposed for approval

| ID | Decision | Rationale and revisit trigger |
| --- | --- | --- |
| ADR-01 | App-managed native sidecar and common capability SDK | Isolates faults and preserves independent install and start. Revisit shared local service if overlapping workloads materially increase RAM and isolation gates pass. |
| ADR-02 | Prototype llama.cpp with official Qwen GGUF artifacts | Combines Metal, native packaging and structured output. Revisit if PT-PT quality, memory, cancellation or structured output misses benchmark gates. |
| ADR-03 | Explicit installation, signed digests and offline inference | Restricts egress and supply-chain risk. Review redistribution and offline import UX before shipping. |
| ADR-04 | Per-app/tenant mutable stores; allow verified shared read-only weights later | Prevents content leakage and allows disk savings subject to permissions and refcounts. |
| ADR-05 | Separate technical SEO and content scoring | Keeps historic Search Health semantics and makes content coverage visible. Revisit rubric weights with evaluated fixtures and product research. |
| ADR-06 | Explicitly approved, field-scoped publishing | Limits irreversible writes and concurrency conflicts. Keep unverified adapters read-only. |

Decisions remain proposals until product owner approval. Implementation stays in the existing repository for the first prototype.
