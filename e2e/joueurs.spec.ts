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

/** Le hasard du téléphone simulé rend toujours la même valeur : le tirage est connu d'avance. */
async function figerLeHasard(page: Page, valeur: number): Promise<void> {
  await page.addInitScript((fixe) => {
    Math.random = () => fixe;
  }, valeur);
}

test('tire au sort qui commence sans casser l’ordre de la tablée', async ({ page }) => {
  await figerLeHasard(page, 0.5);
  await page.goto('./#/joueurs');
  await inscrire(page, ['Alice']);
  await expect(page.getByRole('button', { name: 'Tirer au sort qui commence' })).toHaveCount(0);

  for (const prenom of ['Bruno', 'Chloé', 'David']) {
    await page.getByLabel('Prénom').fill(prenom);
    await page.getByRole('button', { name: 'Ajouter' }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(4);
  await page.getByRole('button', { name: /Mettre en pause.*Bruno/ }).click();
  await page.getByRole('button', { name: 'Tirer au sort qui commence' }).click();

  // Présents : Alice, Chloé, David ; le hasard désigne Chloé, Bruno garde sa place.
  await expect(page.getByTestId('qui-commence')).toHaveText('C’est Chloé qui commence.');
  await expect(page.getByTestId('prenom')).toHaveText(['Chloé', 'David', 'Alice', 'Bruno']);
  await expect(page.getByTestId('mention-pause')).toHaveCount(1);

  await page.reload();
  await expect(page.getByTestId('prenom')).toHaveText(['Chloé', 'David', 'Alice', 'Bruno']);
});

test.describe('le tirage tient sur un téléphone étroit, avec de longs prénoms', () => {
  const LARGEUR = 360;
  const LONGS = ['Marie-Christine', 'Anne-Charlotte', 'Maximilien-Alexandre', 'Bruno'];

  /** Mots du texte affichés sur plusieurs lignes : un mot ne se coupe qu'après un trait d'union. */
  function motsCoupes(page: Page, testId: string): Promise<string[]> {
    return page.getByTestId(testId).evaluate((element) => {
      const coupes: string[] = [];
      const parcours = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
        const texte = noeud.textContent ?? '';
        const segment = /[^ \t\r\n-]+-?/g;
        for (let mot = segment.exec(texte); mot !== null; mot = segment.exec(texte)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, mot.index);
          etendue.setEnd(noeud, mot.index + mot[0].length);
          if (etendue.getClientRects().length > 1) {
            coupes.push(mot[0]);
          }
        }
      }
      return coupes;
    });
  }

  for (const confort of ['habituel', 'grand texte', 'fort contraste'] as const) {
    test(`affichage ${confort}`, async ({ page }) => {
      await figerLeHasard(page, 0.5);
      await page.goto('./');
      if (confort !== 'habituel') {
        await page.getByRole('heading', { name: 'Confort de lecture' }).click();
        await page
          .getByRole('switch', {
            name: confort === 'grand texte' ? /^Grand texte/ : /^Fort contraste/,
          })
          .check();
      }
      await page.goto('./#/joueurs');
      await inscrire(page, LONGS);

      const bouton = page.getByRole('button', { name: 'Tirer au sort qui commence' });
      await bouton.click();

      const annonce = page.getByTestId('qui-commence');
      await expect(annonce).toHaveText('C’est Maximilien-Alexandre qui commence.');
      await expect(page.getByTestId('prenom')).toHaveText([
        'Maximilien-Alexandre',
        'Bruno',
        'Marie-Christine',
        'Anne-Charlotte',
      ]);
      await annonce.scrollIntoViewIfNeeded();
      for (const element of [bouton, annonce]) {
        const boite = await element.boundingBox();
        expect(boite).not.toBeNull();
        expect((boite?.x ?? -1) >= 0 && (boite?.x ?? 0) + (boite?.width ?? 0) <= LARGEUR).toBe(
          true,
        );
      }
      expect(await motsCoupes(page, 'qui-commence')).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
    });
  }
});

/** La teinte de la carte de chaque joueur de l'écran des joueurs, par prénom. */
async function teintesDesJoueurs(page: Page): Promise<Record<string, string | null>> {
  const lignes = await page
    .getByTestId('joueur')
    .evaluateAll((joueurs) =>
      joueurs.map((joueur) => [
        joueur.querySelector('[data-testid="prenom"]')?.textContent?.trim() ?? '',
        joueur.querySelector('app-carte')?.getAttribute('data-teinte') ?? null,
      ]),
    );
  return Object.fromEntries(lignes);
}

test('chaque joueur garde sa couleur : au tirage, en pause, et d’un écran à l’autre', async ({
  page,
}) => {
  await figerLeHasard(page, 0.5);
  await page.clock.install();
  await page.goto('./#/joueurs');
  await inscrire(page, ['Alice', 'Bruno', 'Chloé', 'David']);
  const couleurs = await teintesDesJoueurs(page);
  expect(new Set(Object.values(couleurs)).size).toBe(4);

  // Bruno se met en pause, puis le hasard désigne Chloé : la tablée tourne autour d'elle.
  await page.getByRole('button', { name: /Mettre en pause.*Bruno/ }).click();
  await page.getByRole('button', { name: 'Tirer au sort qui commence' }).click();
  await expect(page.getByTestId('prenom')).toHaveText(['Chloé', 'David', 'Alice', 'Bruno']);
  expect(await teintesDesJoueurs(page)).toEqual(couleurs);

  await page.reload();
  await expect(page.getByTestId('prenom')).toHaveText(['Chloé', 'David', 'Alice', 'Bruno']);
  expect(await teintesDesJoueurs(page)).toEqual(couleurs);

  // En partie, sans Bruno : chacun a la couleur qu'il a à l'écran des joueurs.
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^La bombe/ }).click();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Passe le téléphone à Chloé');
  await page.clock.fastForward(600);
  await page.getByRole('button', { name: 'Voir le thème', exact: true }).click();
  await page.clock.fastForward(600);
  await page.getByRole('button', { name: 'Allumer la mèche', exact: true }).click();
  for (const prenom of ['Chloé', 'David', 'Alice']) {
    await expect(page.getByTestId('joueur-en-cours')).toHaveText(`À toi, ${prenom}`);
    await expect(page.locator('app-carte').first()).toHaveAttribute(
      'data-teinte',
      couleurs[prenom] ?? '',
    );
    await page.clock.fastForward(600);
    await page.getByTestId('bouton-passe').click();
  }
});
