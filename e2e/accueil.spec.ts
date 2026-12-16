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
