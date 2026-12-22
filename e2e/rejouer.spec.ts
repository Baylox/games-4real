import { expect, test, type Page } from '@playwright/test';

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Maximilien', 'Jean-Baptiste', 'Anne-Charlotte'];

const accueil = (page: Page) => page.getByRole('heading', { name: 'La Veillée', level: 1 });

async function inscrireLesJoueurs(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.goto('./');
  await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of prenoms) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(prenoms.length);
}

async function abandonner(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(accueil(page)).toBeVisible();
}

test('La bombe retient ses manches, et « Rejouer à La bombe » relance d’emblée une partie', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, PRENOMS);
  await page.goto('./');
  await expect(page.getByTestId('rejouer')).toHaveCount(0);

  // 5 manches est le choix par défaut : en choisir 3 montre que le réglage est bien retenu.
  await page.goto('./#/la-bombe');
  await expect(page.getByLabel('5 manches')).toBeChecked();
  await page.getByLabel('3 manches').check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de La bombe – La Veillée');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');

  // Partie en cours : « Reprendre » passe avant « Rejouer ».
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toBeVisible();
  await expect(page.getByTestId('rejouer')).toHaveCount(0);
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await abandonner(page);

  // De retour à la configuration, les 3 manches sont reprises.
  await page.goto('./#/la-bombe');
  await expect(page.getByLabel('3 manches')).toBeChecked();
  await expect(page.getByLabel('5 manches')).not.toBeChecked();

  // « Rejouer à La bombe », en tête de l'accueil, lance la partie sans repasser par la configuration.
  await page.goto('./');
  const rejouer = page.getByRole('link', { name: 'Rejouer à La bombe' });
  await expect(rejouer).toBeVisible();
  await rejouer.click();
  await expect(page).toHaveTitle('Partie de La bombe – La Veillée');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
});

test('« Rejouer » s’efface quand les joueurs présents ne permettent plus le dernier jeu', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, PRENOMS);
  await page.goto('./#/les-complices');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie des Complices – La Veillée');
  await abandonner(page);
  await expect(page.getByRole('link', { name: 'Rejouer aux Complices' })).toBeVisible();

  // Les complices se jouent à 4 : un joueur en pause suffit à l'écarter.
  await page.getByRole('link', { name: 'Modifier les joueurs' }).click();
  await page.getByRole('button', { name: 'Mettre en pause\u00a0: David' }).click();
  await expect(page.getByTestId('mention-pause')).toHaveCount(1);
  await page.goto('./');
  await expect(accueil(page)).toBeVisible();
  await expect(page.getByTestId('rejouer')).toHaveCount(0);
});

test.describe('sur un téléphone de 360 px, avec de longs prénoms', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  type Mode = 'habituel' | 'grand-texte' | 'fort-contraste';

  async function choisirLeMode(page: Page, mode: Mode): Promise<void> {
    if (mode === 'habituel') {
      return;
    }
    await page.goto('./');
    await page.getByRole('heading', { name: 'Confort de lecture' }).click();
    await page
      .getByRole('switch', { name: mode === 'grand-texte' ? /^Grand texte/ : /^Fort contraste/ })
      .check();
    await expect(page.locator('html')).toHaveAttribute(
      mode === 'grand-texte' ? 'data-grand-texte' : 'data-contraste',
      mode === 'grand-texte' ? 'oui' : 'fort',
    );
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : « Rejouer au Grain de sable » tient dans l’écran, sans débordement`, async ({
      page,
    }) => {
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLeMode(page, mode);
      await page.goto('./#/le-grain-de-sable');
      await page.getByRole('button', { name: 'Lancer la partie' }).click();
      await expect(page).toHaveTitle('Partie du Grain de sable – La Veillée');
      await abandonner(page);

      const rejouer = page.getByRole('link', { name: 'Rejouer au Grain de sable' });
      await expect(rejouer).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        )
        .toBeLessThanOrEqual(0);
      const boite = await rejouer.boundingBox();
      expect(boite).not.toBeNull();
      expect(boite!.x).toBeGreaterThanOrEqual(0);
      expect(boite!.x + boite!.width).toBeLessThanOrEqual(360);
      // Le bouton tient sur une ligne et reste à portée de vue, en tête de l'accueil.
      expect(await rejouer.evaluate((lien) => lien.scrollWidth <= lien.clientWidth)).toBe(true);
      expect(boite!.y + boite!.height).toBeLessThanOrEqual(740);
    });
  }
});
