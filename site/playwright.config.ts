import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 60000,
  use: { baseURL: "http://localhost:3417", channel: "msedge" },
  webServer: {
    command: "node tests/e2e/reset-data.cjs && npm run build && npx next start -p 3417",
    url: "http://localhost:3417/en",
    timeout: 300000,
    reuseExistingServer: false,
    env: { PEAK_RATE_LIMIT_SCALE: "1000", PEAK_DB_URL: "file:./data/e2e/peak.db", UPLOAD_DIR: "./data/e2e/uploads", PEAK_MAIL_OUTBOX: "./data/e2e/outbox" },
  },
});
