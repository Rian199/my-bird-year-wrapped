import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 2,
  timeout: 35000,
  use: {
    baseURL: process.env.TEST_URL ?? "http://127.0.0.1:4173",
    headless: true,
    launchOptions: {
      executablePath: process.env.BROWSER_EXECUTABLE || undefined,
    },
    viewport: { width: 1440, height: 1024 },
    trace: "retain-on-failure",
  },
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: "node scripts/serve.mjs",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: true,
        env: { HOST: "127.0.0.1", PORT: "4173" },
      },
});
