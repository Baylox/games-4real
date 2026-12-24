import { expect, test } from '@playwright/test';

test('« Écouter » lit les règles enregistrées, même sans voix sur le téléphone, et s’arrête', async ({
  page,
}) => {
  const erreurs: string[] = [];
  page.on('pageerror', (erreur) => erreurs.push(erreur.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      erreurs.push(message.text());
    }
  });
  await page.addInitScript(() => {
    // Un téléphone sans synthèse vocale : seuls les enregistrements peuvent parler.
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
    const joues: string[] = [];
    Object.assign(window, { joues });
    const jouer = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      joues.push(this.src);
      this.playbackRate = 8;
      return jouer.call(this);
    };
  });
  await page.goto('./#/joueurs');
  for (const prenom of ['Alice', 'Bruno', 'Chloé', 'David', 'Emma']) {
    await page.getByLabel('Prénom', { exact: true }).fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await page.goto('./#/les-complices');
  const ecouter = page.getByTestId('ecouter-regles');
  await expect(page.getByText('Les règles du jeu')).toBeVisible();
  await expect(ecouter).toBeHidden();

  await page.getByText('Les règles du jeu').click();
  await expect(ecouter).toHaveText('Écouter');
  await expect(page.getByText('Voix de synthèse')).toBeVisible();

  await ecouter.click();
  await expect(ecouter).toHaveText('Arrêter');
  // La première phrase va à son terme, et la suivante s'enchaîne.
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { joues: string[] }).joues.length))
    .toBeGreaterThanOrEqual(2);
  await expect(ecouter).toHaveText('Arrêter');

  await ecouter.click();
  await expect(ecouter).toHaveText('Écouter');
  expect(erreurs).toEqual([]);
});
