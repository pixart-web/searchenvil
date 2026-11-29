# Deployment architecture

| Mode | Strengths | Costs and gates |
| --- | --- | --- |
| Embedded local, app-managed sidecar | Independent lifecycle and least-privilege local data access. Native runtime crash isolation and deterministic desktop packaging. | Multiple active products can contend for unified memory. Coordinate through OS pressure, strict per-instance caps and unloading. |
| Shared local service | One runtime can deduplicate loaded weights and schedule across products. | Additional install and upgrade lifecycle, larger failure domain and stronger identity, tenant isolation, resource fairness and cache controls. |
| Private self-hosted server | Central capacity and controlled operations for an explicit customer deployment. | Requires network reachability and operating controls. Mutual TLS, explicit routing/consent, separate credentials, per-tenant retention, and private networking required. |

Choose app-managed sidecars with a common client SDK and reference adapter in the existing repository. Product supervisor owns startup, supervision, process tree teardown and readiness. Existing crawler and audits run independently when AI is absent or crashes. Keep mutable data per application and tenant. Optionally share read-only content-addressed model files after verifying signed manifests, local permissions, references and deletion semantics. Keep separate caches and queues. Introduce shared runtime only after benchmarks establish a material benefit and isolation tests pass. Private servers receive content only via an explicit customer configuration. Local mode operates offline after artifacts are installed; no commercial provider routing.
