import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 }, timezoneId: 'Europe/Paris' });

const LARGEUR_ECRAN = 360;
const PREFIXE = 'games-4real:v1:';

type Points = readonly (readonly [prenom: string, points: number])[];

interface Confort {
  readonly grandTexte?: boolean;
  readonly fortContraste?: boolean;
}

const JOUEURS = ['Marie-Christine', 'Maximilien', 'Emmanuelle', 'Jean-Baptiste'];

/** Réveillon de Noël : Marie-Christine gagne, après des parties de deux jeux et d'un jeu retiré. */
const NOEL: Points = [
  ['Marie-Christine', 14],
  ['Maximilien', 11],
  ['Emmanuelle', 8],
  ['Jean-Baptiste', 2],
];

/** Saint-Sylvestre : Maximilien et Jean-Baptiste finissent premiers ex æquo. */
const SAINT_SYLVESTRE: Points = [
  ['Marie-Christine', 3],
  ['Maximilien', 9],
  ['Emmanuelle', 5],
  ['Jean-Baptiste', 9],
];

const partie = (jeu: string): unknown => ({
  jeu,
  vainqueur: 'civils',
  joueurs: JOUEURS.map((prenom) => ({ prenom, role: 'civil', tourElimination: null })),
});

/** Inscrit les points de la soirée dans l'appareil, à l'heure dite, puis ouvre l'accueil. */
async function preparerLaSoiree(
  page: Page,
  heure: string,
  points: Points,
  parties: readonly string[],
  confort: Confort,
): Promise<void> {
  await page.clock.setFixedTime(new Date(heure));
  await page.goto('./');
  await page.evaluate(
    ({ prefixe, joueurs, points, parties, confort }) => {
      const ecrire = (cle: string, valeur: unknown): void =>
        localStorage.setItem(prefixe + cle, JSON.stringify(valeur));
      ecrire('joueurs', joueurs);
      ecrire(
        'scores',
        points.map(([prenom, total]) => ({ prenom, points: total })),
      );
      ecrire('historique', parties);
      ecrire('preferences:grand-texte', confort.grandTexte === true);
      ecrire('preferences:fort-contraste', confort.fortContraste === true);
    },
    { prefixe: PREFIXE, joueurs: JOUEURS, points, parties: parties.map(partie), confort },
  );
  await page.reload();
}

/** De l'accueil au classement, puis au podium, puis « Nouvelle soirée » confirmée. */
async function terminerLaSoiree(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
  await page.getByRole('link', { name: 'Terminer la soirée' }).click();
  await expect(page.getByRole('heading', { name: 'Le podium', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Nouvelle soirée' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nouvelle soirée' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
}

async function ouvrirLePalmares(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
  await page.getByRole('link', { name: 'Le palmarès des soirées' }).click();
}

/** Rien ne dépasse : ni la page, ni une ligne du palmarès hors de l'écran. */
async function attendreAucunDebordement(page: Page): Promise<void> {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  const bords = await page
    .locator('[data-testid="ligne-victoires"], [data-testid="ligne-podium-soiree"]')
    .evaluateAll((lignes) =>
      lignes.flatMap((ligne) =>
        Array.from(ligne.children).map((cellule) => {
          const cadre = cellule.getBoundingClientRect();
          return {
            texte: cellule.textContent?.trim() ?? '',
            gauche: cadre.left,
            droite: cadre.right,
            debordeDeSaCase: cellule.scrollWidth > cellule.clientWidth + 0.5,
          };
        }),
      ),
    );
  for (const bord of bords) {
    expect(bord.gauche, `« ${bord.texte} » dépasse à gauche`).toBeGreaterThanOrEqual(0);
    expect(bord.droite, `« ${bord.texte} » dépasse à droite`).toBeLessThanOrEqual(LARGEUR_ECRAN);
    expect(bord.debordeDeSaCase, `« ${bord.texte} » déborde de sa case`).toBe(false);
  }
}

/** Nombre de lignes occupées par chaque prénom du tableau des victoires. */
async function lignesDesPrenomsVainqueurs(page: Page): Promise<number[]> {
  return page.getByTestId('prenom-vainqueur').evaluateAll((prenoms) =>
    prenoms.map((prenom) => {
      const plage = document.createRange();
      plage.selectNodeContents(prenom);
      const hauts = new Set(Array.from(plage.getClientRects()).map((r) => Math.round(r.top)));
      return hauts.size;
    }),
  );
}

const MODES: readonly (readonly [nom: string, confort: Confort])[] = [
  ['en affichage habituel', {}],
  ['en grand texte', { grandTexte: true }],
  ['en fort contraste', { fortContraste: true }],
];

for (const [nom, confort] of MODES) {
  test(`à 360 px ${nom}, deux soirées terminées se lisent au palmarès`, async ({ page }) => {
    await preparerLaSoiree(
      page,
      '2026-12-24T23:30:00+01:00',
      NOEL,
      ['intrus', 'intrus', 'la-bombe', 'de-1-a-10'],
      confort,
    );
    await terminerLaSoiree(page);

    await preparerLaSoiree(
      page,
      '2027-01-01T01:15:00+01:00',
      SAINT_SYLVESTRE,
      ['la-bombe'],
      confort,
    );
    await terminerLaSoiree(page);

    await ouvrirLePalmares(page);
    await expect(page.getByRole('heading', { name: 'Le palmarès', level: 1 })).toBeVisible();

    await expect(page.getByTestId('date-soiree')).toHaveText([
      'vendredi 1er janvier 2027',
      'jeudi 24 décembre 2026',
    ]);
    const [saintSylvestre, noel] = await page.getByTestId('soiree-archivee').all();
    await expect(saintSylvestre.getByTestId('parties-soiree')).toHaveText('1 partie à La bombe');
    await expect(saintSylvestre.getByTestId('ligne-podium-soiree')).toHaveText([
      /^1Jean-Baptiste9 points$/,
      /^1Maximilien9 points$/,
      /^3Emmanuelle5 points$/,
    ]);
    await expect(noel.getByTestId('parties-soiree')).toHaveText(
      '4 parties : 2 à L’intrus, 1 à La bombe et 1 à un ancien jeu',
    );
    await expect(noel.getByTestId('ligne-podium-soiree')).toHaveText([
      /^1Marie-Christine14 points$/,
      /^2Maximilien11 points$/,
      /^3Emmanuelle8 points$/,
    ]);
    await expect(page.getByTestId('ligne-victoires')).toHaveText([
      /^1Jean-Baptiste1 soirée gagnée$/,
      /^1Marie-Christine1 soirée gagnée$/,
      /^1Maximilien1 soirée gagnée$/,
    ]);
    await attendreAucunDebordement(page);
    expect(await lignesDesPrenomsVainqueurs(page), 'un prénom passe à la ligne').toEqual([1, 1, 1]);
  });
}

test('« Effacer le palmarès » confirmé le vide et retire son lien de l’accueil', async ({
  page,
}) => {
  await preparerLaSoiree(page, '2026-12-24T23:30:00+01:00', NOEL, ['intrus'], {});
  await terminerLaSoiree(page);

  await ouvrirLePalmares(page);
  await page.getByRole('button', { name: 'Effacer le palmarès' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Effacer le palmarès' }).click();

  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Le classement de la soirée' })).toHaveCount(0);
  await page.goto('./#/palmares');
  await expect(page).toHaveURL(/#\/$/);
});
