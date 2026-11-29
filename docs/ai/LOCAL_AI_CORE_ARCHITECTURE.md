# Local AI Core architecture

Proposed boundary for SearchAnvil, Web Content Flow, CyberAudit and Servon. Each product owns its documents, prompts specific to its domain, workflows and actions. It can start and stop independently and use its existing functions with inference unavailable. Local AI Core has no dependency on any product.

| Component | Ownership |
| --- | --- |
| Model Registry and Model Manager | Signed artifact manifests, provenance, license, quantization and hardware requirements. Explicit install/update/removal, digest verification before activation, disk accounting and rollback to a verified version. |
| Inference Engine Adapters | Engine processes, load/unload, tokenization, streaming and cancellation. Map engine failures to stable API errors. Enforce offline execution. |
| Capability Registry | Versioned task contracts and compatible models, ordered by local policy and resources. Return unavailable when no match fits. |
| Prompt Template Registry and Context Manager | Versioned trusted templates, bounded evidence and token accounting. Bind every request to caller, tenant, locale and evidence IDs. |
| Structured Output Validator | Parse, validate schema, check references to supplied evidence and reject invalid output. |
| Embedding Service and Vision Service | Transform inputs through restricted adapters. Bind embeddings to model revision/dimension and image inputs to verified local evidence. |
| Request Scheduler, Job Queue and Resource Manager | Fair per-app admission, bounded queue and context, durable state with leases, cancellation, memory/disk budgets and model eviction. Start with one active inference job per sidecar. |
| Application Authentication and Permissions | OS-backed client identity plus short-lived scoped credentials. Authorize every job, asset and administrative action. |
| Audit Logging, Health Monitoring and Configuration Management | Payload-free events, readiness/capability status, resource pressure, engine restarts and policy precedence. Fail closed on invalid policy. |

Flow: product submits a capability request → authenticate and admit → freeze template, evidence and model versions → queue and acquire lease → execute through adapter → validate → persist result in the caller namespace. Completed results have immutable provenance. On interrupted execution before output exposure, a lease may be reclaimed within a bounded retry policy. After streamed output, terminate the job as interrupted and let the caller explicitly retry. Idempotency keys are scoped to app and tenant and bound to request digest. Each job has a bounded lifetime. Revocation prevents downstream access before removing stored data.

Model catalog entries pin source revision, every artifact digest, signer, licenses/notices, architecture, quantization, context bounds and estimated resource costs. Installation stages files only after approval, verifies signatures and hashes, and atomically promotes the manifest. An optional verified offline import uses the same checks. Removal waits for active leases or an explicit cancel; rollback requires a verified copy. UI must show final and peak installation disk needs before consent. Queue admission checks current resource headroom; load/unload and eviction follow configured limits. No download during startup or on missing capability.

See [deployment](DEPLOYMENT_ARCHITECTURE.md), [API](LOCAL_AI_API_SPECIFICATION.md) and [security controls](SECURITY_AND_PRIVACY.md).
