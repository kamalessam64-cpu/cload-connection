import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Pages are rendered per request (they read the live database), so no incremental cache is needed.
export default defineCloudflareConfig({});
