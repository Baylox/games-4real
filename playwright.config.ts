import { defineConfig, devices } from '@playwright/test';

const URL_LOCALE = 'http://localhost:4200/';
const urlExterne = process.env['E2E_BASE_URL'];
const canal = process.env['E2E_CHANNEL'];
const enCI = process.env['CI'] !== undefined;

// Les chemins relatifs des tests (« ./ ») supposent une URL de base terminée par « / ».
const avecBarreFinale = (url: string): string => (url.endsWith('/') ? url : `${url}/`);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: enCI,
  retries: enCI ? 1 : 0,
  reporter: enCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: avecBarreFinale(urlExterne ?? URL_LOCALE),
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 7'], ...(canal === undefined ? {} : { channel: canal }) },
    },
  ],
  webServer:
    urlExterne === undefined
      ? {
          command: 'npm run start -- --port 4200',
          url: URL_LOCALE,
          reuseExistingServer: !enCI,
          timeout: 180_000,
        }
      : undefined,
});
