import { expect, type Page } from '@playwright/test';

/**
 * Les lignes du classement de la soirée, espaces retirées (« 1Alice3points »). Les écrans de fin et
 * l'accueil ne le montrent pas : on va le lire sur sa page, puis on revient où l'on était. Revenir
 * sur un écran de fin le réaffiche, comme un rechargement : ses points ne doivent pas se recompter.
 */
export async function lignesDuClassement(page: Page): Promise<string[]> {
  const titre = page.getByRole('heading', { level: 1 });
  const depart = (await titre.textContent())?.trim() ?? '';

  await page.goto('./#/soiree');
  await attendreLeTitre(page, 'Le classement de la soirée');
  const lignes = await page
    .getByTestId('ligne-classement')
    .evaluateAll((elements) =>
      elements.map((element) => (element.textContent ?? '').replace(/\s+/g, '')),
    );

  await page.goBack();
  await attendreLeTitre(page, depart);
  return lignes;
}

/** Une horloge arrêtée par le scénario arrête aussi l'affichage : on la pousse jusqu'au nouvel écran. */
async function attendreLeTitre(page: Page, attendu: string): Promise<void> {
  const titre = page.getByRole('heading', { level: 1 });
  await expect(async () => {
    if (await horlogeSimulee(page)) {
      await page.clock.runFor(50);
    }
    expect((await titre.textContent({ timeout: 500 }))?.trim()).toBe(attendu);
  }).toPass({ intervals: [50, 100, 250], timeout: 15_000 });
}

const horlogeSimulee = (page: Page): Promise<boolean> =>
  page.evaluate(() => '__pwClock' in globalThis);
