import { expect, test } from '@playwright/test';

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

test('l’accueil range les jeux en trois groupes : les jeux, les échecs, puis les autres jeux', async ({
  page,
}) => {
  await page.goto('./');

  const section = page.getByRole('region', { name: 'Les jeux' });
  const groupes = section.getByTestId('groupe-de-jeux');
  await expect(groupes).toHaveCount(3);
  await expect(section.getByRole('heading', { level: 3 })).toHaveText([
    'Les échecs',
    'Les autres jeux',
  ]);

  const titres = [
    ['L’intrus', 'La bombe', 'Les faussaires', 'Le grain de sable'],
    ['La pendule d’échecs', 'Échec et paire', 'Échecs au dé', 'La taupe'],
    ['La guirlande', 'Le chrono à l’aveugle', 'Le complice'],
  ];
  for (const [rang, attendus] of titres.entries()) {
    const liens = groupes.nth(rang).getByRole('link');
    await expect(liens).toHaveCount(attendus.length);
    for (const [position, titre] of attendus.entries()) {
      await expect(liens.nth(position)).toContainText(titre);
    }
  }
  await expect(groupes.nth(0)).toHaveAccessibleName('Les jeux');
  await expect(groupes.nth(1)).toHaveAccessibleName('Les échecs');
  await expect(groupes.nth(2)).toHaveAccessibleName('Les autres jeux');
});
