import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

const LARGEUR_ECRAN = 360;
const PREFIXE = 'games-4real:v1:';

type Points = readonly (readonly [prenom: string, points: number])[];

interface Confort {
  readonly grandTexte?: boolean;
  readonly fortContraste?: boolean;
}

/**
 * Des prénoms longs sur chaque marche, puis deux joueurs sous le podium. « Emmanuelle » est
 * plus large que sa marche à la taille habituelle du texte : il doit rétrécir, pas se couper.
 */
const SOIREE: Points = [
  ['Marie-Christine', 14],
  ['Maximilien', 11],
  ['Emmanuelle', 8],
  ['Bruno', 5],
  ['Chloé', 2],
];

/** Deux premiers ex æquo, puis trois troisièmes : pas de deuxième marche. */
const SOIREE_SERREE: Points = [
  ['Marie-Christine', 14],
  ['Maximilien', 14],
  ['Emmanuelle', 8],
  ['Jean-Baptiste', 8],
  ['Bruno', 8],
  ['Chloé', 2],
];

/** Inscrit les joueurs et leurs points dans l'appareil, puis ouvre l'accueil. */
async function ouvrirAccueilApresLaSoiree(
  page: Page,
  points: Points,
  confort: Confort = {},
): Promise<void> {
  await page.goto('./');
  await page.evaluate(
    ({ prefixe, points, confort }) => {
      const ecrire = (cle: string, valeur: unknown): void =>
        localStorage.setItem(prefixe + cle, JSON.stringify(valeur));
      ecrire(
        'joueurs',
        points.map(([prenom]) => prenom),
      );
      ecrire(
        'scores',
        points.map(([prenom, total]) => ({ prenom, points: total })),
      );
      ecrire('preferences:grand-texte', confort.grandTexte === true);
      ecrire('preferences:fort-contraste', confort.fortContraste === true);
    },
    { prefixe: PREFIXE, points, confort },
  );
  await page.reload();
}

async function terminerLaSoiree(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Terminer la soirée' }).click();
  await expect(page.getByRole('heading', { name: 'Le podium', level: 1 })).toBeVisible();
}

/** Chaque prénom du podium tel qu'il est affiché, ligne par ligne. */
function lignesDesPrenoms(page: Page): Promise<string[][]> {
  return page.getByTestId('prenom-podium').evaluateAll((prenoms) =>
    prenoms.map((prenom) => {
      const texte = prenom.firstChild as Text;
      const plage = document.createRange();
      const lignes: string[] = [];
      let haut: number | null = null;
      for (let position = 0; position < texte.length; position++) {
        plage.setStart(texte, position);
        plage.setEnd(texte, position + 1);
        const { top } = plage.getBoundingClientRect();
        if (haut === null || Math.abs(top - haut) > 2) {
          lignes.push('');
          haut = top;
        }
        lignes[lignes.length - 1] += texte.data[position];
      }
      return lignes;
    }),
  );
}

/** Un prénom ne se coupe qu'après un trait d'union : « Marie- » puis « Christine ». */
function attendreAucunPrenomCoupeEnPleinMot(lignes: readonly string[][]): void {
  for (const lignesDuPrenom of lignes) {
    const prenom = lignesDuPrenom.join('');
    for (const ligne of lignesDuPrenom.slice(0, -1)) {
      expect(ligne, `« ${prenom} » coupé en plein mot : ${lignesDuPrenom.join(' / ')}`).toMatch(
        /-$/,
      );
    }
  }
}

/** Rien ne dépasse : ni la page, ni un prénom hors de sa marche ou de l'écran. */
async function attendreAucunDebordement(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
  const bords = await page.getByTestId('prenom-podium').evaluateAll((prenoms) =>
    prenoms.map((prenom) => {
      const cadre = prenom.getBoundingClientRect();
      const marche = prenom.closest('[data-testid="marche"]')?.getBoundingClientRect();
      return {
        prenom: prenom.textContent,
        gauche: cadre.left,
        droite: cadre.right,
        gaucheMarche: marche?.left ?? Number.NaN,
        droiteMarche: marche?.right ?? Number.NaN,
      };
    }),
  );
  for (const bord of bords) {
    expect(bord.gauche, `${bord.prenom} dépasse à gauche`).toBeGreaterThanOrEqual(
      Math.max(0, bord.gaucheMarche) - 0.5,
    );
    expect(bord.droite, `${bord.prenom} dépasse à droite`).toBeLessThanOrEqual(
      Math.min(LARGEUR_ECRAN, bord.droiteMarche) + 0.5,
    );
  }
}

