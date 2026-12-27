import { expect, test, type Page } from '@playwright/test';
import { AFFICHAGES, choisirLAffichage, type Affichage } from './confort';

test.use({ viewport: { width: 360, height: 740 } });

const PRENOMS = ['Marie-Christine', 'Maximilien', 'Anne-Charlotte', 'Bruno'];
const PAIRES = [
  ['Arrière-grand-tante Marguerite', 'Saint-Rémy-lès-Chevreuse plage'],
  ['Mamie Jeanne', 'Tata Odile'],
] as const;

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

async function reglerLeConfort(page: Page, confort: Affichage): Promise<void> {
  await page.goto('./');
  await choisirLAffichage(page, confort);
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

const THEMES = ['Un tube des années 80', 'Une dispute de Noël'];

async function ecrireLesThemes(page: Page, themes: readonly string[]): Promise<void> {
  await page.goto('./#/la-bombe/themes-de-la-famille');
  for (const theme of themes) {
    await page.getByLabel('Nouveau thème').fill(theme);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('theme-famille')).toHaveCount(themes.length);
}

const ALIBIS = ['chez mamie Jeanne', 'au mariage de Kevin'];

async function ecrireLesAlibis(page: Page, alibis: readonly string[]): Promise<void> {
  await page.goto('./#/les-complices/alibis-de-la-famille');
  for (const alibi of alibis) {
    await page.getByLabel('Nouvel alibi').fill(alibi);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('alibi-famille')).toHaveCount(alibis.length);
}

/** Copié d'une version d'avant les thèmes de la famille : le texte n'en dit rien. */
const TEXTE_ANCIEN =
  'PAPILLOTES:1:eyJqIjpbIkNobG_DqSIsIkplYW4tQmFwdGlzdGUiLCJCcnVubyJdLCJwIjpbIkJydW5vIl0sIm0iOltbIk1hbWllIEplYW5uZSIsIlRhdGEgT2RpbGUiXV0sInIiOnsiYSI6InRvdWNoZXIiLCJzIjpmYWxzZSwidiI6dHJ1ZSwiZyI6dHJ1ZSwiYyI6bnVsbH19:034a81cb';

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
    'À reprendre : 4 joueurs, 2 paires de mots, aucun thème, aucun alibi.',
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

test('les thèmes de la famille de La bombe voyagent avec les réglages et s’ajoutent sans doublon', async ({
  page,
}) => {
  await simulerLePressePapiers(page);
  await inscrire(page, ['Alice', 'Bruno']);
  await ecrireLesThemes(page, THEMES);

  await page.goto('./#/joueurs');
  await ouvrirLeVolet(page);
  await page.getByRole('button', { name: 'Copier mes réglages' }).click();
  const texte = (await pressePapiers(page)) ?? '';

  // Un autre téléphone, qui a déjà un thème en commun et un autre à lui.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await ecrireLesThemes(page, [THEMES[0], 'Un plat raté']);

  await page.goto('./#/joueurs');
  await ouvrirLeVolet(page);
  await page.getByLabel('Colle ici le texte copié').fill(texte);
  await expect(page.getByTestId('apercu-reprise')).toContainText('2 thèmes');
  await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();
  await expect(page.getByTestId('message-reprise')).toContainText('C’est repris');
  await expect(page.getByTestId('message-reprise')).toContainText('1 nouveau thème');

  await page.goto('./#/la-bombe/themes-de-la-famille');
  await expect(page.getByTestId('texte-theme')).toHaveText([THEMES[0], 'Un plat raté', THEMES[1]]);
});

test('les alibis de la famille des Complices voyagent avec les réglages et s’ajoutent sans doublon', async ({
  page,
}) => {
  await simulerLePressePapiers(page);
  await inscrire(page, ['Alice', 'Bruno']);
  await ecrireLesAlibis(page, ALIBIS);

  await page.goto('./#/joueurs');
  await ouvrirLeVolet(page);
  await page.getByRole('button', { name: 'Copier mes réglages' }).click();
  const texte = (await pressePapiers(page)) ?? '';

  // Un autre téléphone, qui a déjà un alibi en commun, écrit autrement, et un autre à lui.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await ecrireLesAlibis(page, ['CHEZ MAMIE JEANNE', 'au bowling de Saint-Malo']);

  await page.goto('./#/joueurs');
  await ouvrirLeVolet(page);
  await page.getByLabel('Colle ici le texte copié').fill(texte);
  await expect(page.getByTestId('apercu-reprise')).toContainText('2 alibis');
  await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();
  await expect(page.getByTestId('message-reprise')).toContainText(
    'Alibis de la famille : 1 nouveau (1 déjà là).',
  );

  await page.goto('./#/les-complices/alibis-de-la-famille');
  await expect(page.getByTestId('texte-alibi')).toHaveText([
    'CHEZ MAMIE JEANNE',
    'au bowling de Saint-Malo',
    ALIBIS[1],
  ]);
});

test('un alibi écrit sur un téléphone arrive sur un téléphone vierge', async ({ page }) => {
  await simulerLePressePapiers(page);
  await inscrire(page, PRENOMS);
  await ecrireLesAlibis(page, [ALIBIS[1]]);

  await page.goto('./#/joueurs');
  await ouvrirLeVolet(page);
  await page.getByRole('button', { name: 'Copier mes réglages' }).click();
  const texte = (await pressePapiers(page)) ?? '';

  // Un téléphone vierge.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await ouvrirLeVolet(page);
  await page.getByLabel('Colle ici le texte copié').fill(texte);
  await expect(page.getByTestId('apercu-reprise')).toHaveText(
    'À reprendre : 4 joueurs, aucune paire de mots, aucun thème, 1 alibi.',
  );
  await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();
  await expect(page.getByTestId('message-reprise')).toContainText(
    'Alibis de la famille : 1 nouveau.',
  );

  await page.goto('./#/les-complices/alibis-de-la-famille');
  await expect(page.getByTestId('texte-alibi')).toHaveText([ALIBIS[1]]);
  // La configuration des Complices propose aussitôt l'option.
  await page.goto('./#/les-complices');
  const volet = page.getByTestId('volet-alibis');
  await volet.locator('summary').click();
  await expect(
    volet.getByRole('checkbox', { name: /^Avec les alibis de la famille/ }),
  ).toBeVisible();
});

test('un ancien texte, sans thèmes ni alibis, se reprend sans toucher à ceux du téléphone', async ({
  page,
}) => {
  await ecrireLesThemes(page, THEMES);
  await ecrireLesAlibis(page, ALIBIS);

  await page.goto('./#/joueurs');
  await ouvrirLeVolet(page);
  await page.getByLabel('Colle ici le texte copié').fill(TEXTE_ANCIEN);
  await expect(page.getByTestId('apercu-reprise')).toHaveText(
    'À reprendre : 3 joueurs, 1 paire de mots.',
  );
  await page.getByRole('button', { name: 'Reprendre ces réglages' }).click();
  await expect(page.getByTestId('message-reprise')).toContainText('C’est repris');
  await expect(page.getByTestId('prenom')).toHaveText(['Chloé', 'Jean-Baptiste', 'Bruno']);

  await page.goto('./#/la-bombe/themes-de-la-famille');
  await expect(page.getByTestId('texte-theme')).toHaveText(THEMES);
  await page.goto('./#/les-complices/alibis-de-la-famille');
  await expect(page.getByTestId('texte-alibi')).toHaveText(ALIBIS);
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

for (const confort of AFFICHAGES) {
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
