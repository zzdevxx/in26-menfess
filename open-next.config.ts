import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

export default defineCloudflareConfig({
  // Persist ISR output in KV so repeated public page views are served from
  // cache instead of re-running the Next.js render on every request.
  incrementalCache: kvIncrementalCache,
});
