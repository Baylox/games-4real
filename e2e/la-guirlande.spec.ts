import { expect, test, type Page } from '@playwright/test';

const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Maximilien', 'Jean-Baptiste'];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

/** Plus que le temps pendant lequel la papillote accrochée reste allumée. */
const APRES_ACCROCHAGE = 1_500;

type Couleur = 'rouge' | 'vert' | 'or' | 'bleu' | 'violet' | 'orange';

const NOMS: Readonly<Record<Couleur, string>> = {
  rouge: 'Papillote rouge',
  vert: 'Papillote verte',
  or: 'Papillote or',
  bleu: 'Papillote bleue',
  violet: 'Papillote violette',
  orange: 'Papillote orange',
};

const titre = (page: Page) => page.getByRole('heading', { level: 1 });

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

async function ouvrirLaGuirlande(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^La guirlande/ }).click();
  await expect(page.getByRole('heading', { name: 'La guirlande', level: 1 })).toBeVisible();
}

async function lancerUnePartie(page: Page, manches: 3 | 5): Promise<void> {
  await page.getByLabel(`${manches} manches`).check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de La guirlande – Papillotes');
}

/** Touche un bouton de la zone du pouce, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: libelle, exact: true }).click();
}

/** Ce qu'on vérifie à l'arrivée de chaque écran, dans les scénarios à 360 px. */
type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

/**
 * Le tour d'un joueur : on lui passe le téléphone, il touche « C’est moi », puis chaque papillote.
 * Chacune s'illumine en grand. La dernière est accrochée au bout de la guirlande, sauf si
 * `seTrompe` : elle est alors fausse.
 */
async function jouerUnTour(
  page: Page,
  prenom: string,
  couleurs: readonly Couleur[],
  verifier: Verification = rienAVerifier,
  seTrompe = false,
): Promise<void> {
  await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
  await expect(page.getByTestId('papillote-a-toucher')).toHaveCount(0);
  await verifier(`passage-${prenom}`);
  await toucher(page, 'C’est moi');
  await expect(titre(page)).toHaveText(`À toi, ${prenom} !`);
  await expect(page.getByTestId('eclat')).toHaveCount(0);
  await verifier(`jeu-${prenom}`);
  await page.clock.fastForward(UN_INSTANT);
  for (const [rang, couleur] of couleurs.entries()) {
    await page.getByRole('button', { name: NOMS[couleur], exact: true }).click();
    if (seTrompe && rang === couleurs.length - 1) {
      return;
    }
    await expect(page.getByTestId('eclat')).toHaveAttribute('data-couleur', couleur);
    if (rang === 0) {
      await verifier(`eclat-${prenom}`);
    }
  }
  // La papillote accrochée reste allumée un instant, puis le téléphone passe.
  await page.clock.fastForward(APRES_ACCROCHAGE);
}

/** Le joueur rejoue les premières papillotes, puis touche la dernière, fausse. */
async function seTromper(page: Page, prenom: string, couleurs: readonly Couleur[]): Promise<void> {
  await jouerUnTour(page, prenom, couleurs, rienAVerifier, true);
}

/** Le joueur se trompe : il quitte la manche, le téléphone montre la bonne guirlande. */
async function constaterLErreur(
  page: Page,
  prenom: string,
  bonne: readonly Couleur[],
  texte: string,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await expect(titre(page)).toHaveText(`Raté, ${prenom} !`);
  await expect(page.getByTestId('texte-erreur')).toHaveText(texte);
  const guirlande = page.getByTestId('papillote-guirlande');
  await expect(guirlande).toHaveCount(bonne.length);
  expect(await guirlande.evaluateAll((p) => p.map((e) => e.getAttribute('data-couleur')))).toEqual(
    bonne,
  );
  await verifier(`erreur-${prenom}`);
}

async function lignesDuClassement(page: Page): Promise<string[]> {
  return page
    .getByTestId('ligne-classement')
    .evaluateAll((lignes) => lignes.map((ligne) => (ligne.textContent ?? '').replace(/\s+/g, '')));
}

