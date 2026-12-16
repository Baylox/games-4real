import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

const PRENOMS = ['Marie-Christine', 'Maximilien', 'Anne-Charlotte', 'Bruno'];
const PAIRES = [
  ['Arrière-grand-tante Marguerite', 'Saint-Rémy-lès-Chevreuse plage'],
  ['Mamie Jeanne', 'Tata Odile'],
] as const;

type Confort = 'habituel' | 'grand texte' | 'fort contraste';

/**
 * Le téléphone simulé ne partage pas et copie dans une variable de la page : la feuille de
 * partage d'un vrai navigateur bloquerait le scénario, et le presse-papiers demande une permission.
 */
async function simulerLePressePapiers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined });
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      get: () => ({
        writeText: async (texte: string) => {
          sessionStorage.setItem('presse-papiers', texte);
        },
      }),
    });
  });
}

const pressePapiers = (page: Page): Promise<string | null> =>
  page.evaluate(() => sessionStorage.getItem('presse-papiers'));

async function attendreAucunDebordement(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
}

async function reglerLeConfort(page: Page, confort: Confort): Promise<void> {
  await page.goto('./');
  if (confort === 'habituel') {
    return;
  }
  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  const reglage = confort === 'grand texte' ? /^Grand texte/ : /^Fort contraste/;
  await page.getByRole('switch', { name: reglage }).check();
}

async function inscrire(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.goto('./#/joueurs');
  for (const prenom of prenoms) {
    await page.getByLabel('Prénom', { exact: true }).fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(prenoms.length);
}

async function ecrireLesPaires(page: Page): Promise<void> {
  await page.goto('./#/intrus/mots-de-la-famille');
  for (const [premier, second] of PAIRES) {
    await page.getByLabel('Premier mot').fill(premier);
    await page.getByLabel('Second mot').fill(second);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('paire')).toHaveCount(PAIRES.length);
}

async function ouvrirLeVolet(page: Page): Promise<void> {
  await page.getByRole('heading', { name: 'Changer de téléphone' }).click();
  await expect(page.getByRole('button', { name: 'Copier mes réglages' })).toBeVisible();
}

/** Chaque bouton et chaque zone de texte du volet tient dans la largeur de l'écran. */
async function toutTientALEcran(page: Page): Promise<void> {
  await attendreAucunDebordement(page);
  const volet = page.getByTestId('volet-changer-de-telephone');
  const largeur = page.viewportSize()?.width ?? 0;
  for (const element of await volet.locator('button, textarea, h2, h3, p').all()) {
    const boite = await element.boundingBox();
    if (boite !== null) {
      expect(boite.x).toBeGreaterThanOrEqual(0);
      expect(boite.x + boite.width).toBeLessThanOrEqual(largeur);
    }
  }
}

test('les réglages copiés, l’appareil vidé puis les réglages recollés : joueurs et mots reviennent', async ({
  page,
}) => {
  await simulerLePressePapiers(page);
  await inscrire(page, PRENOMS);
  await page.getByRole('button', { name: 'Mettre en pause : Bruno' }).click();
  await ecrireLesPaires(page);

  await page.goto('./#/joueurs');
  await ouvrirLeVolet(page);
  await page.getByRole('button', { name: 'Copier mes réglages' }).click();
  await expect(page.getByTestId('message-copie')).toContainText('Réglages copiés');
  const texte = await pressePapiers(page);
  expect(texte).toMatch(/^PAPILLOTES:1:/);

  // Un autre téléphone : rien dans le stockage.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId('joueur')).toHaveCount(0);

  await ouvrirLeVolet(page);
  await page.getByLabel('Colle ici le texte copié').fill(texte ?? '');
  await expect(page.getByTestId('apercu-reprise')).toHaveText(
    'À reprendre : 4 joueurs, 2 paires de mots.',
  );
  await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();
  await expect(page.getByTestId('message-reprise')).toContainText('C’est repris');

  await expect(page.getByTestId('prenom')).toHaveText(PRENOMS);
  await expect(page.getByTestId('mention-pause')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Reprendre : Bruno' })).toBeVisible();

  await page.goto('./#/intrus/mots-de-la-famille');
  await expect(page.getByTestId('paire')).toHaveCount(PAIRES.length);
  for (const [premier, second] of PAIRES) {
    await expect(
      page.getByRole('button', { name: `Retirer la paire ${premier} / ${second}` }),
    ).toBeVisible();
  }
});

test('un texte abîmé est refusé sans rien changer', async ({ page }) => {
  await simulerLePressePapiers(page);
  await inscrire(page, ['Alice', 'Bruno']);
  await ouvrirLeVolet(page);
  await page.getByRole('button', { name: 'Copier mes réglages' }).click();
  const texte = (await pressePapiers(page)) ?? '';

  await page.getByLabel('Colle ici le texte copié').fill(texte.slice(0, -4));
  await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();

  await expect(page.getByTestId('erreur-reprise')).toContainText('abîmé ou incomplet');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByTestId('prenom')).toHaveText(['Alice', 'Bruno']);
});

for (const confort of ['habituel', 'grand texte', 'fort contraste'] as const) {
  test(`affichage ${confort} : le volet tient sur un téléphone de 360 px avec de longs prénoms`, async ({
    page,
  }) => {
    await simulerLePressePapiers(page);
    await reglerLeConfort(page, confort);
    await inscrire(page, PRENOMS);
    await ouvrirLeVolet(page);
    await page.getByRole('button', { name: 'Copier mes réglages' }).click();
    const texte = (await pressePapiers(page)) ?? '';
    await page.getByLabel('Colle ici le texte copié').fill(texte);
    await expect(page.getByTestId('apercu-reprise')).toContainText('4 joueurs');
    await toutTientALEcran(page);

    await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();
    const confirmation = page.getByRole('dialog', { name: 'Remplacer les joueurs ?' });
    await expect(confirmation).toBeVisible();
    for (const bouton of await confirmation.getByRole('button').all()) {
      const boite = await bouton.boundingBox();
      expect((boite?.x ?? -1) + (boite?.width ?? 0)).toBeLessThanOrEqual(360);
    }
    await confirmation.getByRole('button', { name: 'Remplacer les joueurs' }).click();
    await expect(page.getByTestId('message-reprise')).toContainText('C’est repris');
    await toutTientALEcran(page);
  });
}

test('sans presse-papiers, le texte s’affiche pour être copié à la main, sans déborder', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: undefined });
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      value: undefined,
    });
  });
  await inscrire(page, PRENOMS);
  await ouvrirLeVolet(page);

  await page.getByRole('button', { name: 'Copier mes réglages' }).click();

  await expect(page.getByLabel('Texte à copier')).toHaveValue(/^PAPILLOTES:1:/);
  await toutTientALEcran(page);
});
