import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

async function inscrire(page: Page, prenoms: readonly string[]): Promise<void> {
  for (const prenom of prenoms) {
    await page.getByLabel('Prénom').fill(prenom);
    await page.getByRole('button', { name: 'Ajouter' }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(prenoms.length);
}

/** Nombre de lignes occupées par chaque prénom de la liste, dans l'ordre. */
function lignesDesPrenoms(page: Page): Promise<number[]> {
  return page
    .getByTestId('prenom')
    .evaluateAll((prenoms) => prenoms.map((prenom) => prenom.getClientRects().length));
}

test('sur un téléphone étroit, aucun prénom n’est coupé en plein mot', async ({ page }) => {
  await page.goto('./#/joueurs');
  await inscrire(page, ['Bruno', 'Maximilien', 'Marie-Christine']);

  expect(await lignesDesPrenoms(page)).toEqual([1, 1, 1]);
  await expect(page.getByTestId('bouton-pause')).toHaveCount(3);
});

test('en grand texte, un prénom ne se coupe qu’à son trait d’union', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  await page.getByRole('switch', { name: /^Grand texte/ }).check();

  await page.goto('./#/joueurs');
  await inscrire(page, ['Bruno', 'Maximilien', 'Marie-Christine']);

  const lignes = await lignesDesPrenoms(page);
  expect(lignes.slice(0, 2)).toEqual([1, 1]);
  expect(lignes[2]).toBeLessThanOrEqual(2);
});
