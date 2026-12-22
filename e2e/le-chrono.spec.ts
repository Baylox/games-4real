import { expect, test, type Page } from '@playwright/test';

const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Maximilien', 'Jean-Baptiste'];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

/** De quoi laisser l'écran se dessiner, l'horloge de la page étant arrêtée. */
const UN_RIEN = 50;

/** Les chiffres d'un temps affiché : « 1,23 », « 10,00 »… */
const UN_TEMPS = /\d+,\d\d/;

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

async function ouvrirLeChrono(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Le chrono à l’aveugle/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Le chrono à l’aveugle', level: 1 }),
  ).toBeVisible();
}

/**
 * Arrête l'horloge de la page : le temps n'avance plus qu'à la demande, et un essai dure
 * exactement ce que le scénario décide.
 */
async function arreterLHorloge(page: Page): Promise<void> {
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(maintenant + 1_000);
}

async function avancer(page: Page, millisecondes: number): Promise<void> {
  await page.clock.runFor(millisecondes);
}

async function lancerUnePartie(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await avancer(page, UN_RIEN);
  await expect(page).toHaveTitle('Partie du Chrono à l’aveugle – La Veillée');
}

/** Touche un bouton, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  await avancer(page, UN_INSTANT);
  await page.getByRole('button', { name: libelle, exact: true }).click();
  await avancer(page, UN_RIEN);
}

/** Ce qu'on vérifie à l'arrivée de chaque écran, dans les scénarios à 360 px. */
type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

/**
 * L'essai d'un joueur : on lui passe le téléphone, il touche « C’est moi », puis « Partir », et
 * « Stop » exactement `duree` millisecondes plus tard.
 */
async function jouerUnEssai(
  page: Page,
  prenom: string,
  duree: number,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
  await expect(page.getByRole('button', { name: 'Partir' })).toHaveCount(0);
  await verifier(`passage-${prenom}`);
  await toucher(page, 'C’est moi');
  await expect(titre(page)).toHaveText(`À toi, ${prenom}`);
  await verifier(`essai-${prenom}`);
  await avancer(page, UN_INSTANT);
  await page.getByRole('button', { name: 'Partir', exact: true }).click();
  // Le chrono s'affiche, puis se cache au bout de 3 secondes.
  await avancer(page, UN_RIEN);
  await expect(page.getByTestId('cadran')).toHaveText(/^0,0\d\u00a0s$/);
  await verifier(`chrono-visible-${prenom}`);
  if (duree > 3_000) {
    await avancer(page, 3_000);
    await expect(page.getByTestId('cadran')).toHaveText('Chrono caché');
    await verifier(`chrono-cache-${prenom}`);
    await avancer(page, duree - 3_000 - UN_RIEN);
  } else {
    await avancer(page, duree - UN_RIEN);
  }
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await avancer(page, UN_RIEN);
}

async function lignesDuClassement(page: Page): Promise<string[]> {
  return page
    .getByTestId('ligne-classement')
    .evaluateAll((lignes) => lignes.map((ligne) => (ligne.textContent ?? '').replace(/\s+/g, '')));
}

/** Les lignes de la révélation, du plus proche au plus loin, espaces resserrées. */
async function lignesDeLaRevelation(page: Page): Promise<string[]> {
  return page.getByTestId('resultat-manche').evaluateAll((lignes) =>
    lignes.map((ligne) =>
      Array.from(ligne.querySelectorAll('span:not(:has(span))'))
        .map((morceau) => (morceau.textContent ?? '').replace(/\s+/g, ' ').trim())
        .filter((morceau) => morceau !== '')
        .join(' | '),
    ),
  );
}

