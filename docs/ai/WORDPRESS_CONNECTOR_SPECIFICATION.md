# WordPress connector specification

Future dedicated connector. Discover REST routes and authenticated editable fields over verified HTTPS. Prove control with an expiring nonce placed through an authorized administrator action (plugin handshake or verified site marker) and bind the verified origin and WordPress site ID. Use revocable WordPress Application Passwords with a dedicated least-privilege account. These inherit WordPress user permissions; use plugin-enforced per-action scopes for finer access. Store credentials in OS keychain or an approved private secret store and restrict egress to the verified origin. Separate discovery, write, publish and rollback scopes.

| Integration | Proposed compatibility |
| --- | --- |
| WordPress REST | Read supported posts/pages and send only changed fields, with explicit edit-context checks and revision detection. |
| Gutenberg | Parse and reserialize only supported blocks with a block-aware editor. Preserve unrelated blocks and their markup. |
| Classic Editor | Patch uniquely located safe HTML fragments with an expected hash. Refuse ambiguous content. |
| Custom post types and WooCommerce | Discover exposed post types, routes, schemas and capabilities. Use a product adapter for editable content fields. Exclude price, stock and orders from the SEO scope. |
| Yoast SEO and Rank Math | Probe and use verified plugin-specific write integration. Treat read-only REST surfaces as preview only. |
| Other plugins, custom themes and page builders | Adapter contract states readable/writable fields and backup guarantees. Unknown serialization, custom fields and dynamic templates stay read-only until proven. |

Before applying, show a field diff plus rendered staging preview when available. Persist a protected backup of changed fields including managed metadata; WordPress revision support varies by field and plugin. Verify the exact approval and current revision/field hashes. For strict compare-and-swap, require connector-side atomic preconditions. If unavailable, keep the target read-only for supervised batch writes. Use per-page field patches and stage dependent writes where possible. Do not batch unrelated items in a single assumed transaction. Track idempotency and record remote revision IDs. After apply, re-read editable fields and verify frontend metadata, structured data and link effects where accessible. On failure, stop dependent steps and compensate only if the current values still match the applied patch. Otherwise require conflict resolution. Audit actor, patch digest, site, revisions, outcomes and rollback reference. Use an explicit publish approval to change public visibility.

[REST authentication](https://developer.wordpress.org/rest-api/using-the-rest-api/authentication/), [posts](https://developer.wordpress.org/rest-api/reference/posts/), [revisions](https://developer.wordpress.org/rest-api/reference/post-revisions/), [block serialization](https://developer.wordpress.org/block-editor/reference-guides/filters/parser-filters/), [WooCommerce REST API](https://developer.woocommerce.com/docs/apis/rest-api/), [Yoast REST integration](https://developer.yoast.com/customization/apis/rest-api/).