/** La manche de l'exemple des règles, jusqu'au bilan : Bruno reste le dernier en lice. */
async function jouerLaMancheDeLExemple(
  page: Page,
  [alice, bruno, chloe]: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await jouerUnTour(page, alice, ['rouge'], verifier);
  await jouerUnTour(page, bruno, ['rouge', 'vert'], verifier);
  await jouerUnTour(page, chloe, ['rouge', 'vert', 'or'], verifier);
  await seTromper(page, alice, ['rouge', 'or']);
  await constaterLErreur(
    page,
    alice,
    ['rouge', 'vert', 'or'],
    `La 2e papillote était verte, pas or. ${alice} quitte la manche.`,
    verifier,
  );
  await expect(page.getByTestId('suite-erreur')).toHaveText(`${bruno} reprend la même guirlande.`);
  await toucher(page, 'Joueur suivant');
  await jouerUnTour(page, bruno, ['rouge', 'vert', 'or', 'bleu']);
  await seTromper(page, chloe, ['rouge', 'vert', 'bleu']);
  await constaterLErreur(
    page,
    chloe,
    ['rouge', 'vert', 'or', 'bleu'],
    `La 3e papillote était or, pas bleue. ${chloe} quitte la manche.`,
  );
  await toucher(page, 'Fin de la manche');
  await expect(titre(page)).toHaveText(`${bruno} remporte la manche`);
  await verifier('bilan');
}

test('partie complète de 3 manches à 3 joueurs : éliminations, dernier en lice, fin', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await expect(page.getByTestId('regles')).toContainText(
    'Chacun rejoue de mémoire la guirlande de papillotes, puis en ajoute une',
  );
  await expect(page.getByTestId('exemple')).toContainText('Alice est éliminée de la manche.');
  await expect(page.getByLabel('3 manches')).toBeChecked();
  await lancerUnePartie(page, 3);

  // Manche 1, ouverte par Alice : l'exemple des règles.
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  await jouerLaMancheDeLExemple(page, PRENOMS);
  const lignes = page.getByTestId('points-joueur');
  await expect(lignes.nth(0)).toContainText('+1 point');
  await expect(lignes.nth(1)).toContainText('+7 points');
  await expect(lignes.nth(2)).toContainText('+4 points');
  await expect(page.getByTestId('suite-bilan')).toHaveText('Bruno ouvre la manche suivante.');
  await toucher(page, 'Manche suivante');

  // Manche 2, ouverte par Bruno : Alice puis Chloé se trompent.
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  await jouerUnTour(page, 'Bruno', ['violet']);
  await jouerUnTour(page, 'Chloé', ['violet', 'orange']);
  await seTromper(page, 'Alice', ['rouge']);
  await constaterLErreur(
    page,
    'Alice',
    ['violet', 'orange'],
    'La 1re papillote était violette, pas rouge. Alice quitte la manche.',
  );
  await toucher(page, 'Joueur suivant');
  await jouerUnTour(page, 'Bruno', ['violet', 'orange', 'or']);
  await seTromper(page, 'Chloé', ['orange']);
  await constaterLErreur(
    page,
    'Chloé',
    ['violet', 'orange', 'or'],
    'La 1re papillote était violette, pas orange. Chloé quitte la manche.',
  );
  await toucher(page, 'Fin de la manche');
  await expect(titre(page)).toHaveText('Bruno remporte la manche');
  await toucher(page, 'Manche suivante');

  // Manche 3, ouverte par Chloé : les deux autres se trompent d'emblée.
  await expect(page.getByTestId('manche')).toHaveText('Manche 3 sur 3');
  await jouerUnTour(page, 'Chloé', ['vert']);
  await seTromper(page, 'Alice', ['bleu']);
  await toucher(page, 'Joueur suivant');
  await seTromper(page, 'Bruno', ['or']);
  await toucher(page, 'Fin de la manche');
  await expect(titre(page)).toHaveText('Chloé remporte la manche');
  await expect(page.getByTestId('suite-bilan')).toHaveText('C’était la dernière manche.');
  await toucher(page, 'Voir les résultats');

  // Alice 1, Bruno 7 + 5, Chloé 4 + 1 + 3.
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne la partie');
  const resultats = page.getByTestId('resultat-joueur');
  await expect(resultats.nth(0)).toContainText('Bruno');
  await expect(resultats.nth(0)).toContainText('+12 points');
  await expect(resultats.nth(1)).toContainText('Chloé');
  await expect(resultats.nth(1)).toContainText('+8 points');
  await expect(resultats.nth(2)).toContainText('Alice');
  await expect(resultats.nth(2)).toContainText('+1 point');
  const classement = await lignesDuClassement(page);
  expect(classement).toHaveLength(3);

  // Recharger l'écran de fin ne redonne pas les points.
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual(classement);

  // Rejouer repart avec les mêmes joueurs, sans toucher au classement.
  await toucher(page, 'Rejouer');
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'Papillotes', level: 1 })).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual(classement);
});

