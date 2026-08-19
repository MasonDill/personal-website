import { defineCloudflareConfig } from '@opennextjs/cloudflare'
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache'

// Prerendered pages are not written into .open-next/assets; they are read back
// through an incremental cache. Without one configured, every statically
// rendered route 404s once deployed. This site has no ISR and never
// revalidates, so serving them straight from Workers static assets is enough.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
})
