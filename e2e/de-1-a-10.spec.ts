import { expect, test, type Page, type TestInfo } from '@playwright/test';
import donnees from '../src/app/games/de-1-a-10/data/themes.json' with { type: 'json' };

const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Maximilien', 'Jean-Baptiste'];

interface Theme {
  readonly sujet: string;
  readonly petit: string;
  readonly grand: string;
}

const THEMES: readonly Theme[] = donnees.themes;
const SUJETS = THEMES.map((theme) => theme.sujet);

/** « du pire (1) au plus beau (10) » : l'échelle de n'importe quel thème. */
const ECHELLE = /^(du|de la|de l’|des) .+ \(1\) (au|à la|à l’|aux) .+ \(10\)$/;

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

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

async function ouvrirLeJeu(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^De 1 à 10/ }).click();
  await expect(page.getByRole('heading', { name: 'De 1 à 10', level: 1 })).toBeVisible();
}

async function lancerUnePartie(page: Page, manches: 3 | 5): Promise<void> {
  await page.getByLabel(`${manches} manches`).check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de De 1 à 10 – Papillotes');
}

/** Touche un bouton de la zone du pouce, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: libelle, exact: true }).click();
}

/** Le thème de la manche, tel que l'écran l'affiche. */
async function themeAffiche(page: Page): Promise<string> {
  const sujet = (await page.getByTestId('theme').textContent())?.trim() ?? '';
  expect(SUJETS).toContain(sujet);
  await expect(page.getByTestId('echelle')).toHaveText(ECHELLE);
  return sujet;
}

/**
 * Le joueur qui tient le téléphone lit son numéro en maintenant le bouton sous la papillote. Le
 * numéro n'est dans la page ni avant ni après.
 */
async function lireSonNumero(page: Page): Promise<number> {
  const numero = page.getByTestId('numero');
  await expect(numero).toHaveCount(0);
  await page.getByTestId('bouton-mot').hover();
  await page.mouse.down();
  const lu = Number((await numero.textContent())?.trim());
  await page.mouse.up();
  await expect(numero).toHaveCount(0);
  expect(Number.isInteger(lu) && lu >= 1 && lu <= 10, `numéro lu : ${lu}`).toBe(true);
  return lu;
}

/**
 * Le téléphone fait le tour de la table à partir du capitaine. Rend le numéro de chacun, comme
 * le ferait un joueur qui aurait tout vu : le scénario s'en sert pour ranger juste ou faux.
 */
async function faireLireLaTable(
  page: Page,
  lecteurs: readonly string[],
): Promise<Map<string, number>> {
  const numeros = new Map<string, number>();
  for (const [rang, prenom] of lecteurs.entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    const suite = rang === lecteurs.length - 1 ? 'Tout le monde a lu' : 'Joueur suivant';
    numeros.set(prenom, await lireSonNumero(page));
    await toucher(page, suite);
  }
  expect(new Set(numeros.values()).size, 'numéros tous différents').toBe(lecteurs.length);
  return numeros;
}

/** Les prénoms du plus petit numéro au plus grand. */
function ordreJuste(numeros: ReadonlyMap<string, number>): string[] {
  return [...numeros.keys()].sort((a, b) => (numeros.get(a) ?? 0) - (numeros.get(b) ?? 0));
}

/** Tout le monde décalé d'une place : personne n'est à la sienne. */
function ordreToutFaux(numeros: ReadonlyMap<string, number>): string[] {
  const juste = ordreJuste(numeros);
  return [...juste.slice(1), juste[0]];
}

async function ordreAffiche(page: Page): Promise<string[]> {
  return (await page.getByTestId('prenom-a-ranger').allTextContents()).map((prenom) =>
    prenom.trim(),
  );
}

/**
 * Range les joueurs dans l'ordre voulu, uniquement avec les boutons « Monter » : au doigt, ou au
 * clavier avec Entrée, le focus suivant alors le joueur déplacé.
 */