const rangsDansLeDocument = (page: Page): Promise<(string | null)[]> =>
  page
    .getByTestId('marche')
    .evaluateAll((marches) => marches.map((marche) => marche.getAttribute('data-rang')));

const MODES: readonly (readonly [nom: string, confort: Confort])[] = [
  ['en affichage habituel', {}],
  ['en grand texte', { grandTexte: true }],
  ['en fort contraste', { fortContraste: true }],
  ['en grand texte et fort contraste', { grandTexte: true, fortContraste: true }],
];

for (const [nom, confort] of MODES) {
  test(`à 360 px ${nom}, le podium tient à l’écran sans couper un prénom`, async ({ page }) => {
    await ouvrirAccueilApresLaSoiree(page, SOIREE, confort);
    await terminerLaSoiree(page);

    await expect(page.getByTestId('prenom-podium')).toHaveText([
      'Marie-Christine',
      'Maximilien',
      'Emmanuelle',
    ]);
    expect(await rangsDansLeDocument(page)).toEqual(['1', '2', '3']);
    const lignes = await lignesDesPrenoms(page);
    expect(lignes.slice(1)).toEqual([['Maximilien'], ['Emmanuelle']]);
    attendreAucunPrenomCoupeEnPleinMot(lignes);
    await attendreAucunDebordement(page);
    await expect(page.getByTestId('ligne-classement')).toHaveCount(2);
  });

  test(`à 360 px ${nom}, les ex æquo partagent leur marche sans couper un prénom`, async ({
    page,
  }) => {
    await ouvrirAccueilApresLaSoiree(page, SOIREE_SERREE, confort);
    await terminerLaSoiree(page);

    expect(await rangsDansLeDocument(page)).toEqual(['1', '3']);
    await expect(page.getByTestId('marche').first().getByTestId('prenom-podium')).toHaveText([
      'Marie-Christine',
      'Maximilien',
    ]);
    await expect(page.getByTestId('marche').last().getByTestId('prenom-podium')).toHaveText([
      'Bruno',
      'Emmanuelle',
      'Jean-Baptiste',
    ]);
    attendreAucunPrenomCoupeEnPleinMot(await lignesDesPrenoms(page));
    await attendreAucunDebordement(page);
  });
}

test('la première marche est au centre de l’écran, et lue en premier', async ({ page }) => {
  await ouvrirAccueilApresLaSoiree(page, SOIREE);
  await terminerLaSoiree(page);

  expect(await rangsDansLeDocument(page)).toEqual(['1', '2', '3']);
  const milieux = await page.getByTestId('socle').evaluateAll((socles) =>
    socles.map((socle) => {
      const cadre = socle.getBoundingClientRect();
      // offsetHeight : la hauteur posée, que l'animation d'arrivée ne fausse pas.
      return { milieu: cadre.left + cadre.width / 2, hauteur: (socle as HTMLElement).offsetHeight };
    }),
  );
  const [premiere, deuxieme, troisieme] = milieux;
  expect(deuxieme.milieu).toBeLessThan(premiere.milieu);
  expect(premiere.milieu).toBeLessThan(troisieme.milieu);
  expect(Math.abs(premiere.milieu - LARGEUR_ECRAN / 2)).toBeLessThan(2);
  expect(premiere.hauteur).toBeGreaterThan(deuxieme.hauteur);
  expect(deuxieme.hauteur).toBeGreaterThan(troisieme.hauteur);
});

test('« Retour » garde la soirée, « Nouvelle soirée » l’efface et ferme le podium', async ({
  page,
}) => {
  await ouvrirAccueilApresLaSoiree(page, SOIREE);
  await terminerLaSoiree(page);

  await page.getByRole('link', { name: 'Retour' }).click();
  await expect(page.getByRole('heading', { name: 'Papillotes', level: 1 })).toBeVisible();
  await expect(page.getByTestId('ligne-classement')).toHaveCount(5);

  await terminerLaSoiree(page);
  await page.getByRole('button', { name: 'Nouvelle soirée' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nouvelle soirée' }).click();

  await expect(page.getByRole('heading', { name: 'Papillotes', level: 1 })).toBeVisible();
  await expect(page.getByTestId('ligne-classement')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Terminer la soirée' })).toHaveCount(0);
  await expect(page.getByText('5 joueurs')).toBeVisible();

  await page.goto('./#/podium');
  await expect(page.getByRole('heading', { name: 'Papillotes', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
});
