# Security and privacy

| Risk | Control and verification |
| --- | --- |
| Unauthorized local API access | Per-product socket with owner-only directory and OS identity validation, scoped rotating credentials, no public listener, renderer access through constrained main-process IPC. Test peer rejection and token expiry/revocation. |
| Cross-application or customer leakage | Isolate queues, context, files, telemetry, caches and vector indexes by authenticated app and tenant. Prevent shared KV and prompt caches across namespaces. Test access with foreign IDs, replay cursors and revoked credentials. |
| Prompt injection and unsafe output | Treat crawl text, alt text, documents, metadata and model output as data. Use trusted templates, bounded quoted evidence, validated outputs, evidence references and safe display. Disable model-driven tools. Test that untrusted instructions cannot change scope or trigger actions. |
| Malicious documents and images | Restricted parser with allowlisted types, bounded bytes, pixels, depth and duration; disable scripts, external links and active content; isolate process and bound filesystem access. Verify input type and quarantine parser failures. |
| Resource exhaustion | Per-tenant quotas, fair queues, explicit limits for context/output/assets, cancellation deadlines, memory pressure eviction and isolated worker restarts. |
| Sensitive logs | Record action, actor scope, template/model digests, counts, status and timings. Keep credentials, customer content, URLs with secrets and prompts out of logs and crash reports. Apply bounded retention and access controls. |
| Model supply chain | Signed first-party admission manifest, pinned artifacts, signatures and hashes before use, notices and SBOM, restricted native worker, no remote model code, staged rollback. |
| Unexpected egress | Deny inference egress and disable automatic cloud fallback. Installation is separately permissioned. Verify cold offline execution and packet logs in QA. |

Use OS account permissions, app-specific credentials and protected data directories for local storage, document operational responsibility for OS disk encryption, and bind private-server credentials to tenant and deployment. Define data retention by product, support authorized deletion and scope backup access. AI outputs cannot execute shell commands, DB or filesystem operations, or website write requests. A separate product-owned deterministic workflow validates exact changes and requires explicit authorization. Before expanding to shared service, verify cross-app isolation under faults and compare process sandbox enforcement on each OS.