test('partie complète de 3 manches à 3 joueurs : l’exemple, un « pile », des ex æquo, la fin', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeChrono(page);

  // Les règles sont repliées à l'arrivée ; dépliées, elles racontent l'exemple.
  const regles = page.getByTestId('regles');
  await expect(regles).not.toHaveAttribute('open');
  await expect(page.getByTestId('regle').first()).toBeHidden();
  await page.getByText('Les règles du jeu').click();
  await expect(page.getByTestId('regle').first()).toHaveText(
    'Arrête le chrono le plus près possible de la cible, sans le voir.',
  );
  await expect(page.getByTestId('exemple')).toContainText(
    'Chloé (0,08 d’écart) marque 3 points, Alice (0,38) 2 points, Bruno (0,41) 1 point.',
  );
  await expect(page.getByLabel('3 manches')).toBeChecked();
  await arreterLHorloge(page);
  await lancerUnePartie(page);

  // Manche 1, cible 10 secondes : l'exemple des règles.
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  await jouerUnEssai(page, 'Alice', 9_620);
  await jouerUnEssai(page, 'Bruno', 10_410);
  await jouerUnEssai(page, 'Chloé', 10_080);
  await expect(titre(page)).toHaveText('Chloé remporte la manche');
  expect(await lignesDeLaRevelation(page)).toEqual([
    'Chloé | Rang 1 | 10,08 s, à 0,08 s de la cible | +3 points',
    'Alice | Rang 2 | 9,62 s, à 0,38 s de la cible | +2 points',
    'Bruno | Rang 3 | 10,41 s, à 0,41 s de la cible | +1 point',
  ]);
  await expect(page.getByTestId('suite-revelation')).toHaveText(
    'Manche suivante, cible 15 secondes.',
  );
  await toucher(page, 'Manche suivante');

  // Manche 2, cible 15 secondes : Alice tombe pile, Bruno et Chloé sont ex æquo.
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  await jouerUnEssai(page, 'Alice', 15_000);
  await jouerUnEssai(page, 'Bruno', 14_000);
  await jouerUnEssai(page, 'Chloé', 16_000);
  await expect(titre(page)).toHaveText('Alice remporte la manche');
  expect(await lignesDeLaRevelation(page)).toEqual([
    'Alice | Rang 1 | Pile | 15,00 s, pile sur la cible | +6 points',
    'Bruno | Rang 2 | 14,00 s, à 1,00 s de la cible | +2 points',
    'Chloé | Rang 2 | 16,00 s, à 1,00 s de la cible | +2 points',
  ]);
  await toucher(page, 'Manche suivante');

  // Manche 3, cible 20 secondes : Bruno et Chloé ex æquo au plus près, le rang 2 est sauté.
  await jouerUnEssai(page, 'Alice', 19_500);
  await jouerUnEssai(page, 'Bruno', 20_300);
  await jouerUnEssai(page, 'Chloé', 19_700);
  await expect(titre(page)).toHaveText('Bruno et Chloé remportent la manche');
  expect(await lignesDeLaRevelation(page)).toEqual([
    'Bruno | Rang 1 | 20,30 s, à 0,30 s de la cible | +3 points',
    'Chloé | Rang 1 | 19,70 s, à 0,30 s de la cible | +3 points',
    'Alice | Rang 3 | 19,50 s, à 0,50 s de la cible | +1 point',
  ]);
  await expect(page.getByTestId('suite-revelation')).toHaveText('C’était la dernière manche.');
  await toucher(page, 'Voir les résultats');

  // Alice 2 + 6 + 1, Bruno 1 + 2 + 3, Chloé 3 + 2 + 3.
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice gagne la partie');
  const resultats = page.getByTestId('resultat-joueur');
  await expect(resultats.nth(0)).toContainText('Alice');
  await expect(resultats.nth(0)).toContainText('1 « pile »');
  await expect(resultats.nth(0)).toContainText('+9 points');
  await expect(resultats.nth(1)).toContainText('Chloé');
  await expect(resultats.nth(1)).toContainText('+8 points');
  await expect(resultats.nth(2)).toContainText('Bruno');
  await expect(resultats.nth(2)).toContainText('+6 points');
  const classement = await lignesDuClassement(page);
  expect(classement).toHaveLength(3);

  // Recharger l'écran de fin ne redonne pas les points.
  await page.clock.resume();
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual(classement);

  // Rejouer repart avec les mêmes joueurs, sans toucher au classement.
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Rejouer' }).click();
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('consigne-passage')).toContainText('la cible de la manche est 10');
  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual(classement);
});

test('au clavier : le focus est sur « Stop » dès « Partir », une touche maintenue n’arrête rien', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeChrono(page);
  await arreterLHorloge(page);
  await lancerUnePartie(page);
  await toucher(page, 'C’est moi');
  await expect(titre(page)).toHaveText('À toi, Alice');
  await avancer(page, UN_INSTANT);

  const stop = page.getByRole('button', { name: 'Stop', exact: true });
  await page.getByRole('button', { name: 'Partir', exact: true }).focus();
  await page.keyboard.down('Enter');
  await avancer(page, UN_RIEN);
  await expect(stop).toBeFocused();
  await expect(stop).toHaveAccessibleDescription('À toi, Alice Cible : 10 secondes');

  // Entrée reste enfoncée : sa répétition automatique arrive sur « Stop » sans l’arrêter.
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await avancer(page, UN_RIEN);
  await expect(stop).toBeFocused();
  await expect(page.getByTestId('cadran')).toHaveText(/^0,\d\d\u00a0s$/);

  // Un vrai appui l’arrête aussitôt.
  await avancer(page, 9_620 - 2 * UN_RIEN);
  await page.keyboard.press('Enter');
  await avancer(page, UN_RIEN);
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
});

