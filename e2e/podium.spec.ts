import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

const LARGEUR_ECRAN = 360;
const PREFIXE = 'games-4real:v1:';

type Points = readonly (readonly [prenom: string, points: number])[];

interface Confort {
  readonly grandTexte?: boolean;
  readonly fortContraste?: boolean;
  readonly lectureFacile?: boolean;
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
      ecrire('preferences:lecture-facile', confort.lectureFacile === true);
    },
    { prefixe: PREFIXE, points, confort },
  );
  await page.reload();
}

async function terminerLaSoiree(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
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
  ['en lecture facile', { lectureFacile: true }],
  ['en lecture facile et grand texte', { lectureFacile: true, grandTexte: true }],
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

/** Les deux derniers à égalité, avec de longs prénoms. */
const SOIREE_AUX_DERNIERS_EX_AEQUO: Points = [
  ['Marie-Christine', 14],
  ['Maximilien', 5],
  ['Emmanuelle', 5],
];

/** La carte du gage telle qu'elle est posée : ses bords, la taille de son texte, son contraste. */
function mesurerLaCarteDuGage(page: Page): Promise<{
  gauche: number;
  droite: number;
  largeurUtile: number;
  largeurDuContenu: number;
  tailleDuTexte: number;
  contraste: number;
}> {
  return page.getByTestId('carte-gage').evaluate((carte) => {
    const texte = carte.querySelector<HTMLElement>('[data-testid="texte-gage"]');
    if (texte === null) {
      throw new Error('Texte du gage introuvable');
    }
    const luminance = (couleur: string): number => {
      const [rouge, vert, bleu] = (couleur.match(/[\d.]+/g) ?? []).slice(0, 3).map((valeur) => {
        const canal = Number(valeur) / 255;
        return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * rouge + 0.7152 * vert + 0.0722 * bleu;
    };
    const encre = luminance(getComputedStyle(texte).color);
    const papier = luminance(getComputedStyle(carte).backgroundColor);
    const cadre = carte.getBoundingClientRect();
    return {
      gauche: cadre.left,
      droite: cadre.right,
      largeurUtile: texte.clientWidth,
      largeurDuContenu: texte.scrollWidth,
      tailleDuTexte: Number.parseFloat(getComputedStyle(texte).fontSize),
      contraste: (Math.max(encre, papier) + 0.05) / (Math.min(encre, papier) + 0.05),
    };
  });
}

/** La carte reste dans l'écran, son texte ne déborde pas, il est gros et bien contrasté. */
async function attendreUneCarteLisible(page: Page, gage: string): Promise<void> {
  const carte = await mesurerLaCarteDuGage(page);
  expect(carte.gauche, `« ${gage} » dépasse à gauche`).toBeGreaterThanOrEqual(0);
  expect(carte.droite, `« ${gage} » dépasse à droite`).toBeLessThanOrEqual(LARGEUR_ECRAN);
  expect(carte.largeurDuContenu, `« ${gage} » déborde de sa carte`).toBeLessThanOrEqual(
    carte.largeurUtile,
  );
  expect(carte.tailleDuTexte).toBeGreaterThanOrEqual(21);
  expect(carte.contraste).toBeGreaterThanOrEqual(7);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
    `« ${gage} » élargit la page`,
  ).toBeLessThanOrEqual(0);
}

/** Texte aligné à gauche, ni en italique ni en capitales : la règle « Lecture facile ». */
async function attendreUnTexteSansStyleInterdit(page: Page, testId: string): Promise<void> {
  const style = await page.getByTestId(testId).evaluate((element) => {
    const calcule = getComputedStyle(element);
    return {
      alignement: calcule.textAlign,
      italique: calcule.fontStyle,
      casse: calcule.textTransform,
    };
  });
  expect(style.alignement, `${testId} est centré`).not.toBe('center');
  expect(style.italique, `${testId} est en italique`).not.toBe('italic');
  expect(style.casse, `${testId} est en capitales`).not.toBe('uppercase');
}

for (const [nom, confort] of MODES) {
  test(`à 360 px ${nom}, chaque gage du dernier tient dans sa carte`, async ({ page }) => {
    await ouvrirAccueilApresLaSoiree(page, SOIREE, confort);
    await terminerLaSoiree(page);
    await expect(page.getByTestId('carte-gage')).toHaveCount(0);

    await page.getByRole('button', { name: 'Tirer un gage pour Chloé' }).click();

    await expect(page.getByTestId('titre-gage')).toHaveText('Le gage de Chloé');
    const autreGage = page.getByRole('button', { name: 'Un autre gage' });
    const sortis: string[] = [];
    for (;;) {
      const gage = (await page.getByTestId('texte-gage').textContent())?.trim() ?? '';
      expect(gage).not.toBe('');
      expect(sortis, `« ${gage} » sort deux fois`).not.toContain(gage);
      sortis.push(gage);
      await attendreUneCarteLisible(page, gage);
      await attendreUnTexteSansStyleInterdit(page, 'titre-gage');
      await attendreUnTexteSansStyleInterdit(page, 'texte-gage');
      if ((await autreGage.count()) === 0) {
        break;
      }
      await autreGage.click();
      await expect(page.getByTestId('texte-gage')).not.toHaveText(gage);
    }

    expect(sortis.length).toBeGreaterThanOrEqual(40);
    await expect(page.getByTestId('gages-epuises')).toBeVisible();
    await attendreUnTexteSansStyleInterdit(page, 'gages-epuises');
    await attendreAucunDebordement(page);
  });
}

test('à 360 px en grand texte, le gage des derniers ex æquo porte leurs longs prénoms', async ({
  page,
}) => {
  await ouvrirAccueilApresLaSoiree(page, SOIREE_AUX_DERNIERS_EX_AEQUO, { grandTexte: true });
  await terminerLaSoiree(page);

  const tirage = page.getByRole('button', {
    name: 'Tirer un gage pour les derniers : Emmanuelle et Maximilien',
  });
  await expect(tirage).toBeVisible();
  await attendreAucunDebordement(page);
  await tirage.click();

  await expect(page.getByTestId('titre-gage')).toHaveText(
    'Le gage d’Emmanuelle et Maximilien, chacun son tour',
  );
  await attendreUneCarteLisible(page, 'premier gage');
  await attendreAucunDebordement(page);
});

test('aucun gage n’est proposé quand tout le monde est à égalité', async ({ page }) => {
  await ouvrirAccueilApresLaSoiree(page, [
    ['Marie-Christine', 6],
    ['Maximilien', 6],
    ['Emmanuelle', 6],
  ]);
  await terminerLaSoiree(page);

  await expect(page.getByTestId('marche')).toHaveCount(1);
  await expect(page.getByTestId('gage')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /gage/i })).toHaveCount(0);
});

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
  await expect(
    page.getByRole('heading', { name: 'Le classement de la soirée', level: 1 }),
  ).toBeVisible();
  await expect(page.getByTestId('ligne-classement')).toHaveCount(5);

  await page.getByRole('link', { name: 'Terminer la soirée' }).click();
  await expect(page.getByRole('heading', { name: 'Le podium', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Nouvelle soirée' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nouvelle soirée' }).click();

  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByText('5 joueurs', { exact: true })).toBeVisible();
  // La soirée est archivée : le lien reste, pour le palmarès, mais le classement est vide.
  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
  await expect(page.getByText('Personne n’a encore de points.')).toBeVisible();
  await expect(page.getByTestId('ligne-classement')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Terminer la soirée' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Le palmarès des soirées' })).toBeVisible();

  await page.goto('./#/podium');
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
});

