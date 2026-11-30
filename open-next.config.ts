import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

// https://opennext.js.org/cloudflare/caching
export default defineCloudflareConfig({
    // Page and fetch cache (e.g. `next: { revalidate: 3600 }`) persisted in R2
    // (binding NEXT_INC_CACHE_R2_BUCKET), with hot entries kept in Cloudflare's
    // per-region cache so most requests skip the R2 read.
    incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
    // Refreshes stale entries in the background once `revalidate` expires.
    // Calls the worker through the WORKER_SELF_REFERENCE service binding.
    queue: memoryQueue,
    // No tag cache: the site never calls revalidateTag/revalidatePath.
});