test('un essai coupé par un rechargement est annulé et recommence, même repris depuis l’accueil', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeChrono(page);
  await arreterLHorloge(page);
  await lancerUnePartie(page);
  await jouerUnEssai(page, 'Alice', 9_620);
  await toucher(page, 'C’est moi');
  await toucher(page, 'Partir');
  await avancer(page, 5_000);
  await expect(page.getByTestId('cadran')).toHaveText('Chrono caché');

  await page.clock.resume();
  await page.reload();
  await expect(titre(page)).toHaveText('À toi, Bruno');
  await expect(page.getByTestId('essai-interrompu')).toHaveText(
    'L’essai a été coupé avant « Stop » : il est annulé. Recommence-le depuis le début.',
  );
  await expect(page.getByRole('button', { name: 'Stop' })).toHaveCount(0);

  await page.goto('./');
  await expect(page.getByText('Une partie du Chrono à l’aveugle est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText('À toi, Bruno');
  await arreterLHorloge(page);
  await toucher(page, 'Partir');
  await expect(page.getByTestId('essai-interrompu')).toHaveCount(0);
  await avancer(page, 10_000 - UN_RIEN);
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await avancer(page, UN_RIEN);
  await jouerUnEssai(page, 'Chloé', 12_000);
  expect(await lignesDeLaRevelation(page)).toEqual([
    'Bruno | Rang 1 | Pile | 10,00 s, pile sur la cible | +6 points',
    'Alice | Rang 2 | 9,62 s, à 0,38 s de la cible | +2 points',
    'Chloé | Rang 3 | 12,00 s, à 2,00 s de la cible | +1 point',
  ]);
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

  interface Cadre {
    readonly haut: number;
    readonly bas: number;
    readonly gauche: number;
    readonly droite: number;
  }

  async function cadreDe(page: Page, testId: string): Promise<Cadre> {
    return page.getByTestId(testId).evaluate((element) => {
      const { top, bottom, left, right } = element.getBoundingClientRect();
      return { haut: top, bas: bottom, gauche: left, droite: right };
    });
  }

  /** L'écran du chrono caché, tel que le joueur le voit : texte, balises et animations. */
  function etatDeLEcran(page: Page): Promise<{ html: string; texte: string; animations: number }> {
    return page.evaluate(() => ({
      html: document.body.innerHTML,
      texte: document.body.innerText,
      animations: document.getAnimations().filter((animation) => animation.playState === 'running')
        .length,
    }));
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : rien ne dépasse, et le chrono caché ne laisse deviner aucun temps`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLeMode(page, mode);
      await page.goto('./#/le-chrono');
      await expect(
        page.getByRole('heading', { name: 'Le chrono à l’aveugle', level: 1 }),
      ).toBeVisible();

      let cadrePartir: Cadre | null = null;
      let cadreStop: Cadre | null = null;
      const verifier: Verification = async (nom) => {
        // Chaque nouvel écran s'ouvre en haut de page, même quitté tout en bas. Le chrono qui se
        // cache ne change pas d'écran : on y reste où l'on est.
        if (!nom.startsWith('chrono-cache-')) {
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
        if (nom.startsWith('essai-')) {
          cadrePartir = await cadreDe(page, 'bouton-partir');
        }
        if (nom.startsWith('chrono-visible-')) {
          cadreStop = await cadreDe(page, 'bouton-stop');
          // « Partir » et « Stop » ne se recouvrent pas : un double toucher n'arrête rien.
          const partir = cadrePartir as Cadre | null;
          expect(partir).not.toBeNull();
          if (partir !== null) {
            const separes =
              cadreStop.haut >= partir.bas ||
              cadreStop.bas <= partir.haut ||
              cadreStop.gauche >= partir.droite ||
              cadreStop.droite <= partir.gauche;
            expect(separes, nom).toBe(true);
          }
          expect(cadreStop.bas, nom).toBeLessThanOrEqual(HAUTEUR);
          expect(cadreStop.bas - cadreStop.haut, nom).toBeGreaterThanOrEqual(64);
        }
        if (nom.startsWith('chrono-cache-')) {
          // « Stop » n'a pas bougé quand le chrono s'est caché.
          expect(await cadreDe(page, 'bouton-stop'), nom).toEqual(cadreStop);
          // Aucun chiffre de temps, aucune animation, et rien ne change quand le temps passe.
          const avant = await etatDeLEcran(page);
          expect(avant.texte, nom).not.toMatch(UN_TEMPS);
          expect(avant.animations, nom).toBe(0);
          for (const duree of [1_000, 4_000]) {
            await avancer(page, duree);
            expect(await etatDeLEcran(page), `${nom} + ${duree} ms`).toEqual(avant);
          }
        }
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`) });
        // Puis on quitte l'écran depuis tout en bas : le suivant doit repartir du haut. Pendant
        // l'essai, on reste en place : « Stop » doit rester sous le pouce.
        if (!nom.startsWith('essai-') && !nom.startsWith('chrono-')) {
          await page.evaluate(() =>
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
          );
        }
      };

      await verifier('configuration');
      await page.getByText('Les règles du jeu').click();
      await verifier('regles');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await arreterLHorloge(page);
      await lancerUnePartie(page);
      // Le temps passé dans `verifier` sur l'écran caché compte : 5 secondes de plus.
      await jouerUnEssai(page, PRENOMS_LONGS[0], 9_620 - 5_000, verifier);
      await jouerUnEssai(page, PRENOMS_LONGS[1], 10_410 - 5_000, verifier);
      await jouerUnEssai(page, PRENOMS_LONGS[2], 10_080 - 5_000, verifier);
      await expect(titre(page)).toHaveText(`${PRENOMS_LONGS[2]} remporte la manche`);
      await verifier('revelation');
      for (const manche of [2, 3]) {
        await toucher(page, 'Manche suivante');
        for (const [rang, prenom] of PRENOMS_LONGS.entries()) {
          await jouerUnEssai(page, prenom, 4_000 + 1_000 * rang);
        }
        if (manche === 3) {
          await toucher(page, 'Voir les résultats');
        }
      }
      await expect(page.getByTestId('titre-fin')).toBeVisible();
      await verifier('fin');
    });
  }
});

