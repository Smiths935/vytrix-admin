import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Every page is rendered on demand behind a login: no incremental cache (R2) is needed.
export default defineCloudflareConfig();
