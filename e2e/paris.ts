import { expect, type Page } from '@playwright/test';

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

/** Laisse passer le délai anti double toucher, que le scénario ait arrêté l'horloge ou non. */
async function laisserPasserUnInstant(page: Page): Promise<void> {
  if (await page.evaluate(() => '__pwClock' in globalThis)) {
    await page.clock.runFor(UN_INSTANT);
  } else {
    await page.waitForTimeout(UN_INSTANT);
  }
}

/**
 * Clôt les paris depuis l'écran « Passe le téléphone à… ». Touché trop tôt après l'arrivée de
 * l'écran, le bouton passerait pour le second toucher d'un double toucher.
 */
export async function clore(page: Page): Promise<void> {
  await laisserPasserUnInstant(page);
  await page.getByRole('button', { name: 'Clore les paris et jouer', exact: true }).click();
}

/** Décoche « Le pari de la table » sur l'écran de configuration : le téléphone le retient. */
export async function sansPari(page: Page): Promise<void> {
  await page.getByTestId('option-paris').getByRole('checkbox').uncheck();
}

/**
 * Celui qui regarde prend le téléphone et parie, d'un toucher par question. `apres` : après chaque
 * nouvel écran, pour le mesurer ou faire avancer une horloge arrêtée.
 */
export async function parier(
  page: Page,
  prenom: string,
  choix: readonly string[],
  apres: (ecran: string) => Promise<void> = async () => undefined,
): Promise<void> {
  const titre = page.getByRole('heading', { level: 1 });
  await expect(titre).toHaveText(`Passe le téléphone à ${prenom}`);
  await apres('paris-passage');
  // Touché trop tôt après l'arrivée de l'écran, « C’est moi » passerait pour une maladresse.
  await laisserPasserUnInstant(page);
  await page.getByRole('button', { name: 'C’est moi', exact: true }).click();
  await apres('paris-choix');
  await expect(titre).toHaveText(`${prenom}, fais tes paris`);
  for (const libelle of choix) {
    await page.getByRole('radio', { name: libelle, exact: true }).check();
  }
  // Une horloge arrêtée par le scénario arrête aussi l'affichage : on la pousse.
  if (await page.evaluate(() => '__pwClock' in globalThis)) {
    await page.clock.runFor(50);
  }
  await page.getByRole('button', { name: 'C’est parié' }).click();
  await apres('paris-pris');
}