test('« Sans dépasser » : personne ne remporte la manche, ex æquo, retour arrière, rechargement et abandon', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, ['Alice', 'Bruno']);
  await ouvrirLeChrono(page);
  await page.getByTestId('option-sans-depasser').getByRole('checkbox').check();
  await arreterLHorloge(page);
  await lancerUnePartie(page);

  // Manche 1, cible 10 secondes : les deux dépassent, personne ne marque.
  await jouerUnEssai(page, 'Alice', 10_500);
  await jouerUnEssai(page, 'Bruno', 11_000);
  await expect(titre(page)).toHaveText('Personne ne remporte la manche');
  expect(await lignesDeLaRevelation(page)).toEqual([
    'Alice | Dépassé | 10,50 s, à 0,50 s de la cible | 0 point',
    'Bruno | Dépassé | 11,00 s, à 1,00 s de la cible | 0 point',
  ]);
  await toucher(page, 'Manche suivante');

  // Manche 2, cible 15 secondes. Le retour arrière du navigateur pendant l'essai de Bruno
  // l'annule, comme un rechargement.
  await jouerUnEssai(page, 'Alice', 14_500);
  await toucher(page, 'C’est moi');
  await toucher(page, 'Partir');
  await avancer(page, 4_000);
  await page.goBack();
  await avancer(page, UN_RIEN);
  await expect(
    page.getByRole('heading', { name: 'Le chrono à l’aveugle', level: 1 }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await avancer(page, UN_RIEN);
  await expect(titre(page)).toHaveText('À toi, Bruno');
  await expect(page.getByTestId('essai-interrompu')).toBeVisible();
  await avancer(page, UN_INSTANT);
  await page.getByRole('button', { name: 'Partir', exact: true }).click();
  await avancer(page, 14_500);
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await avancer(page, UN_RIEN);

  // Ex æquo au centième : les deux marquent les points du premier.
  await expect(titre(page)).toHaveText('Alice et Bruno remportent la manche');
  const revelation = await lignesDeLaRevelation(page);
  expect(revelation).toEqual([
    'Alice | Rang 1 | 14,50 s, à 0,50 s de la cible | +3 points',
    'Bruno | Rang 1 | 14,50 s, à 0,50 s de la cible | +3 points',
  ]);

  // Recharger la révélation la montre telle quelle.
  await page.clock.resume();
  await page.reload();
  await expect(titre(page)).toHaveText('Alice et Bruno remportent la manche');
  expect(await lignesDeLaRevelation(page)).toEqual(revelation);

  // Abandonner en pleine partie ne compte aucun point.
  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByTestId('ligne-classement')).toHaveCount(0);
  await expect(page.getByText(/est en cours/)).toHaveCount(0);
});

test('égalité parfaite en fin de partie : tous à égalité, personne ne gagne', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, ['Alice', 'Bruno']);
  await ouvrirLeChrono(page);
  await arreterLHorloge(page);
  await lancerUnePartie(page);
  for (const cible of [10_000, 15_000, 20_000]) {
    await jouerUnEssai(page, 'Alice', cible + 200);
    await jouerUnEssai(page, 'Bruno', cible - 200);
    await toucher(page, cible === 20_000 ? 'Voir les résultats' : 'Manche suivante');
  }
  await expect(page.getByTestId('titre-fin')).toHaveText('Égalité parfaite');
  await expect(page.getByTestId('resultat-joueur').nth(0)).toContainText('+9 points');
  await expect(page.getByTestId('resultat-joueur').nth(1)).toContainText('+9 points');
  expect(await lignesDuClassement(page)).toEqual(['1Alice9points', '1Bruno9points']);
});