for (const [nom, confort] of MODES) {
  test(`à 360 px ${nom}, la page du classement tient à l’écran avec de longs prénoms`, async ({
    page,
  }) => {
    await ouvrirAccueilApresLaSoiree(page, SOIREE, confort);
    await expect(page.getByTestId('ligne-classement')).toHaveCount(0);
    await page.getByRole('link', { name: 'Le classement de la soirée' }).click();

    await expect(page.getByTestId('ligne-classement')).toHaveCount(5);
    await expect(page.getByRole('button', { name: 'Partager le classement' })).toBeVisible();
    await attendreAucunDebordement(page);
  });
}

test('« Remettre les scores à zéro » vide le classement et retire son lien de l’accueil', async ({
  page,
}) => {
  await ouvrirAccueilApresLaSoiree(page, SOIREE);
  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
  await page.getByRole('button', { name: 'Remettre les scores à zéro' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Remettre les scores à zéro' })
    .click();

  const titre = page.getByRole('heading', { name: 'Le classement de la soirée', level: 1 });
  await expect(titre).toBeFocused();
  await expect(page.getByTestId('ligne-classement')).toHaveCount(0);
  await page.getByRole('link', { name: 'Retour' }).click();
  await expect(page.getByText('5 joueurs', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Le classement de la soirée' })).toHaveCount(0);
});
