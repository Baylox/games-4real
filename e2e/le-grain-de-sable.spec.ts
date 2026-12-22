import { expect, test, type Page } from '@playwright/test';

import { lignesDuClassement } from './classement';

// Une partie compte douze essais ou plus, chacun joué du début à la fin.
test.describe.configure({ timeout: 90_000 });

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David'];

/** Dix joueurs, la plus grande tablée, avec de longs prénoms : tout doit tenir à 360 px. */
const GRANDE_TABLEE = [
  'Marie-Christine',
  'Maximilien',
  'Jean-Baptiste',
  'Anne-Charlotte',
  'Bartholomé',
  'Emmanuelle',
  'Pierre-Antoine',
  'Clémentine',
  'Sébastien',
  'Marguerite',
];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

/** De quoi laisser l'écran se dessiner, l'horloge de la page étant arrêtée. */
const UN_RIEN = 60;

/** L'essai dure jusqu'à 3 secondes après la cible, quoi qu'il arrive. */
const APRES_LA_CIBLE = 3_000;

const CIBLES = [8_000, 12_000, 16_000];

const titre = (page: Page) => page.getByRole('heading', { level: 1 });

const lisible = (texte: string): string => texte.replace(/\s+/g, ' ').trim();

/** Le texte de chaque élément, ses morceaux séparés d'une espace. */
async function textes(page: Page, testId: string): Promise<string[]> {
  return page.getByTestId(testId).evaluateAll((elements) =>
    elements.map((element) =>
      Array.from(element.querySelectorAll('span:not(:has(span))'))
        .map((morceau) => (morceau.textContent ?? '').replace(/\s+/g, ' ').trim())
        .filter((morceau) => morceau !== '')
        .join(' | '),
    ),
  );
}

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

async function avancer(page: Page, millisecondes: number): Promise<void> {
  await page.clock.runFor(millisecondes);
}

/** Touche un bouton, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string | RegExp): Promise<void> {
  await avancer(page, UN_INSTANT);
  await page.getByRole('button', { name: libelle, exact: typeof libelle === 'string' }).click();
  await avancer(page, UN_RIEN);
}

/** Ce qu'on vérifie à l'arrivée de chaque écran, dans les scénarios à 360 px. */
type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

/** Lit la carte secrète, doigt appuyé, puis la relâche. */
async function lireLeSecret(
  page: Page,
  nom = '',
  verifier: Verification = rienAVerifier,
): Promise<string> {
  await expect(page.getByTestId('secret')).toHaveCount(0);
  const appui = page.getByTestId('bouton-lecture');
  await appui.dispatchEvent('pointerdown');
  await avancer(page, UN_RIEN);
  const secret = lisible(await page.getByTestId('secret').innerText());
  await verifier(nom);
  await appui.dispatchEvent('pointerup');
  await avancer(page, UN_RIEN);
  await expect(page.getByTestId('secret')).toHaveCount(0);
  return secret;
}

/** Arrête l'horloge de la page : le temps n'avance plus qu'à la demande. */
async function arreterLHorloge(page: Page): Promise<void> {
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(maintenant + 1_000);
}

async function lancerUnePartie(page: Page): Promise<void> {
  await arreterLHorloge(page);
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await avancer(page, UN_RIEN);
  await expect(page).toHaveTitle('Partie du Grain de sable – La Veillée');
}

