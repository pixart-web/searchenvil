# Optimization Studio

| Mode | Workflow |
| --- | --- |
| Manual | Users set primary and secondary keyphrases and edit proposed SEO titles, descriptions, headings, body content, image alt text and internal-link suggestions. Source snapshot and changes stay inspectable. |
| AI-assisted | Generate evidence-linked proposals, rationale, before/after diff and uncertainty locally. Users edit, approve or reject each change, with inline verification against the source snapshot. |
| Supervised automatic | Prepare a batch of field-scoped changes locally. Present exact target, risk, conflicts and publish/draft effect. Require explicit approval of the applicable fields, then apply through the authenticated connector with validation and rollback support. |

State flow: draft → reviewed → approved → applying → applied, rejected, conflicted or failed; applied may transition to rolled back. Each proposal includes website/page ID, current revision, source snapshot hash, field locator, old value hash, proposed value, validation results and model provenance if applicable. Approval binds reviewer identity, exact patch digest, revision and expiry. Edits, stale revisions and validation failures invalidate approval. Review and publish scopes are separate.

Deterministic validators check field allowlists, HTML sanitization, block structure, placement, URLs and race conditions. Search intent, major content edits and sensitive claims require human judgment. Unreachable connectors produce exportable drafts. A batch reports each item separately and pauses on unexpected conflicts. Use idempotent apply keys and capture an audit event for each decision and mutation. No write workflow is included in SA-AI-01.
