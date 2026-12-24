import { expect, test, type Page } from '@playwright/test';
import { AFFICHAGES, choisirLAffichage } from './confort';

test('l’ancienne adresse de De 1 à 10, jeu retiré, ramène à l’accueil, qui ne le propose plus', async ({
  page,
}) => {
  await page.goto('./#/de-1-a-10');

  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
  await expect(page.getByText('De 1 à 10')).toHaveCount(0);
});

test('l’accueil n’annonce plus de jeu à venir : ni « Bientôt », ni Longueur d’onde', async ({
  page,
}) => {
  await page.goto('./');

  await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bientôt' })).toHaveCount(0);
  await expect(page.getByText('Longueur d’onde')).toHaveCount(0);
});

test('l’accueil range les jeux par envie et par matériel', async ({ page }) => {
  await page.goto('./');

  const section = page.getByRole('region', { name: 'Les jeux' });
  const groupes = section.getByTestId('groupe-de-jeux');
  const attendus: readonly (readonly [string, readonly string[]])[] = [
    ['Qui ment\u00a0?', ['L’intrus', 'Les faussaires', 'Les complices', 'Ne quittez pas']],
    ['Avec un jeu de cartes', ['Les filous']],
    ['Vite joués', ['La bombe', 'Le grain de sable']],
    ['Avec un échiquier', ['La taupe', 'Échec et paire', 'Échecs au dé', 'La pendule d’échecs']],
  ];
  await expect(groupes).toHaveCount(attendus.length);
  for (const [rang, [nom, titres]] of attendus.entries()) {
    await expect(groupes.nth(rang)).toHaveAccessibleName(nom);
    const liens = groupes.nth(rang).getByRole('link');
    await expect(liens).toHaveCount(titres.length);
    for (const [position, titre] of titres.entries()) {
      await expect(liens.nth(position)).toContainText(titre);
    }
  }
});

for (const affichage of AFFICHAGES) {
  test(`à 360 px, rien ne dépasse de l’accueil, affichage ${affichage}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('./');
    await choisirLAffichage(page, affichage);
    await expect(page.getByTestId('groupe-de-jeux').first()).toBeVisible();
    const depassements = await page
      .getByTestId('groupe-de-jeux')
      .locator('a, a *')
      .evaluateAll(
        (elements) =>
          elements.filter((element) => {
            const { left, right } = element.getBoundingClientRect();
            return left < 0 || right > window.innerWidth;
          }).length,
      );
    expect(depassements).toBe(0);
  });
}

async function inscrire(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.goto('./');
  await page.evaluate((prenoms) => {
    localStorage.setItem('games-4real:v1:joueurs', JSON.stringify(prenoms));
  }, prenoms);
  await page.reload();
}

const CINQ = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

test('« On joue à quoi ? » propose un jeu à la tablée, en change, et y mène', async ({ page }) => {
  await inscrire(page, CINQ);
  const titre = page.getByTestId('jeu-propose-titre');
  await expect(page.getByTestId('choix')).toHaveCount(0);
  await page.getByRole('button', { name: 'On joue à quoi' }).click();

  // À 5, sans matériel : le tour des jeux possibles, sans carte ni échiquier.
  const vus = new Set<string>();
  const precedent = { titre: '' };
  for (let tour = 0; tour < 8; tour += 1) {
    await expect(titre).not.toHaveText(precedent.titre);
    precedent.titre = (await titre.textContent()) ?? '';
    vus.add(precedent.titre);
    await page.getByRole('button', { name: 'Un autre' }).click();
  }
  expect(vus).toContain('L’intrus');
  expect(vus).toContain('La bombe');
  for (const exclu of ['Les filous', 'La taupe', 'Échec et paire', 'La pendule d’échecs']) {
    expect(vus).not.toContain(exclu);
  }

  await page.getByTestId('jeu-propose-lien').click();
  await expect(page).not.toHaveURL(/#\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('à deux, l’échiquier coché suffit à proposer un duel, et reste coché', async ({ page }) => {
  await inscrire(page, ['Alice', 'Bruno']);
  const ouvrir = page.getByRole('button', { name: 'On joue à quoi' });
  await ouvrir.click();
  await expect(page.getByTestId('aucun-jeu')).toHaveText('À 2 joueurs, il faut un échiquier.');

  await page.getByRole('checkbox', { name: 'Échiquier' }).check();
  await expect(page.getByTestId('jeu-propose-titre')).toHaveText(
    /^(Échec et paire|Échecs au dé|La pendule d’échecs)$/,
  );

  await page.reload();
  await ouvrir.click();
  await expect(page.getByRole('checkbox', { name: 'Échiquier' })).toBeChecked();
  await expect(page.getByTestId('jeu-propose-lien')).toBeVisible();
});

for (const affichage of AFFICHAGES) {
  test(`à 360 px, rien ne dépasse de « On joue à quoi ? », affichage ${affichage}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await inscrire(page, CINQ);
    await choisirLAffichage(page, affichage);
    await page.getByRole('button', { name: 'On joue à quoi' }).click();
    await expect(page.getByTestId('jeu-propose-lien')).toBeVisible();
    const depassements = await page
      .getByTestId('choix')
      .locator('*')
      .evaluateAll(
        (elements) =>
          elements.filter((element) => {
            const { left, right } = element.getBoundingClientRect();
            return left < 0 || right > window.innerWidth;
          }).length,
      );
    expect(depassements).toBe(0);
  });
}
