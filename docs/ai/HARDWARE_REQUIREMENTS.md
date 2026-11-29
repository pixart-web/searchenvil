# Hardware requirements

## Development Mac

Observed on the QA host: Apple M4, 10 CPU cores (4 performance, 6 efficiency), 10 GPU cores, Metal supported, 32 GB unified memory, macOS 27.2.1 (26B131). The APFS volume reported 460 GiB total and 99 GiB available at inspection time. GPU and CPU share memory. Check memory pressure, compressed memory and swap as well as process memory. The packaged QA run measured approximately 989 MiB summed idle RSS across 17 processes. Shared pages may be counted repeatedly. Concurrent crawl, Chromium and inference memory remains unmeasured.

## Proposed support profiles

| Profile | Unified memory | Free storage before install | Initial workload |
| --- | ---: | ---: | --- |
| Minimum candidate | 16 GiB | 12 GiB | 4B Q4, one job, 4K context. Unload before memory-intensive crawl/browser work when pressure rises. |
| Recommended candidate | 32 GiB | 20 GiB | 8B Q4 and small embeddings, one job, 4–8K context. Provisional 12 GiB AI cap on development Mac. |
| Advanced candidate | 64 GiB | 45 GiB | Evaluate 24B Q4 or vision, staged loads. Concurrency subject to benchmark. |

Profiles are engineering targets. Maintain a separate disk floor for desktop data and OS usage. Live context, KV cache, Metal buffers, service overhead and overlap between loaded models are additional to weight size. Reserve roughly two artifact copies while staging and include file-system overhead. Measure cold load and mixed workload memory on each profile before declaring support. SearchAnvil 0.1.4's macOS packaging floor is 27.2. Validate engine support independently on every future OS target.
