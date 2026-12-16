import { expect, test } from '@playwright/test';

test('l’ancienne adresse de De 1 à 10, jeu retiré, ramène à l’accueil, qui ne le propose plus', async ({
  page,
}) => {
  await page.goto('./#/de-1-a-10');

  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
  await expect(page.getByText('De 1 à 10')).toHaveCount(0);
});
