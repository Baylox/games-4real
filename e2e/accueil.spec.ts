import { expect, test } from '@playwright/test';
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