/** Chacun lit son rôle. Rend le prénom du saboteur. */
async function lireLesRoles(
  page: Page,
  prenoms: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<string> {
  const saboteurs: string[] = [];
  for (const [rang, prenom] of prenoms.entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    if ((await lireLeSecret(page, `role-${prenom}`, verifier)) === 'Tu sabotes la partie') {
      saboteurs.push(prenom);
    }
    await toucher(page, rang === prenoms.length - 1 ? 'Commencer la manche' : 'Joueur suivant');
  }
  expect(saboteurs).toHaveLength(1);
  return saboteurs[0];
}

/** Les secondes d'un écart affiché : « 0,5 s » vaut 500 ms. */
const enMillisecondes = (ecart: string): number =>
  Number(ecart.replace(',', '.').replace(/\s*s$/, '')) * 1_000;

/**
 * L'essai d'un joueur, jusqu'au passage du téléphone. `ecart` : celui qu'il doit lire ; `null`
 * pour qui laisse filer le chrono sans toucher « Stop ».
 */
async function jouerUnEssai(
  page: Page,
  prenom: string,
  manche: number,
  ecart: string | null,
  suite: string,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  const cible = CIBLES[manche - 1];
  await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
  await expect(page.getByTestId('question')).toHaveText(/^Qui de nous .+\?$/);
  await verifier(`passage-${prenom}`);
  await toucher(page, 'C’est moi');
  await verifier(`essai-${prenom}`);
  await toucher(page, 'Partir');
  await expect(page.getByTestId('cadran')).toHaveText(/^0,\d\d\u00a0s$/);
  await verifier(`chrono-${prenom}`);
  let ecoule = UN_RIEN;
  if (ecart !== null) {
    const stop = cible - enMillisecondes(ecart);
    await avancer(page, stop - ecoule);
    const allure = (): Promise<string> =>
      page.getByTestId('bouton-stop').evaluate((bouton) => {
        const { opacity, backgroundColor, color } = getComputedStyle(bouton);
        return [opacity, backgroundColor, color].join(' ');
      });
    const avant = await allure();
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await avancer(page, UN_RIEN);
    ecoule = stop + UN_RIEN;
    // De loin, rien ne dit que « Stop » a été touché.
    expect(await allure()).toBe(avant);
    await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeDisabled();
  }
  // Rien ne bouge avant la fin de l'essai, la même pour tous.
  await avancer(page, cible + APRES_LA_CIBLE - 100 - ecoule);
  await expect(page.getByTestId('cadran')).toHaveText('Chrono caché');
  await verifier(`cache-${prenom}`);
  await avancer(page, 200);
  await expect(titre(page)).toHaveText(`À toi, ${prenom}`);
  expect(await lireLeSecret(page, `ecart-${prenom}`, verifier)).toBe(ecart ?? '3 s');
  await toucher(page, suite);
}

/** Les essais d'une manche, dans l'ordre de la tablée. */
async function jouerLesEssais(
  page: Page,
  prenoms: readonly string[],
  manche: number,
  ecartDe: (prenom: string) => string | null,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  for (const [rang, prenom] of prenoms.entries()) {
    const suite = rang === prenoms.length - 1 ? 'Voir la manche' : 'Joueur suivant';
    // Un seul joueur passe toutes les vérifications : les écrans des autres sont les mêmes.
    await jouerUnEssai(
      page,
      prenom,
      manche,
      ecartDe(prenom),
      suite,
      rang === 0 ? verifier : undefined,
    );
  }
}

/** Chacun annonce à son tour, à partir de celui qui commence, puis on compare. */
async function annoncer(
  page: Page,
  prenoms: readonly string[],
  manche: number,
  annonceDe: (prenom: string) => string,
): Promise<void> {
  for (let tour = 0; tour < prenoms.length; tour += 1) {
    const prenom = prenoms[(manche - 1 + tour) % prenoms.length];
    await expect(titre(page)).toHaveText(`${prenom}, quel écart est le tien\u00a0?`);
    await toucher(page, new RegExp(`^${annonceDe(prenom).replace(' ', '\\s')}`));
  }
  await expect(titre(page)).toHaveText('Tout le monde a parlé');
  await toucher(page, 'Comparer');
}

async function voter(
  page: Page,
  prenoms: readonly string[],
  voteDe: (prenom: string) => string,
): Promise<void> {
  for (const prenom of prenoms) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    await expect(page.getByTestId('suspect')).toHaveCount(prenoms.length - 1);
    await toucher(page, voteDe(prenom));
    await toucher(page, `Désigner ${voteDe(prenom)}`);
  }
}

async function commencer(page: Page, prenoms: readonly string[] = PRENOMS): Promise<string> {
  await page.clock.install();
  await inscrireLesJoueurs(page, prenoms);
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Le grain de sable/ }).click();
  await expect(page.getByRole('heading', { name: 'Le grain de sable', level: 1 })).toBeVisible();
  await lancerUnePartie(page);
  return lireLesRoles(page, prenoms);
}

