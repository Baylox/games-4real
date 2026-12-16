import { defineConfig, devices } from '@playwright/test';

/**
 * Contrôle hors ligne : il tourne sur le build de production, servi en statique sous
 * `/games-4real/` comme sur GitHub Pages. Le serveur de développement n'a pas de service worker.
 */
const PORT = 4300;
const URL_LOCALE = `http://localhost:${PORT}/games-4real/`;
const canal = process.env['E2E_CHANNEL'];
const enCI = process.env['CI'] !== undefined;

export default defineConfig({
  testDir: './hors-ligne',
  forbidOnly: enCI,
  retries: enCI ? 1 : 0,
  reporter: 'list',
  // L'enregistrement du service worker attend que l'application soit stable, 30 secondes au plus.
  timeout: 90_000,
  use: {
    baseURL: URL_LOCALE,
    locale: 'fr-FR',
    serviceWorkers: 'allow',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-mobile',
      use: { ...devices['Pixel 7'], ...(canal === undefined ? {} : { channel: canal }) },
    },
  ],
  webServer: {
    command: 'npx tsx hors-ligne/serveur-statique.ts',
    url: URL_LOCALE,
    env: { PORT_HORS_LIGNE: String(PORT) },
    reuseExistingServer: !enCI,
    timeout: 60_000,
  },
});