test('la partie reprend à la même papillote après un rechargement, et depuis l’accueil', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await lancerUnePartie(page, 3);
  await jouerUnTour(page, 'Alice', ['rouge']);
  await jouerUnTour(page, 'Bruno', ['rouge', 'vert']);
  await expect(titre(page)).toHaveText('Passe le téléphone à Chloé');
  await toucher(page, 'C’est moi');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Papillote rouge', exact: true }).click();
  await expect(page.getByTestId('consigne-jeu')).toHaveText(
    'Rejoue la guirlande de mémoire, papillote 2 sur 2.',
  );

  await page.reload();
  await expect(titre(page)).toHaveText('À toi, Chloé !');
  await expect(page.getByTestId('consigne-jeu')).toHaveText(
    'Rejoue la guirlande de mémoire, papillote 2 sur 2.',
  );

  await page.goto('./');
  await expect(page.getByText('Une partie de La guirlande est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText('À toi, Chloé !');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Papillote verte', exact: true }).click();
  await page.getByRole('button', { name: 'Papillote bleue', exact: true }).click();
  await page.clock.fastForward(APRES_ACCROCHAGE);
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await jouerUnTour(page, 'Alice', ['rouge', 'vert', 'bleu', 'or']);
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms', () => {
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

  interface Papillote {
    readonly haut: number;
    readonly bas: number;
    readonly gauche: number;
    readonly droite: number;
    readonly symbole: string;
    readonly nom: string;
    readonly contraste: number;
  }

  /** Les six papillotes à toucher : place, symbole, nom écrit, et contraste du nom sur son fond. */
  function papillotesATouchers(page: Page): Promise<Papillote[]> {
    return page.getByTestId('papillote-a-toucher').evaluateAll((boutons) => {
      const canaux = (couleur: string): number[] =>
        (couleur.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const luminance = (couleur: string): number => {
        const [r, v, b] = canaux(couleur).map((canal) => {
          const c = canal / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * v + 0.0722 * b;
      };
      return boutons.map((bouton) => {
        const cadre = bouton.getBoundingClientRect();
        const nom = bouton.querySelector('.jeu__nom') ?? bouton;
        const texte = luminance(getComputedStyle(nom).color);
        const fond = luminance(getComputedStyle(bouton).backgroundColor);
        return {
          haut: cadre.top,
          bas: cadre.bottom,
          gauche: cadre.left,
          droite: cadre.right,
          symbole: bouton.querySelector('svg')?.getAttribute('data-symbole') ?? '',
          nom: (nom.textContent ?? '').trim(),
          contraste: (Math.max(texte, fond) + 0.05) / (Math.min(texte, fond) + 0.05),
        };
      });
    });
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : la grille des papillotes tient à l’écran, rien ne dépasse`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLeMode(page, mode);
      await page.goto('./#/la-guirlande');
      await expect(page.getByRole('heading', { name: 'La guirlande', level: 1 })).toBeVisible();

      let hautsDeLaGrille: number[] = [];
      const verifier: Verification = async (nom) => {
        // Chaque nouvel écran s'ouvre en haut de page, même quitté tout en bas.
        expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
        await page.evaluate(() =>
          Promise.all(
            document
              .getAnimations()
              .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
              .map((animation) => animation.finished.catch(() => undefined)),
          ),
        );
        await expect
          .poll(() =>
            page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
          )
          .toBeLessThanOrEqual(0);
        expect(await defautsDeMiseEnPage(page), nom).toEqual({
          motsCoupes: [],
          horsEcran: [],
          horsDeLeurBoite: [],
        });
        if (nom.startsWith('jeu-') || nom.startsWith('eclat-')) {
          const papillotes = await papillotesATouchers(page);
          expect(papillotes).toHaveLength(6);
          // L'éclat de la papillote touchée ne fait pas bouger la grille sous le doigt.
          const hauts = papillotes.map((papillote) => papillote.haut);
          if (nom.startsWith('eclat-')) {
            expect(hauts, nom).toEqual(hautsDeLaGrille);
          }
          hautsDeLaGrille = hauts;
          // Toute la grille est à l'écran sans défilement : en haut de page, rien ne sort.
          for (const papillote of papillotes) {
            expect(papillote.haut, `${nom} ${papillote.nom}`).toBeGreaterThanOrEqual(0);
            expect(papillote.bas, `${nom} ${papillote.nom}`).toBeLessThanOrEqual(HAUTEUR);
            expect(papillote.gauche).toBeGreaterThanOrEqual(0);
            expect(papillote.droite).toBeLessThanOrEqual(LARGEUR);
            // De grandes cibles pour le doigt.
            expect(papillote.bas - papillote.haut).toBeGreaterThanOrEqual(64);
            expect(papillote.droite - papillote.gauche).toBeGreaterThanOrEqual(80);
          }
          // Bien espacées : aucune ne touche sa voisine.
          for (const [rang, papillote] of papillotes.entries()) {
            for (const autre of papillotes.slice(rang + 1)) {
              const ecartX = Math.max(
                autre.gauche - papillote.droite,
                papillote.gauche - autre.droite,
              );
              const ecartY = Math.max(autre.haut - papillote.bas, papillote.haut - autre.bas);
              expect(Math.max(ecartX, ecartY)).toBeGreaterThanOrEqual(8);
            }
          }
          // Reconnaissables sans la couleur : six symboles et six noms différents.
          expect(new Set(papillotes.map((p) => p.symbole)).size).toBe(6);
          expect(new Set(papillotes.map((p) => p.nom)).size).toBe(6);
          for (const papillote of papillotes) {
            expect(papillote.contraste, papillote.nom).toBeGreaterThanOrEqual(
              mode === 'fort-contraste' ? 7 : 4.5,
            );
          }
        }
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`) });
        // Puis on quitte l'écran depuis tout en bas : le suivant doit repartir du haut. Le tour
        // d'un joueur reste en haut : on y touche encore des papillotes.
        if (!nom.startsWith('jeu-')) {
          await page.evaluate(() =>
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
          );
        }
      };

      await verifier('configuration');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await lancerUnePartie(page, 3);
      await jouerLaMancheDeLExemple(page, PRENOMS_LONGS, verifier);
      await toucher(page, 'Manche suivante');
      for (const [rang, manche] of [2, 3].entries()) {
        await jouerUnTour(page, PRENOMS_LONGS[rang + 1], ['rouge']);
        await seTromper(page, PRENOMS_LONGS[(rang + 2) % 3], ['vert']);
        await toucher(page, 'Joueur suivant');
        await seTromper(page, PRENOMS_LONGS[(rang + 3) % 3], ['vert']);
        await toucher(page, 'Fin de la manche');
        await toucher(page, manche === 3 ? 'Voir les résultats' : 'Manche suivante');
      }
      await expect(page.getByTestId('titre-fin')).toBeVisible();
      await verifier('fin');
    });
  }
});