/** Trois manches : le saboteur rate la 1 et la 3 et ment, chaque fois avec le même écart. */
async function jusquAuVote(
  page: Page,
  prenoms: readonly string[],
  saboteur: string,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  const [distrait] = prenoms.filter((prenom) => prenom !== saboteur);
  for (const manche of [1, 2, 3]) {
    const ecartDe = (prenom: string): string | null => {
      if (prenom === saboteur) {
        return manche === 2 ? '0,5 s' : null;
      }
      return prenom === distrait && manche === 2 ? '2 s' : '0,5 s';
    };
    const uneFois = manche === 1 ? verifier : rienAVerifier;
    await jouerLesEssais(page, prenoms, manche, ecartDe, uneFois);
    await uneFois('annonces');
    await annoncer(page, prenoms, manche, (prenom) =>
      prenom === saboteur ? '0,5 s' : (ecartDe(prenom) ?? '3 s'),
    );
    await uneFois('bilan');
    await toucher(page, manche === 3 ? 'Passer au débat' : 'Manche suivante');
  }
  await expect(titre(page)).toHaveText('Qui sabote\u00a0?');
  await expect(page.getByTestId('manche-du-debat')).toHaveCount(3);
  await verifier('debat');
  await toucher(page, 'Passer au vote');
}

test('le saboteur rate deux manches, ment, et s’échappe à égalité de voix', async ({ page }) => {
  const saboteur = await commencer(page);
  const loyaux = PRENOMS.filter((prenom) => prenom !== saboteur);
  await jusquAuVote(page, PRENOMS, saboteur);

  // Deux voix chacun : à égalité, le saboteur s'échappe.
  const [accuse] = loyaux;
  await voter(page, PRENOMS, (prenom) =>
    prenom === saboteur || prenom === loyaux[1] ? accuse : saboteur,
  );
  await expect(page.getByTestId('titre-fin')).toHaveText(`${saboteur} s’échappe et gagne`);
  await expect(page.getByTestId('texte-fin')).toHaveText(
    `${saboteur} sabotait la partie\u00a0: 2\u00a0grains de sable posés, et 2\u00a0voix ne suffisent pas.`,
  );
  const devoiles = await textes(page, 'joueur-devoile');
  expect(devoiles[PRENOMS.indexOf(saboteur)]).toBe(
    `${saboteur} | 2 voix | 3 s (annoncé 0,5 s) · 0,5 s · 3 s (annoncé 0,5 s)`,
  );
  expect(devoiles[PRENOMS.indexOf(accuse)]).toBe(`${accuse} | 2 voix | 0,5 s · 2 s · 0,5 s`);

  // Aucun point au classement de la soirée, et la partie finie ne se reprend pas.
  await page.clock.resume();
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toHaveText(`${saboteur} s’échappe et gagne`);
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Retour à l’accueil' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual([]);
  await expect(page.getByText(/est en cours/)).toHaveCount(0);

  // « Rejouer » depuis l'accueil relance une partie avec les mêmes joueurs.
  await page.getByRole('link', { name: 'Rejouer au Grain de sable' }).click();
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
});

test('le saboteur est démasqué : la table gagne', async ({ page }) => {
  const saboteur = await commencer(page);
  const loyaux = PRENOMS.filter((prenom) => prenom !== saboteur);
  await jusquAuVote(page, PRENOMS, saboteur);
  await voter(page, PRENOMS, (prenom) => (prenom === saboteur ? loyaux[0] : saboteur));

  await expect(page.getByTestId('titre-fin')).toHaveText('La table gagne');
  await expect(page.getByTestId('texte-fin')).toHaveText(
    `${saboteur} sabotait la partie\u00a0: 3\u00a0voix, plus que tout autre joueur.`,
  );
  await toucher(page, 'Rejouer');
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('secret')).toHaveCount(0);
});

