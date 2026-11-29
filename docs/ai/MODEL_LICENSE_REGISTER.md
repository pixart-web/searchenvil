# Model license register

| Exact upstream candidate / distributor | Published terms | SA-AI-01 disposition |
| --- | --- | --- |
| Qwen/Qwen3-8B-GGUF, Q4_K_M | Apache-2.0 for official GGUF distribution | Candidate. Pin immutable revision and artifact hash before installation. [Upstream](https://huggingface.co/Qwen/Qwen3-8B-GGUF/tree/main) |
| Qwen/Qwen3-4B-GGUF, Q4_K_M | Apache-2.0 for official GGUF distribution | Candidate with the same admission gate. [Upstream](https://huggingface.co/Qwen/Qwen3-4B-GGUF/tree/main) |
| Qwen/Qwen3-Embedding-0.6B-GGUF, Q8_0 | Apache-2.0 for official GGUF distribution | Candidate with the same admission gate. [Upstream](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B-GGUF/tree/main) |
| Qwen/Qwen3-VL-8B-Instruct-GGUF, Q4_K_M and Q8 projector | Apache-2.0 on official GGUF repository | Optional. Verify and pin both artifacts together. [Upstream](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct-GGUF/tree/main) |
| mistralai/Mistral-Small-3.2-24B-Instruct-2506 | Apache-2.0 on official model | Derived Q4 distribution unselected. Reject admission until exact file, provenance, terms and notices are verified. [Upstream](https://huggingface.co/mistralai/Mistral-Small-3.2-24B-Instruct-2506) |
| google/gemma-3-4b-it | Custom Gemma terms with use and redistribution conditions | Excluded from initial profile; derived artifact unselected. Review terms and distribution mode before reconsideration. [Model](https://huggingface.co/google/gemma-3-4b-it), [terms](https://gemma.ai/resources/terms/) |

Register each admitted file with full source revision, URL, SHA-256, size, license text and notices, upstream base, quantizer, maintainer and approval record. Review tokenizers, projectors, templates, engine dependencies and any redistribution terms. Apache-2.0 candidates are commercially compatible in principle subject to compliance, including retaining applicable notices. Reject incompatible or ambiguous artifacts and unverified repacks. No files were downloaded or admitted. See [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0).

## Published artifact digests

These are upstream pointer SHA-256 values, collected without downloading weights. Installation still requires a pinned full repository revision and byte-level verification against the approved signed manifest.

| Official file | SHA-256 |
| --- | --- |
| [Qwen3-8B-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-8B-GGUF/blob/main/Qwen3-8B-Q4_K_M.gguf) | `d98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785` |
| [Qwen3-4B-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-4B-GGUF/blob/main/Qwen3-4B-Q4_K_M.gguf) | `7485fe6f11af29433bc51cab58009521f205840f5b4ae3a32fa7f92e8534fdf5` |
| [Qwen3-Embedding-0.6B-Q8_0.gguf](https://huggingface.co/Qwen/Qwen3-Embedding-0.6B-GGUF/blob/main/Qwen3-Embedding-0.6B-Q8_0.gguf) | `06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439` |
| [Qwen3VL-8B-Instruct-Q4_K_M.gguf](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct-GGUF/blob/main/Qwen3VL-8B-Instruct-Q4_K_M.gguf) | `67d1659bfe71b89d50b45a4ad1a9e5b997e5bb16ce5da66a6a6167abd569e9e2` |
| [mmproj-Qwen3VL-8B-Instruct-Q8_0.gguf](https://huggingface.co/Qwen/Qwen3-VL-8B-Instruct-GGUF/blob/main/mmproj-Qwen3VL-8B-Instruct-Q8_0.gguf) | `c6ba85508d82f42590e6eb77d5340369ab6fecf107a7561d809523d8aa5f3bfd` |
