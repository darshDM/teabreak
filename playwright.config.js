// Playwright: smoke test of the whole game + one test per entity in the sandbox.
// Runs against the production build served by `vite preview` (WebGL via SwiftShader when headless).
import { defineConfig, devices } from '@playwright/test';

const gl = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

export default defineConfig({
  testDir: 'tests',
  timeout: 180_000, // software WebGL is slow; game time is clamped so tests just wait longer
  expect: { timeout: 30_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
    launchOptions: { args: gl },
  },
  projects: [
    { name: 'desktop', testIgnore: /phone\.spec\.js/, use: { viewport: { width: 1280, height: 720 } } },
    {
      name: 'phone',
      testMatch: /(smoke|phone)\.spec\.js/,
      use: { ...devices['Pixel 7'], viewport: { width: 915, height: 412 }, launchOptions: { args: gl } },
    },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
