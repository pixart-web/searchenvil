# Local AI API specification

Proposed JSON protocol v1 over a protected Unix socket on macOS/Linux. Optional private HTTPS uses equivalent client identity. Authentication binds app, tenant and scopes using OS identity plus short-lived audience-bound credentials. A request may narrow its tenant selector to one of its authorized tenants. IDs are opaque. GET access to jobs, events and evidence always checks the initiating namespace. Unknown properties in request schemas are rejected and additive optional response fields are allowed within v1.

| Method and path | Input | Success |
| --- | --- | --- |
| POST /v1/jobs | JobRequest and Idempotency-Key | 202 Job; same key and digest returns existing job |
| GET /v1/jobs/{id} | job ID | 200 Job including result or bounded error |
| GET /v1/jobs/{id}/events | job ID, optional Last-Event-ID | SSE replay from bounded cursor; 410 if expired |
| POST /v1/jobs/{id}/cancel | job ID | 202 cancellation requested, or 200 terminal state |
| GET /v1/capabilities | optional capability filter | 200 {items: Capability[]} |
| GET /v1/models | catalog read scope | 200 {items: Model[]} |
| GET /v1/health | health read scope | 200 {status, ready, apiVersion}; 503 if unready |
| GET /v1/resources | resource read scope | 200 {diskFreeBytes, memoryBudgetBytes, memoryInUseBytes, queueDepth, runningJobs}; shared view scoped by authorization |

Request common fields: capability (versioned ID), input (discriminated union below), optional constraints {deadlineMs, maxOutputTokens}, and locale (BCP 47). Evidence references are opaque tenant-owned asset IDs. The catalog provides accepted versions, input bounds, possible output schemas and compatible hardware. Schema and template IDs must be registered for the calling app. The client binds to a capability, and the core selects an approved local model.

| Capability | Input fields | Result data |
| --- | --- | --- |
| text.generate.v1 | prompt: string, evidenceIds?: string[] | {text: string} |
| text.analyze.v1 | question: string, evidenceIds: string[] | {summary: string, findings: [{statement, evidenceIds: string[]}]} |
| structured.extract.v1 | evidenceIds: string[], schemaId: string | JSON object conforming to registered schema |
| text.classify.v1 | text: string, labelSetId: string | {items: [{labelId, evidenceIds: string[]}]} |
| text.embed.v1 | texts: string[] | {vectors: number[][], dimensions: integer, spaceId: string} |
| image.analyze.v1 | assetIds: string[], question: string | {description: string, findings: [{statement, evidenceIds: string[]}]} |

Job: {id, status, capability, createdAt, updatedAt, result?, error?}. Status enum is queued, running, cancelling, cancelled, succeeded, failed or interrupted. Result: {data, provenance: {modelId, modelRevision, engineVersion, templateVersion, schemaVersion?, evidenceDigest}}. Capability: {id, available, inputSchemaId, outputSchemaId, limits, reason?}. Model: {id, revision, quantization, licenseId, installed, artifactBytes, installPeakBytes, estimatedMemoryBytes, capabilities}. All timestamps UTC RFC 3339; counts and byte sizes nonnegative integers. Embeddings enforce finite numbers and exact dimensions. Example request:

```json
{"capability":"structured.extract.v1","locale":"pt-PT","input":{"evidenceIds":["ev_store"],"schemaId":"store_hours.v1"},"constraints":{"maxOutputTokens":256,"deadlineMs":30000}}
```

Events state, text.delta and terminal carry monotonically increasing event ID, job ID and a typed payload. Stream text as provisional and release structured results only after validation. Disconnecting a reader does not cancel a job. Cancel is idempotent and races resolve via atomic terminal-state transitions. Start with 256 KiB inline JSON, 16 evidence refs, 8 images and 1K output tokens by default; compute actual token and decoded-image limits before admission. Larger uploads use a separately authorized asset flow defined during implementation.

Errors use application/problem+json with type, status, title, code, requestId and retryable. Examples are 401 invalid credentials, 404 inaccessible job, 409 idempotency conflict, 413 payload limit, 422 schema or unsupported capability, 429 queue limits with Retry-After, and 503 missing local model or resource pressure. Never echo customer inputs in errors. [Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html)