test('deux manches propres : la table gagne sans annonces ni vote', async ({ page }) => {
  const saboteur = await commencer(page);
  await jouerLesEssais(page, PRENOMS, 1, (prenom) => (prenom === saboteur ? '1,5 s' : '0 s'));
  await expect(page.getByTestId('titre-bilan')).toHaveText('Manche propre');
  expect(await textes(page, 'ligne-bilan')).toEqual([
    '0 s | 3 sur la liste',
    '1,5 s | 1 sur la liste',
  ]);
  await toucher(page, 'Manche suivante');
  await jouerLesEssais(page, PRENOMS, 2, () => '0,5 s');
  await expect(page.getByTestId('texte-bilan')).toContainText('la table a gagné');
  await toucher(page, 'Voir le résultat');

  await expect(page.getByTestId('titre-fin')).toHaveText('La table gagne');
  await expect(page.getByTestId('texte-fin')).toContainText(`${saboteur}, qui sabotait la partie`);
  await expect(page.getByText('voix')).toHaveCount(0);
});

test('un rechargement ne révèle rien, coupe l’essai avant « Stop » et garde l’écart après', async ({
  page,
}) => {
  const recharger = async (): Promise<void> => {
    await page.clock.resume();
    await page.reload();
    await expect(titre(page)).toBeVisible();
    await expect(page.getByTestId('secret')).toHaveCount(0);
    await arreterLHorloge(page);
  };

  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await page.goto('./#/le-grain-de-sable');
  await expect(titre(page)).toHaveText('Le grain de sable');
  await lancerUnePartie(page);
  await lireLeSecret(page);
  await recharger();
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await lireLesRoles(page, PRENOMS);

  // Coupé avant « Stop » : l'essai recommence, et l'écran le dit.
  await toucher(page, 'C’est moi');
  await toucher(page, 'Partir');
  await avancer(page, 5_000);
  await recharger();
  await expect(titre(page)).toHaveText('À toi, Alice');
  await expect(page.getByTestId('essai-interrompu')).toContainText('il est annulé');

  // Coupé après « Stop » : l'écart est gardé.
  await toucher(page, 'Partir');
  await avancer(page, 7_500 - UN_RIEN);
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await recharger();
  expect(await lireLeSecret(page)).toBe('0,5 s');
  await toucher(page, 'Joueur suivant');

  // L'accueil propose de reprendre, et chaque écran commun se retrouve tel quel.
  await page.clock.resume();
  await page.goto('./');
  await expect(page.getByText('Une partie du Grain de sable est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await arreterLHorloge(page);
  for (const [prenom, ecart, suite] of [
    ['Bruno', '1 s', 'Joueur suivant'],
    ['Chloé', '2 s', 'Joueur suivant'],
    ['David', null, 'Voir la manche'],
  ] as const) {
    await jouerUnEssai(page, prenom, 1, ecart, suite);
  }
  await toucher(page, /^3\ss/);
  await recharger();
  await expect(titre(page)).toHaveText('Bruno, quel écart est le tien\u00a0?');
  expect(await textes(page, 'ecart-de-la-liste')).toEqual([
    '0,5 s | 1 sur la liste',
    '1 s | 1 sur la liste',
    '2 s | 1 sur la liste',
    '3 s | 1 sur la liste | Alice',
  ]);
});

test.describe('sur un téléphone de 360 × 740, à dix ou cinq joueurs aux longs prénoms', () => {
  const LARGEUR = 360;
  const HAUTEUR = 740;
  test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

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

  interface Defauts {
    readonly motsCoupes: string[];
    readonly horsEcran: string[];
    readonly horsDeLeurBoite: string[];
  }

  /**
   * Passe en revue tous les textes visibles. Un mot ne peut passer à la ligne qu'à une espace ou
   * après un trait d'union ; une espace insécable ne sépare pas. Un texte reste dans sa boîte.
   */
  function defautsDeMiseEnPage(page: Page): Promise<Defauts> {
    return page.evaluate((largeur) => {
      const motsCoupes: string[] = [];
      const horsEcran: string[] = [];
      const horsDeLeurBoite: string[] = [];
      const parcours = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
        const parent = noeud.parentElement;
        const texte = noeud.textContent ?? '';
        if (parent === null || texte.trim() === '' || !parent.checkVisibility()) {
          continue;
        }
        if (parent.closest('.visuellement-cache, dialog:not([open]), script, style') !== null) {
          continue;
        }
        const boite = parent.getBoundingClientRect();
        const segment = /[^ \t\r\n-]+-?/g;
        for (let mot = segment.exec(texte); mot !== null; mot = segment.exec(texte)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, mot.index);
          etendue.setEnd(noeud, mot.index + mot[0].length);
          const rectangles = Array.from(etendue.getClientRects()).filter((r) => r.width > 0);
          const lignes = new Set(rectangles.map((rectangle) => Math.round(rectangle.top)));
          if (lignes.size > 1) {
            motsCoupes.push(mot[0]);
          }
          if (rectangles.some((r) => r.left < -0.5 || r.right > largeur + 0.5)) {
            horsEcran.push(mot[0]);
          }
          if (rectangles.some((r) => r.left < boite.left - 1 || r.right > boite.right + 1)) {
            horsDeLeurBoite.push(mot[0]);
          }
        }
      }
      return { motsCoupes, horsEcran, horsDeLeurBoite };
    }, LARGEUR);
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : chaque écran s’ouvre en haut, sans rien qui dépasse`, async ({
      page,
    }, info) => {
      test.setTimeout(180_000);
      await page.clock.install();
      // Le cas le plus chargé, dix joueurs en grand texte ; cinq suffisent aux deux autres.
      const tablee = mode === 'grand-texte' ? GRANDE_TABLEE : GRANDE_TABLEE.slice(0, 5);
      await inscrireLesJoueurs(page, tablee);
      await choisirLeMode(page, mode);
      await page.goto('./#/le-grain-de-sable');
      await expect(titre(page)).toHaveText('Le grain de sable');

      let animations = 0;
      const verifier: Verification = async (nom) => {
        const secret = nom.startsWith('role-') || nom.startsWith('ecart-');
        if (!nom.startsWith('cache-')) {
          expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
          nom,
        ).toBeLessThanOrEqual(0);
        expect(await defautsDeMiseEnPage(page), nom).toEqual({
          motsCoupes: [],
          horsEcran: [],
          horsDeLeurBoite: [],
        });
        if (nom.startsWith('passage-')) {
          await expect(page.getByTestId('question')).toBeInViewport({ ratio: 1 });
        }
        // Les boutons qu'on touche sans regarder sont à l'écran dès l'arrivée.
        if (secret) {
          await expect(page.getByTestId('bouton-lecture')).toBeInViewport({ ratio: 1 });
        }
        if (nom.startsWith('chrono-') || nom.startsWith('cache-')) {
          await expect(page.getByTestId('bouton-stop')).toBeInViewport({ ratio: 1 });
        }
        if (nom.startsWith('cache-')) {
          animations += await page.evaluate(
            () => document.getAnimations().filter((a) => a.playState === 'running').length,
          );
        }
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`), fullPage: !secret });
        // On quitte l'écran depuis tout en bas : le suivant doit repartir du haut. Pendant un
        // essai ou une lecture, on reste en place : les boutons restent sous le pouce.
        if (!secret && !/^(essai|chrono|cache)-/.test(nom)) {
          await page.evaluate(() =>
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
          );
        }
      };

      await verifier('configuration');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.getByText('Les règles du jeu').click();
      // Tout déplié : les détails et l'exemple compris.
      await page.locator('app-regles details').evaluateAll((volets) => {
        volets.forEach((volet) => ((volet as HTMLDetailsElement).open = true));
      });
      await verifier('regles');
      await lancerUnePartie(page);
      const saboteur = await lireLesRoles(page, tablee, verifier);
      await jusquAuVote(page, tablee, saboteur, verifier);
      await verifier('vote');
      const loyaux = tablee.filter((prenom) => prenom !== saboteur);
      await voter(page, tablee, (prenom) => (prenom === saboteur ? loyaux[0] : saboteur));
      await expect(page.getByTestId('titre-fin')).toHaveText('La table gagne');
      await verifier('fin');
      expect(animations).toBe(0);
    });
  }
});
