import { defineConfig } from "@playwright/test";
const accountURL = process.env.ACCOUNT_TEST_URL;
const engine = process.env.BROWSER_ENGINE;
const browserName =
  engine === "webkit" || engine === "firefox" ? engine : "chromium";
export default defineConfig({
  testDir: accountURL ? "./tests/accounts" : "./tests/browser",
  workers: 2,
  timeout: 35000,
  use: {
    baseURL: accountURL ?? process.env.TEST_URL ?? "http://127.0.0.1:4173",
    headless: true,
    browserName,
    launchOptions: {
      executablePath:
        browserName === "chromium"
          ? process.env.BROWSER_EXECUTABLE || undefined
          : undefined,
    },
    viewport: { width: 1440, height: 1024 },
    trace: "retain-on-failure",
  },
  webServer:
    accountURL || process.env.TEST_URL
      ? undefined
      : {
          command: "node scripts/serve.mjs",
          url: "http://127.0.0.1:4173",
          reuseExistingServer: true,
          env: { HOST: "127.0.0.1", PORT: "4173" },
        },
});