async function ranger(
  page: Page,
  voulu: readonly string[],
  geste: 'doigt' | 'clavier' = 'doigt',
): Promise<void> {
  // L'écran du rangement est arrivé, avec toute la table.
  await expect(page.getByTestId('prenom-a-ranger')).toHaveCount(voulu.length);
  const ordre = await ordreAffiche(page);
  for (const [place, prenom] of voulu.entries()) {
    const monter = page.getByRole('button', { name: `Monter ${prenom}`, exact: true });
    for (let actuelle = ordre.indexOf(prenom); actuelle > place; actuelle--) {
      if (geste === 'clavier') {
        await monter.focus();
        await page.keyboard.press('Enter');
      } else {
        await monter.click();
      }
      [ordre[actuelle - 1], ordre[actuelle]] = [ordre[actuelle], ordre[actuelle - 1]];
      await expect(page.getByTestId('prenom-a-ranger')).toHaveText(ordre);
      if (geste === 'clavier') {
        // Tout en haut, « Monter » se désactive : le focus passe à « Descendre », sans se perdre.
        const cible =
          actuelle - 1 === 0
            ? page.getByRole('button', { name: `Descendre ${prenom}`, exact: true })
            : monter;
        await expect(cible).toBeFocused();
      }
    }
  }
  await expect(page.getByTestId('prenom-a-ranger')).toHaveText([...voulu]);
}

/** Prénom, numéro, état et points de chaque ligne de la révélation, dans l'ordre affiché. */
async function placesRevelees(page: Page): Promise<string[][]> {
  return page
    .getByTestId('place-revelee')
    .evaluateAll((lignes) =>
      lignes.map((ligne) =>
        ['place-prenom', 'place-numero', 'place-etat', 'place-points'].map((testId) =>
          (ligne.querySelector(`[data-testid="${testId}"]`)?.textContent ?? '')
            .replace(/\s+/g, ' ')
            .trim(),
        ),
      ),
    );
}

async function lignesDuClassement(page: Page): Promise<string[]> {
  return page
    .getByTestId('ligne-classement')
    .evaluateAll((lignes) => lignes.map((ligne) => (ligne.textContent ?? '').replace(/\s+/g, '')));
}

