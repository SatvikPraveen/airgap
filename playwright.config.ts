import { defineConfig, devices } from '@playwright/test';

/**
 * Firefox 159 (Playwright 1.65) saves a downloaded WebP, AVIF or JPEG XL file and then opens
 * it in a new tab, because it can display those types itself. Playwright then reports a new
 * page and no `download` event. With no types registered as viewable internally the file is
 * only saved, as for PNG and JPEG, and the event fires.
 */
const FIREFOX = { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'browser.download.viewableInternally.enabledTypes': '' } } };

/** Engines: AIRGAP_BROWSERS=chromium,firefox,webkit (default chromium). */
const ENGINES = { chromium: devices['Desktop Chrome'], firefox: FIREFOX, webkit: devices['Desktop Safari'], chrome: { ...devices['Desktop Chrome'], channel: 'chrome' } } as const;
const BROWSERS = (process.env['AIRGAP_BROWSERS'] ?? 'chromium').split(',').map((b) => b.trim()).filter((b): b is keyof typeof ENGINES => b in ENGINES);

/**
 * E2E runs against the PRODUCTION build served by `vite preview`, so the CSP
 * under test is exactly what ships to GitHub Pages.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // Above the helpers' own 60 s waits for a conversion, so those waits decide. The
  // 30 s default cut off a cold libjxl + jxl-oxide load in Firefox on a CI runner.
  timeout: 90_000,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173/airgap/',
    trace: 'retain-on-failure',
  },
  projects: BROWSERS.map((name) => ({ name, use: { ...ENGINES[name] } })),
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173/airgap/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
