import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

const pageEntiere = (page: Page) => page.locator('html');

/** La page ne doit jamais défiler de côté : rien ne dépasse de l'écran. */
async function attendreAucunDebordement(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
}

test('grand texte et fort contraste, gardés après rechargement et jusque dans le jeu', async ({
  page,
}) => {
  await page.goto('./');
  await expect(pageEntiere(page)).not.toHaveAttribute('data-grand-texte');
  await expect(pageEntiere(page)).not.toHaveAttribute('data-contraste');

  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  await page.getByRole('switch', { name: /^Grand texte/ }).check();
  await page.getByRole('switch', { name: /^Fort contraste/ }).check();
  await expect(pageEntiere(page)).toHaveAttribute('data-grand-texte', 'oui');
  await expect(pageEntiere(page)).toHaveAttribute('data-contraste', 'fort');
  await expect(page.getByTestId('resume-confort')).toHaveText('Grand texte et fort contraste');
  await attendreAucunDebordement(page);

  await page.reload();
  await expect(pageEntiere(page)).toHaveAttribute('data-grand-texte', 'oui');
  await expect(pageEntiere(page)).toHaveAttribute('data-contraste', 'fort');
  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  await expect(page.getByRole('switch', { name: /^Grand texte/ })).toBeChecked();
  await expect(page.getByRole('switch', { name: /^Fort contraste/ })).toBeChecked();

  await page.getByRole('link', { name: /^L’intrus/ }).click();
  await expect(page.getByRole('heading', { name: 'L’intrus', level: 1 })).toBeVisible();
  await expect(pageEntiere(page)).toHaveAttribute('data-grand-texte', 'oui');
  await expect(pageEntiere(page)).toHaveAttribute('data-contraste', 'fort');
  await attendreAucunDebordement(page);
});

test('sans choix du joueur, le fort contraste suit le système, et son choix l’emporte', async ({
  page,
}) => {
  await page.emulateMedia({ contrast: 'more' });
  await page.goto('./');
  await expect(pageEntiere(page)).toHaveAttribute('data-contraste', 'fort');

  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  await page.getByRole('switch', { name: /^Fort contraste/ }).uncheck();
  await expect(pageEntiere(page)).not.toHaveAttribute('data-contraste');

  await page.reload();
  await expect(pageEntiere(page)).not.toHaveAttribute('data-contraste');
});