test('partie complète de 3 manches à 3 joueurs, jusqu’au classement', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeJeu(page);
  const regles = page.getByTestId('regles');
  await expect(regles).toContainText('Un cadeau de Noël, du pire (1) au plus beau (10)');
  await expect(regles).toContainText('chaque joueur rangé à la bonne place marque 1 point');
  await expect(regles).toContainText('le capitaine marque 2 points de plus');
  await expect(regles).toContainText('jamais en touchant la papillote');
  await expect(page.getByLabel('3 manches')).toBeChecked();
  await lancerUnePartie(page, 3);

  // Manche 1 : Alice est capitaine, et range tout le monde à sa place.
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  await expect(page.getByTestId('capitaine')).toHaveText('Capitaine\u00a0: Alice');
  const premierTheme = await themeAffiche(page);
  // Tant qu'Alice n'a pas lu son numéro, le téléphone ne passe pas.
  await expect(page.getByRole('button', { name: 'Joueur suivant', exact: true })).toBeDisabled();
  let numeros = await faireLireLaTable(page, ['Alice', 'Bruno', 'Chloé']);

  await expect(titre(page)).toHaveText('À vous de parler');
  await expect(page.getByTestId('consigne-reponses')).toContainText('sans jamais dire de chiffre');
  await expect(page.getByTestId('passage-capitaine')).toContainText(
    'passe le téléphone à Alice, qui range les joueurs',
  );
  expect(await themeAffiche(page)).toBe(premierTheme);
  await expect(page.getByTestId('numero')).toHaveCount(0);
  await toucher(page, 'Ranger les joueurs');

  await expect(titre(page)).toHaveText('Alice, range les joueurs');
  expect(await ordreAffiche(page)).toEqual(['Alice', 'Bruno', 'Chloé']);
  await expect(page.getByRole('button', { name: 'Monter Alice', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Descendre Chloé', exact: true })).toBeDisabled();
  await ranger(page, ordreJuste(numeros));

  // Double toucher sur « Valider l’ordre » : le second, tombé sur « Manche suivante », est ignoré.
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Valider l’ordre', exact: true }).dblclick();
  await expect(titre(page)).toHaveText('Tout est dans l’ordre\u00a0!');
  expect(await placesRevelees(page)).toEqual(
    ordreJuste(numeros).map((prenom) => [
      prenom,
      String(numeros.get(prenom)),
      'à sa place',
      prenom === 'Alice' ? '+3 points' : '+1 point',
    ]),
  );
  await expect(page.getByTestId('bonus-capitaine')).toHaveText(
    'Ordre sans faute\u00a0: Alice, capitaine, marque 2 points de plus.',
  );
  await expect(page.getByTestId('suite-revelation')).toHaveText(
    'Bruno sera le capitaine de la manche suivante.',
  );

  // Manche 2 : Bruno est capitaine, lit le premier, et range tout le monde de travers.
  await toucher(page, 'Manche suivante');
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  await expect(page.getByTestId('capitaine')).toHaveText('Capitaine\u00a0: Bruno');
  const deuxiemeTheme = await themeAffiche(page);
  expect(deuxiemeTheme).not.toBe(premierTheme);
  numeros = await faireLireLaTable(page, ['Bruno', 'Chloé', 'Alice']);
  await toucher(page, 'Ranger les joueurs');
  await expect(titre(page)).toHaveText('Bruno, range les joueurs');
  await ranger(page, ordreToutFaux(numeros));
  await toucher(page, 'Valider l’ordre');
  await expect(titre(page)).toHaveText('Personne n’est à sa place');
  expect(await placesRevelees(page)).toEqual(
    ordreToutFaux(numeros).map((prenom) => [
      prenom,
      String(numeros.get(prenom)),
      'pas à sa place',
      '0 point',
    ]),
  );
  await expect(page.getByTestId('bonus-capitaine')).toHaveText(
    'Pas de bonus pour Bruno, capitaine\u00a0: il fallait tout l’ordre juste.',
  );

  // Manche 3 : Chloé est capitaine, et range juste, tout au clavier.
  await toucher(page, 'Manche suivante');
  await expect(page.getByTestId('manche')).toHaveText('Manche 3 sur 3');
  const troisiemeTheme = await themeAffiche(page);
  expect([premierTheme, deuxiemeTheme]).not.toContain(troisiemeTheme);
  numeros = await faireLireLaTable(page, ['Chloé', 'Alice', 'Bruno']);
  await toucher(page, 'Ranger les joueurs');
  await expect(titre(page)).toHaveText('Chloé, range les joueurs');
  // L'ordre juste, mais la table à l'envers d'abord : il y a toujours quelqu'un à faire monter.
  await ranger(page, ['Chloé', 'Bruno', 'Alice'], 'clavier');
  await ranger(page, ordreJuste(numeros), 'clavier');
  await toucher(page, 'Valider l’ordre');
  await expect(titre(page)).toHaveText('Tout est dans l’ordre\u00a0!');
  await expect(page.getByTestId('suite-revelation')).toHaveText('C’était la dernière manche.');

  // Alice et Chloé : 1 + 0 + 1 point, et 2 de plus pour leur manche de capitaine sans faute.
  await toucher(page, 'Voir les résultats');
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice et Chloé gagnent la partie');
  const resultats = page.getByTestId('resultat-joueur');
  await expect(resultats).toHaveCount(3);
  await expect(resultats.nth(0)).toContainText('Alice');
  await expect(resultats.nth(0)).toContainText('2 fois à sa place');
  await expect(resultats.nth(0)).toContainText('+4 points');
  await expect(resultats.nth(1)).toContainText('Chloé');
  await expect(resultats.nth(1)).toContainText('+4 points');
  await expect(resultats.nth(2)).toContainText('Bruno');
  await expect(resultats.nth(2)).toContainText('2 fois à sa place');
  await expect(resultats.nth(2)).toContainText('+2 points');
  const classement = ['1Alice4points', '1Chloé4points', '3Bruno2points'];
  expect(await lignesDuClassement(page)).toEqual(classement);

  // Recharger l'écran de fin ne redonne pas les points.
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice et Chloé gagnent la partie');
  expect(await lignesDuClassement(page)).toEqual(classement);

  // Une partie finie ne se reprend pas : ni depuis l'accueil, ni depuis la configuration.
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Papillotes', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  expect(await lignesDuClassement(page)).toEqual(classement);
  await page.getByRole('link', { name: /^De 1 à 10/ }).click();
  await expect(page.getByRole('heading', { name: 'De 1 à 10', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);

  // Rejouer depuis l'écran de fin repart avec les mêmes réglages, sans toucher au classement.
  await page.goto('./#/de-1-a-10/partie');
  await toucher(page, 'Rejouer');
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'Papillotes', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  expect(await lignesDuClassement(page)).toEqual(classement);
});

test('la partie reprend après un rechargement, à chaque étape', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeJeu(page);
  await lancerUnePartie(page, 5);
  const theme = await themeAffiche(page);

  // Pendant la lecture : Alice a lu, le téléphone est chez Bruno.
  const numeroDAlice = await lireSonNumero(page);
  await toucher(page, 'Joueur suivant');
  await page.reload();
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 5');
  expect(await themeAffiche(page)).toBe(theme);
  await expect(page.getByTestId('numero')).toHaveCount(0);

  // Le téléphone est posé, la page quittée : l'accueil propose de reprendre.
  await page.goto('./');
  await expect(page.getByText('Une partie de De 1 à 10 est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  const numeros = new Map([['Alice', numeroDAlice]]);
  numeros.set('Bruno', await lireSonNumero(page));
  await toucher(page, 'Joueur suivant');
  numeros.set('Chloé', await lireSonNumero(page));
  await toucher(page, 'Tout le monde a lu');

  // Pendant les réponses.
  await page.reload();
  await expect(titre(page)).toHaveText('À vous de parler');
  await toucher(page, 'Ranger les joueurs');

  // Pendant le rangement : l'ordre en cours est gardé.
  await ranger(page, ['Chloé', 'Bruno', 'Alice']);
  await page.reload();
  await expect(titre(page)).toHaveText('Alice, range les joueurs');
  expect(await ordreAffiche(page)).toEqual(['Chloé', 'Bruno', 'Alice']);
  await ranger(page, ordreJuste(numeros));
  await toucher(page, 'Valider l’ordre');

  // À la révélation : les mêmes numéros, ceux que chacun avait lus.
  await expect(titre(page)).toHaveText('Tout est dans l’ordre\u00a0!');
  await expect(page.getByTestId('place-revelee')).toHaveCount(3);
  const revelees = await placesRevelees(page);
  await page.reload();
  await expect(titre(page)).toHaveText('Tout est dans l’ordre\u00a0!');
  expect(await placesRevelees(page)).toEqual(revelees);
  expect(revelees.map(([prenom, numero]) => [prenom, Number(numero)])).toEqual(
    ordreJuste(numeros).map((prenom) => [prenom, numeros.get(prenom)]),
  );

  // La configuration prévient qu'une partie est en cours.
  await page.goto('./#/de-1-a-10');
  await expect(page.getByTestId('partie-en-cours')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await toucher(page, 'Manche suivante');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 5');
});

test('le réglage « toucher pour afficher » montre et cache le numéro', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeJeu(page);
  await page.getByLabel('Toucher pour afficher, toucher pour cacher').check();
  await lancerUnePartie(page, 3);

  const numero = page.getByTestId('numero');
  const zone = page.getByTestId('bouton-mot');
  await expect(zone).toHaveText('Touche ici pour lire ton numéro');
  await expect(numero).toHaveCount(0);

  // Toucher la papillote ne montre rien : le doigt couvrirait le numéro.
  await page.getByTestId('papillote-numero').click();
  await expect(numero).toHaveCount(0);

  await zone.click();
  await expect(numero).toHaveCount(1);
  await expect(zone).toHaveText('Touche encore pour cacher ton numéro');
  await zone.click();
  await expect(numero).toHaveCount(0);

  // Resté affiché, le numéro se cache quand le téléphone passe au voisin.
  await zone.click();
  await expect(numero).toHaveCount(1);
  await toucher(page, 'Joueur suivant');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await expect(numero).toHaveCount(0);
});

test.describe('sur un téléphone de 360 px, avec de longs prénoms et les plus longs thèmes', () => {
  const LARGEUR = 360;
  const HAUTEUR = 740;

  test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

  const longueur = (theme: Theme): number =>
    theme.sujet.length + theme.petit.length + theme.grand.length;

  /** Les trois thèmes les plus longs : les seuls encore à jouer, donc ceux des trois manches. */
  const PLUS_LONGS_SUJETS = [...THEMES]
    .sort((a, b) => longueur(b) - longueur(a))
    .slice(0, 3)
    .map((theme) => theme.sujet);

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

  /** Ne garde à jouer que les plus longs thèmes : un thème n'est pas rejoué tant qu'il en reste. */
  async function neLaisserQueLesPlusLongsThemes(page: Page): Promise<void> {
    const dejaJoues = SUJETS.filter((sujet) => !PLUS_LONGS_SUJETS.includes(sujet));
    await page.evaluate(
      (sujets) =>
        localStorage.setItem('games-4real:v1:de-1-a-10:themes-joues', JSON.stringify(sujets)),
      dejaJoues,
    );
  }

  interface Defauts {
    /** Mots affichés sur plusieurs lignes, donc coupés en plein mot. */
    readonly motsCoupes: string[];
    /** Textes qui dépassent du bord de l'écran. */
    readonly horsEcran: string[];
    /** Textes qui passent sous un bouton ou en débordent. */
    readonly horsDeLeurBoite: string[];
  }

  /**
   * Passe en revue tous les textes visibles. Un mot ne peut passer à la ligne qu'à une espace ou
   * après un trait d'union ; une espace insécable ne sépare pas. Un texte reste dans la boîte de
   * l'élément qui le porte.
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
        // Le texte réservé aux lecteurs d'écran tient dans un pixel : il n'a pas de mise en page.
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

  async function verifierLEcran(page: Page, info: TestInfo, nom: string): Promise<void> {
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
          // Une animation annulée par un changement d'écran n'est plus à attendre.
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
    await page.screenshot({ path: info.outputPath(`${nom}.png`) });
  }

  /**
   * Pendant l'appui, le numéro est entièrement à l'écran, au-dessus du bouton : ni le doigt ni
   * la zone du pouce ne le couvrent, même quand l'écran est plus haut que le téléphone.
   */
  async function verifierQueLeNumeroSeLit(page: Page): Promise<void> {
    const numero = await page.getByTestId('numero').boundingBox();
    const bouton = await page.getByTestId('bouton-mot').boundingBox();
    expect(numero).not.toBeNull();
    expect(bouton).not.toBeNull();
    if (numero === null || bouton === null) {
      return;
    }
    expect(numero.y).toBeGreaterThanOrEqual(0);
    expect(numero.y + numero.height).toBeLessThanOrEqual(bouton.y);
    expect(bouton.y + bouton.height).toBeLessThanOrEqual(HAUTEUR);
  }

  /**
   * À l'arrivée sur l'écran de lecture, sans faire défiler : le bouton qui montre le numéro est
   * entièrement à l'écran, celui qui tient le téléphone n'a pas à le chercher. Vrai dans les trois
   * affichages, grand texte compris.
   */
  async function verifierQueLeBoutonDeLectureEstSousLaMain(page: Page): Promise<void> {
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const bouton = await page.getByTestId('bouton-mot').boundingBox();
    expect(bouton).not.toBeNull();
    if (bouton === null) {
      return;
    }
    expect(bouton.y).toBeGreaterThanOrEqual(0);
    expect(bouton.y + bouton.height).toBeLessThanOrEqual(HAUTEUR);
  }

  /** Les deux boutons d'un joueur : de vraies cibles pour le doigt, entièrement à l'écran. */
  async function verifierLesBoutonsDeRangement(page: Page): Promise<void> {
    for (const bouton of await page.getByRole('button', { name: /^(Monter|Descendre) / }).all()) {
      const cadre = await bouton.boundingBox();
      expect(cadre).not.toBeNull();
      if (cadre === null) {
        continue;
      }
      expect(cadre.width).toBeGreaterThanOrEqual(44);
      expect(cadre.height).toBeGreaterThanOrEqual(44);
      expect(cadre.x).toBeGreaterThanOrEqual(0);
      expect(cadre.x + cadre.width).toBeLessThanOrEqual(LARGEUR);
    }
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : aucun mot coupé, rien ne dépasse, d’un écran à l’autre`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLeMode(page, mode);
      await neLaisserQueLesPlusLongsThemes(page);
      await page.goto('./#/de-1-a-10');
      await expect(page.getByRole('heading', { name: 'De 1 à 10', level: 1 })).toBeVisible();
      await verifierLEcran(page, info, `${mode}-1-configuration`);
      await lancerUnePartie(page, 3);

      const sujetsJoues: string[] = [];
      for (let manche = 0; manche < 3; manche++) {
        // Le capitaine change à chaque manche, et lit le premier.
        const lecteurs = [...PRENOMS_LONGS.slice(manche), ...PRENOMS_LONGS.slice(0, manche)];
        await expect(page.getByTestId('manche')).toHaveText(`Manche ${manche + 1} sur 3`);
        await expect(titre(page)).toHaveText(`Passe le téléphone à ${lecteurs[0]}`);
        sujetsJoues.push(await themeAffiche(page));
        await verifierQueLeBoutonDeLectureEstSousLaMain(page);
        await verifierLEcran(page, info, `${mode}-2-lecture-manche-${manche + 1}`);

        // Le numéro affiché : la papillote ouverte ne déborde pas non plus.
        await page.getByTestId('bouton-mot').hover();
        await page.mouse.down();
        await expect(page.getByTestId('numero')).toHaveCount(1);
        await verifierQueLeNumeroSeLit(page);
        await verifierLEcran(page, info, `${mode}-2-lecture-ouverte-manche-${manche + 1}`);
        await page.mouse.up();

        const numeros = await faireLireLaTable(page, lecteurs);
        await expect(titre(page)).toHaveText('À vous de parler');
        await verifierLEcran(page, info, `${mode}-3-reponses-manche-${manche + 1}`);
        await toucher(page, 'Ranger les joueurs');
        await expect(page.getByTestId('prenom-a-ranger')).toHaveCount(3);
        await verifierLEcran(page, info, `${mode}-4-rangement-manche-${manche + 1}`);
        await verifierLesBoutonsDeRangement(page);
        // Une manche sans faute, une manche ratée, une manche sans faute.
        await ranger(page, manche === 1 ? ordreToutFaux(numeros) : ordreJuste(numeros));
        await verifierLEcran(page, info, `${mode}-4-rangement-fait-manche-${manche + 1}`);
        await toucher(page, 'Valider l’ordre');
        await expect(page.getByTestId('place-revelee')).toHaveCount(3);
        await verifierLEcran(page, info, `${mode}-5-revelation-manche-${manche + 1}`);
        await toucher(page, manche === 2 ? 'Voir les résultats' : 'Manche suivante');
      }
      expect([...sujetsJoues].sort()).toEqual([...PLUS_LONGS_SUJETS].sort());

      await expect(page.getByTestId('titre-fin')).toHaveText(
        'Marie-Christine et Jean-Baptiste gagnent la partie',
      );
      await verifierLEcran(page, info, `${mode}-6-fin`);
    });
  }
});
