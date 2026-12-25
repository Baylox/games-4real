import { expect, type Page } from '@playwright/test';

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const LE_TEMPS_DE_LIRE = 600;

/**
 * « Fin de partie » vient d'être touché : on lit l'écran de déclaration avant de répondre. Un
 * toucher arrivé trop tôt après son apparition serait pris pour un double toucher et ignoré.
 */
export async function laisserLireLaDeclaration(page: Page): Promise<void> {
  // Le délai part de l'arrivée de l'écran : l'attendre avant de laisser passer le temps.
  await expect(page.getByRole('heading', { name: 'Fin de partie', level: 1 })).toBeVisible();
  if (await page.evaluate(() => '__pwClock' in globalThis)) {
    await page.clock.runFor(LE_TEMPS_DE_LIRE);
  } else {
    await page.waitForTimeout(LE_TEMPS_DE_LIRE);
  }
}
