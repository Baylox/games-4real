import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { lignesDuClassement } from './classement';
import donnees from '../src/app/games/la-bombe/data/themes.json' with { type: 'json' };
import { AFFICHAGES, choisirLAffichage } from './confort';

const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Maximilien', 'Jean-Baptiste'];

const THEMES: readonly string[] = donnees.familles.flatMap((famille) => famille.themes);
const THEMES_SOUVENIRS: readonly string[] =
  donnees.familles.find((famille) => famille.id === 'souvenirs')?.themes ?? [];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;
/** Plus que la plus longue des mèches : la bombe a forcément explosé. */
const MECHE_ENTIERE = 61_000;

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

async function ouvrirLaBombe(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^La bombe/ }).click();
  await expect(page.getByRole('heading', { name: 'La bombe', level: 1 })).toBeVisible();
}

async function lancerUnePartie(page: Page, manches: 3 | 5 | 10): Promise<void> {
  await page.getByLabel(`${manches} manches`).check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de La bombe – La Veillée');
}

/**
 * Fait avancer l'horloge de la page, sans attendre pour de bon : les mèches durent de 20 à
 * 60 secondes, et le jeu ne lit l'heure que par `Date.now()`.
 */
async function avancer(page: Page, millisecondes: number): Promise<void> {
  await page.clock.fastForward(millisecondes);
}

/** Touche un bouton de la zone du pouce, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  const bouton = page.getByRole('button', { name: libelle, exact: true });
  // Le délai part de l'arrivée de l'écran : l'attendre avant d'avancer l'horloge.
  await expect(bouton).toBeVisible();
  await avancer(page, UN_INSTANT);
  await bouton.click();
}

async function allumerLaMeche(page: Page): Promise<string> {
  await expect(page.getByTestId('theme')).toHaveCount(0);
  await toucher(page, 'Voir le thème');
  const theme = (await page.getByTestId('theme').textContent())?.trim() ?? '';
  expect(THEMES).toContain(theme);
  await toucher(page, 'Allumer la mèche');
  await expect(page.getByTestId('bouton-passe')).toBeVisible();
  await expect(page.getByTestId('theme')).toHaveText(theme);
  return theme;
}

async function passer(page: Page, suivant: string): Promise<void> {
  await avancer(page, UN_INSTANT);
  await page.getByTestId('bouton-passe').click();
  await expect(page.getByTestId('joueur-en-cours')).toHaveText(`À toi, ${suivant}`);
}

/** Laisse la mèche brûler jusqu'au bout et vérifie dans quelles mains la bombe explose. */
async function attendreLExplosion(page: Page, perdant: string): Promise<void> {
  await avancer(page, MECHE_ENTIERE);
  await expect(page.getByTestId('titre-explosion')).toHaveText('La bombe a explosé');
  await expect(page.getByTestId('texte-explosion')).toHaveText(
    new RegExp(`^Elle était dans les mains (de |d’)${perdant}\\.$`),
  );
}

test('partie complète de 3 manches à 3 joueurs, jusqu’au classement', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await expect(page.getByTestId('regles')).toContainText('Tous les autres marquent 1 point');
  await expect(page.getByTestId('regles')).toContainText('entre 20 et 60 secondes');
  await expect(page.getByLabel('5 manches')).toBeChecked();
  await lancerUnePartie(page, 3);

  // Manche 1 : Alice commence, le téléphone fait le tour de la table et s'arrête chez Bruno.
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  const premierTheme = await allumerLaMeche(page);
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Alice');
  await expect(page.getByTestId('joueur-suivant')).toHaveText('Puis passe le téléphone à Bruno.');
  await passer(page, 'Bruno');
  await passer(page, 'Chloé');
  await passer(page, 'Alice');

  // Double toucher : le second est ignoré, le téléphone ne saute pas Bruno.
  await avancer(page, UN_INSTANT);
  await page.getByTestId('bouton-passe').dblclick();
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Bruno');

  await attendreLExplosion(page, 'Bruno');
  await expect(page.getByTestId('points-manche')).toHaveText('1 point pour Alice et Chloé.');
  await expect(page.getByTestId('suite-explosion')).toHaveText(
    'Bruno commence la manche suivante.',
  );
  await expect(page.getByTestId('theme')).toHaveCount(0);

  // Manche 2 : le perdant commence, et garde la bombe.
  await toucher(page, 'Manche suivante');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  const deuxiemeTheme = await allumerLaMeche(page);
  expect(deuxiemeTheme).not.toBe(premierTheme);
  await attendreLExplosion(page, 'Bruno');
  await expect(page.getByTestId('points-manche')).toHaveText('1 point pour Alice et Chloé.');

  // Manche 3 : Bruno passe à Chloé, chez qui la bombe explose.
  await toucher(page, 'Manche suivante');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  const troisiemeTheme = await allumerLaMeche(page);
  expect([premierTheme, deuxiemeTheme]).not.toContain(troisiemeTheme);
  await passer(page, 'Chloé');
  await attendreLExplosion(page, 'Chloé');
  await expect(page.getByTestId('points-manche')).toHaveText('1 point pour Alice et Bruno.');
  await expect(page.getByTestId('suite-explosion')).toHaveText('C’était la dernière manche.');

  await toucher(page, 'Voir les résultats');
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice gagne la partie');
  const resultats = page.getByTestId('resultat-joueur');
  await expect(resultats).toHaveCount(3);
  await expect(resultats.nth(0)).toContainText('Alice');
  await expect(resultats.nth(0)).toContainText('aucune explosion');
  await expect(resultats.nth(0)).toContainText('+3 points');
  await expect(resultats.nth(1)).toContainText('Chloé');
  await expect(resultats.nth(1)).toContainText('1 explosion');
  await expect(resultats.nth(1)).toContainText('+2 points');
  await expect(resultats.nth(2)).toContainText('Bruno');
  await expect(resultats.nth(2)).toContainText('2 explosions');
  await expect(resultats.nth(2)).toContainText('+1 point');
  const classement = ['1Alice3points', '2Chloé2points', '3Bruno1point'];
  expect(await lignesDuClassement(page)).toEqual(classement);

  // Recharger l'écran de fin ne redonne pas les points.
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice gagne la partie');
  expect(await lignesDuClassement(page)).toEqual(classement);

  // Rejouer repart avec les mêmes réglages, sans toucher au classement.
  await toucher(page, 'Rejouer');
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');

  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  expect(await lignesDuClassement(page)).toEqual(classement);
});

test('avec la seule famille « Souvenirs », les manches ne tirent que ses thèmes', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await expect(page.getByTestId('regles')).toContainText('tiré au sort dans les familles cochées');

  // Le volet est replié : on l'ouvre avant de toucher aux familles.
  const volet = page.getByTestId('volet-themes');
  await expect(page.getByTestId('resume-themes')).toHaveText('8 familles');
  await volet.locator('summary').click();
  await expect(volet.getByLabel('Jeux de lettres')).not.toBeChecked();
  await volet.getByRole('button', { name: 'Tout cocher' }).click();
  await expect(page.getByTestId('resume-themes')).toHaveText('Toutes les familles');
  await volet.getByRole('button', { name: 'Tout décocher' }).click();
  await expect(page.getByTestId('resume-themes')).toHaveText('Aucune famille');
  await expect(page.getByRole('alert')).toHaveText(
    'Coche au moins une famille de thèmes pour lancer la partie.',
  );
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeDisabled();
  await expect(volet.getByLabel('Pour les petits')).toHaveCount(0);
  await volet.getByLabel('Souvenirs').check();
  await expect(page.getByTestId('resume-themes')).toHaveText('Souvenirs');

  // Le choix est gardé sur l'appareil.
  await page.reload();
  await expect(page.getByTestId('resume-themes')).toHaveText('Souvenirs');

  await lancerUnePartie(page, 3);
  const premierTheme = await allumerLaMeche(page);
  expect(THEMES_SOUVENIRS).toContain(premierTheme);
  await passer(page, 'Bruno');
  await attendreLExplosion(page, 'Bruno');
  await toucher(page, 'Manche suivante');
  const deuxiemeTheme = await allumerLaMeche(page);
  expect(THEMES_SOUVENIRS).toContain(deuxiemeTheme);
  expect(deuxiemeTheme).not.toBe(premierTheme);
});

test('la manche reprend après un rechargement, et la mèche attend la table quand la page est quittée', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await expect(page.getByTestId('regles')).toContainText('La mèche se met en pause');
  await lancerUnePartie(page, 5);
  const theme = await allumerLaMeche(page);
  await passer(page, 'Bruno');

  await page.reload();
  await expect(page.getByTestId('theme')).toHaveText(theme);
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Bruno');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 5');

  // Le téléphone est posé, la page quittée : la mèche est en pause pendant ce temps.
  await page.goto('./');
  await expect(page.getByText('Une partie de La bombe est en cours.')).toBeVisible();
  await avancer(page, MECHE_ENTIERE);
  await page.reload();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();

  await expect(page.getByTestId('theme')).toHaveText(theme);
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Bruno');
  await expect(page.getByTestId('titre-explosion')).toHaveCount(0);

  // Au retour, la mèche repart avec le temps qui lui restait : elle finit par exploser.
  await attendreLExplosion(page, 'Bruno');
  await toucher(page, 'Manche suivante');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 5');
});

test('geste de retour pendant la mèche : la bombe n’explose pas hors de la vue de la table', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await lancerUnePartie(page, 3);
  await allumerLaMeche(page);
  await passer(page, 'Bruno');

  await page.goBack();
  await expect(page.getByTestId('partie-en-cours')).toBeVisible();
  await avancer(page, MECHE_ENTIERE);
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Bruno');
  await expect(page.getByTestId('titre-explosion')).toHaveCount(0);

  // Téléphone verrouillé : la page est cachée, puis de nouveau visible.
  const changerDeVisibilite = (visibilite: 'hidden' | 'visible') =>
    page.evaluate((valeur) => {
      Object.defineProperty(document, 'visibilityState', { value: valeur, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, visibilite);
  await changerDeVisibilite('hidden');
  await avancer(page, MECHE_ENTIERE);
  await changerDeVisibilite('visible');
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Bruno');
  await expect(page.getByTestId('titre-explosion')).toHaveCount(0);

  await attendreLExplosion(page, 'Bruno');
});

interface AnimationObservee {
  readonly nom: string;
  readonly duree: string;
  readonly repetitions: string;
  readonly delai: string;
}

/** Les animations CSS de l'écran, telles que la feuille de style les règle. */
function animationsDeLEcran(page: Page): Promise<AnimationObservee[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('[data-testid="ecran-meche"] *'))
      .map((element) => getComputedStyle(element))
      .filter((style) => style.animationName !== 'none')
      .map((style) => ({
        nom: style.animationName,
        duree: style.animationDuration,
        repetitions: style.animationIterationCount,
        delai: style.animationDelay,
      })),
  );
}

test('rien à l’écran ne trahit le temps restant pendant que la mèche brûle', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await lancerUnePartie(page, 3);
  await allumerLaMeche(page);

  const ecran = page.getByTestId('ecran-meche');
  const auDebut = await ecran.evaluate((element) => element.outerHTML);
  const animations = await animationsDeLEcran(page);

  // Seule animation : l'étincelle, en boucle sans fin, à durée fixe et sans retard.
  expect(animations.length).toBeGreaterThan(0);
  for (const animation of animations) {
    expect(animation.repetitions).toBe('infinite');
    expect(animation.delai).toBe('0s');
  }
  await expect(
    ecran.locator('[style], [role="timer"], [role="progressbar"], progress, meter'),
  ).toHaveCount(0);

  // La plus courte des mèches dure 20 secondes : à 19 secondes, l'écran n'a pas bougé d'un caractère.
  for (const pas of [5_000, 5_000, 5_000, 4_000]) {
    await avancer(page, pas);
    expect(await ecran.evaluate((element) => element.outerHTML)).toBe(auDebut);
    expect(await animationsDeLEcran(page)).toEqual(animations);
  }

  await attendreLExplosion(page, 'Alice');
});

/** Ce que la page a demandé au navigateur en matière de son, compté sans rien changer au son. */
interface CompteurAudio {
  contextes: number;
  notes: number;
  souffles: number;
}

/** À poser avant le chargement de la page : compte les contextes audio ouverts et les sons lancés. */
async function compterLesSons(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const compteur = { contextes: 0, notes: 0, souffles: 0 };
    Object.defineProperty(window, '__compteurAudio', { value: compteur });
    const Origine = window.AudioContext;
    window.AudioContext = class extends Origine {
      constructor(options?: AudioContextOptions) {
        super(options);
        compteur.contextes += 1;
      }
      override createOscillator(): OscillatorNode {
        compteur.notes += 1;
        return super.createOscillator();
      }
      override createBufferSource(): AudioBufferSourceNode {
        compteur.souffles += 1;
        return super.createBufferSource();
      }
    };
  });
}

async function sonsDemandes(page: Page): Promise<CompteurAudio> {
  return page.evaluate(
    () => (window as unknown as { __compteurAudio: CompteurAudio }).__compteurAudio,
  );
}

test('la mèche fait tic-tac une fois par seconde et l’explosion claque, sans fichier audio', async ({
  page,
}) => {
  await compterLesSons(page);
  await page.clock.install();
  const fichiersAudio: string[] = [];
  page.on('request', (requete) => {
    if (requete.resourceType() === 'media' || /\.(mp3|ogg|wav|m4a)(\?|$)/.test(requete.url())) {
      fichiersAudio.push(requete.url());
    }
  });
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await expect(page.getByTestId('regles')).toContainText(
    'Le tic-tac garde le même rythme jusqu’au bout. Il ne dit rien du temps qui reste.',
  );
  await expect(page.getByTestId('reglage-sons').getByRole('switch')).toBeChecked();
  await lancerUnePartie(page, 3);
  expect((await sonsDemandes(page)).notes).toBe(0);

  // Un tic à l'allumage, puis un battement par seconde : dix secondes, dix battements de plus.
  await allumerLaMeche(page);
  expect((await sonsDemandes(page)).notes).toBe(1);
  await page.clock.runFor(10_000);
  expect(await sonsDemandes(page)).toEqual({ contextes: 1, notes: 11, souffles: 0 });

  // L'explosion ajoute un souffle et une note grave, puis le tic-tac se tait.
  await page.clock.runFor(MECHE_ENTIERE);
  await expect(page.getByTestId('titre-explosion')).toHaveText('La bombe a explosé');
  const aLExplosion = await sonsDemandes(page);
  expect(aLExplosion.souffles).toBe(1);
  await page.clock.runFor(10_000);
  expect(await sonsDemandes(page)).toEqual(aLExplosion);
  expect(fichiersAudio).toEqual([]);
});

test('réglage « Sons » coupé : il est mémorisé et la partie se joue en silence', async ({
  page,
}) => {
  await compterLesSons(page);
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  const reglage = page.getByTestId('reglage-sons').getByRole('switch');
  await expect(page.getByTestId('reglage-sons')).toContainText(
    'Un tic-tac pendant que la mèche brûle, et une détonation à la fin.',
  );
  await reglage.uncheck();

  await page.reload();
  await expect(reglage).not.toBeChecked();

  await lancerUnePartie(page, 3);
  await allumerLaMeche(page);
  await page.clock.runFor(MECHE_ENTIERE);
  await expect(page.getByTestId('titre-explosion')).toHaveText('La bombe a explosé');
  const demandes = await sonsDemandes(page);
  expect(demandes.notes).toBe(0);
  expect(demandes.souffles).toBe(0);
});

test('après un rechargement, aucun son ne part avant un geste du joueur', async ({ page }) => {
  await compterLesSons(page);
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await lancerUnePartie(page, 3);
  await allumerLaMeche(page);

  await page.reload();
  await expect(page.getByTestId('theme')).toBeVisible();
  await page.clock.runFor(5_000);
  expect(await sonsDemandes(page)).toEqual({ contextes: 0, notes: 0, souffles: 0 });

  // Le premier toucher rouvre le son : le tic-tac reprend au battement suivant.
  await passer(page, 'Bruno');
  await page.clock.runFor(2_000);
  const demandes = await sonsDemandes(page);
  expect(demandes.contextes).toBe(1);
  expect(demandes.notes).toBeGreaterThanOrEqual(2);
});

test.describe('sur un téléphone de 360 px, avec de longs prénoms et les plus longs thèmes', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  const LARGEUR = 360;

  /** Les trois thèmes les plus longs : les seuls encore à jouer, donc ceux des trois manches. */
  const PLUS_LONGS_THEMES = [...THEMES].sort((a, b) => b.length - a.length).slice(0, 3);

  /** Ne garde à jouer que les plus longs thèmes : un thème n'est pas rejoué tant qu'il en reste. */
  async function neLaisserQueLesPlusLongsThemes(page: Page): Promise<void> {
    const dejaJoues = THEMES.filter((theme) => !PLUS_LONGS_THEMES.includes(theme));
    await page.evaluate(
      (themes) =>
        localStorage.setItem('games-4real:v1:la-bombe:themes-joues', JSON.stringify(themes)),
      dejaJoues,
    );
  }

  interface Defauts {
    /** Mots affichés sur plusieurs lignes, donc coupés en plein mot. */
    readonly motsCoupes: string[];
    /** Textes qui dépassent du bord de l'écran. */
    readonly horsEcran: string[];
  }

  /**
   * Passe en revue tous les textes visibles. Un mot ne peut passer à la ligne qu'à une espace ou
   * après un trait d'union ; une espace insécable ne sépare pas.
   */
  function defautsDeMiseEnPage(page: Page): Promise<Defauts> {
    return page.evaluate((largeur) => {
      const motsCoupes: string[] = [];
      const horsEcran: string[] = [];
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
        }
      }
      return { motsCoupes, horsEcran };
    }, LARGEUR);
  }

  async function verifierLEcran(page: Page, info: TestInfo, nom: string): Promise<void> {
    // Les animations d'apparition (explosion) doivent être finies avant de mesurer.
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
          .map((animation) => animation.finished),
      ),
    );
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      )
      .toBeLessThanOrEqual(0);
    expect(await defautsDeMiseEnPage(page), nom).toEqual({ motsCoupes: [], horsEcran: [] });
    await page.screenshot({ path: info.outputPath(`${nom}.png`) });
  }

  /** Le bouton de la zone du pouce : large, haut, entièrement à l'écran, dans sa moitié basse. */
  async function verifierLeBoutonDuPouce(page: Page, libelle: string): Promise<void> {
    const cadre = await page.getByRole('button', { name: libelle, exact: true }).boundingBox();
    expect(cadre).not.toBeNull();
    if (cadre === null) {
      return;
    }
    expect(cadre.width).toBeGreaterThanOrEqual(LARGEUR * 0.8);
    expect(cadre.height).toBeGreaterThanOrEqual(48);
    expect(cadre.x).toBeGreaterThanOrEqual(0);
    expect(cadre.x + cadre.width).toBeLessThanOrEqual(LARGEUR);
    expect(cadre.y).toBeGreaterThanOrEqual(740 / 2);
    expect(cadre.y + cadre.height).toBeLessThanOrEqual(740);
  }

  const defilement = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

  /** Descend tout en bas de l'écran. Rend le défilement obtenu : 0 quand l'écran tient dans le téléphone. */
  async function defilerJusquEnBas(page: Page): Promise<number> {
    return page.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
      return window.scrollY;
    });
  }

  test('affichage grand-texte : chaque écran de la partie s’ouvre en haut de page, sans bouger quand le téléphone passe', async ({
    page,
  }) => {
    await page.clock.install();
    await inscrireLesJoueurs(page, PRENOMS_LONGS);
    await choisirLAffichage(page, 'grand-texte');
    await neLaisserQueLesPlusLongsThemes(page);
    await page.goto('./#/la-bombe');
    await lancerUnePartie(page, 3);

    /** Écrans plus hauts que le téléphone : ceux qu'on a pu faire défiler avant de les quitter. */
    const ecransDefiles: string[] = [];
    const quitterDepuisLeBas = async (ecran: string): Promise<void> => {
      if ((await defilerJusquEnBas(page)) > 0) {
        ecransDefiles.push(ecran);
      }
    };
    const verifierLeHautDePage = async (ecran: string): Promise<void> => {
      expect.soft(await defilement(page), `défilement à l’arrivée sur ${ecran}`).toBe(0);
    };

    // Maximilien perd les trois manches (le téléphone ne passe qu'à la première) : les deux autres,
    // ex æquo en tête, se départagent ensuite en une manche, où le téléphone passe.
    const passeLeTelephone = [true, false, false, true];
    for (let manche = 0; manche < 4; manche++) {
      await expect(page.getByTestId('manche')).toHaveText(
        manche < 3 ? `Manche ${manche + 1} sur 3` : 'Manche de départage',
      );
      await expect(titre(page)).toHaveText(/^Passe le téléphone à /);
      await verifierLeHautDePage(`le passage de la manche ${manche + 1}`);
      await quitterDepuisLeBas('passage');
      await toucher(page, 'Voir le thème');
      await expect(page.getByTestId('titre-theme')).toBeVisible();
      await verifierLeHautDePage(`le thème de la manche ${manche + 1}`);
      await quitterDepuisLeBas('theme');
      await toucher(page, 'Allumer la mèche');
      await expect(page.getByTestId('bouton-passe')).toBeVisible();
      await verifierLeHautDePage(`la mèche de la manche ${manche + 1}`);

      // Passer le téléphone ne change pas d'écran : la page ne bouge pas sous le pouce.
      await quitterDepuisLeBas('meche');
      if (passeLeTelephone[manche]) {
        const avantLePassage = await defilement(page);
        await avancer(page, UN_INSTANT);
        await page.getByTestId('bouton-passe').click();
        await expect(page.getByTestId('joueur-en-cours')).toHaveText(/^À toi, /);
        expect(await defilement(page), 'défilement après un passage').toBe(avantLePassage);
      }

      await avancer(page, MECHE_ENTIERE);
      await expect(page.getByTestId('titre-explosion')).toHaveText('La bombe a explosé');
      await verifierLeHautDePage(`l’explosion de la manche ${manche + 1}`);
      await quitterDepuisLeBas('explosion');
      await toucher(page, manche === 3 ? 'Voir les résultats' : 'Manche suivante');
    }

    await expect(page.getByTestId('titre-fin')).toHaveText(/ gagne la partie$/);
    await verifierLeHautDePage('la fin de la partie');
    // Le scénario n'a de sens que si des écrans dépassaient bien du téléphone.
    expect(ecransDefiles, 'écrans plus hauts que le téléphone').not.toEqual([]);
  });

  for (const mode of AFFICHAGES) {
    test(`affichage ${mode} : aucun mot coupé, rien ne dépasse, d’un écran à l’autre`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
      await neLaisserQueLesPlusLongsThemes(page);
      await page.goto('./#/la-bombe');
      await expect(page.getByRole('heading', { name: 'La bombe', level: 1 })).toBeVisible();
      await verifierLEcran(page, info, `${mode}-1-configuration`);
      await page.getByTestId('volet-themes').locator('summary').click();
      await expect(page.getByTestId('volet-themes').getByLabel('Souvenirs')).toBeVisible();
      await verifierLEcran(page, info, `${mode}-1-configuration-themes`);
      await lancerUnePartie(page, 3);

      const themesJoues: string[] = [];
      // Le téléphone passe 0, 1 puis 2 fois : chaque long prénom perd une manche à son tour.
      const perdants = ['Marie-Christine', 'Maximilien', 'Marie-Christine'];
      const passages = [[], ['Maximilien'], ['Jean-Baptiste', 'Marie-Christine']];
      for (let manche = 0; manche < 3; manche++) {
        await verifierLEcran(page, info, `${mode}-2-passage-manche-${manche + 1}`);
        await verifierLeBoutonDuPouce(page, 'Voir le thème');
        await toucher(page, 'Voir le thème');
        await verifierLEcran(page, info, `${mode}-2-theme-manche-${manche + 1}`);
        await verifierLeBoutonDuPouce(page, 'Allumer la mèche');
        themesJoues.push(((await page.getByTestId('theme').textContent()) ?? '').trim());
        await toucher(page, 'Allumer la mèche');
        await expect(page.getByTestId('bouton-passe')).toBeVisible();
        await verifierLEcran(page, info, `${mode}-3-meche-manche-${manche + 1}`);
        await verifierLeBoutonDuPouce(page, 'Passé\u00a0!');
        expect(
          (await page.getByTestId('bouton-passe').boundingBox())?.height,
        ).toBeGreaterThanOrEqual(80);
        for (const suivant of passages[manche]) {
          await passer(page, suivant);
          await verifierLEcran(page, info, `${mode}-3-meche-manche-${manche + 1}-${suivant}`);
        }
        await attendreLExplosion(page, perdants[manche]);
        await verifierLEcran(page, info, `${mode}-4-explosion-manche-${manche + 1}`);
        await toucher(page, manche === 2 ? 'Voir les résultats' : 'Manche suivante');
      }
      expect([...themesJoues].sort()).toEqual([...PLUS_LONGS_THEMES].sort());

      await expect(page.getByTestId('titre-fin')).toHaveText('Jean-Baptiste gagne la partie');
      await verifierLEcran(page, info, `${mode}-5-fin`);
    });
  }

  /** Presque la longueur maximale d'un thème de la famille, avec un long prénom composé. */
  const THEME_DE_LA_FAMILLE = 'Une excuse de tante Marie-Christine pour arriver en retard';

  for (const mode of AFFICHAGES) {
    test(`affichage ${mode} : un thème de la famille s’écrit, se coche seul et sort à la partie`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
      await page.goto('./#/la-bombe');
      const volet = page.getByTestId('volet-themes');
      const famille = volet.getByRole('checkbox', { name: 'Thèmes de la famille' });
      await volet.locator('summary').click();
      await expect(famille).toHaveCount(0);

      await volet.getByRole('link', { name: 'Thèmes de la famille', exact: true }).click();
      await expect(page).toHaveTitle('Thèmes de la famille – La Veillée');
      await verifierLEcran(page, info, `${mode}-themes-famille-vide`);
      const champ = page.getByLabel('Nouveau thème');
      await champ.fill(THEME_DE_LA_FAMILLE);
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
      await expect(page.getByTestId('theme-famille')).toHaveText([
        new RegExp(`^${THEME_DE_LA_FAMILLE}`),
      ]);
      // Le même thème, sans majuscule ni accent : refusé, en clair, sous le champ.
      await champ.fill(THEME_DE_LA_FAMILLE.toLowerCase());
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
      await expect(page.getByTestId('erreur-theme')).toContainText('est déjà dans ta liste');
      await expect(page.getByTestId('theme-famille')).toHaveCount(1);
      await verifierLEcran(page, info, `${mode}-themes-famille-refus`);

      await page.getByRole('link', { name: 'Revenir à La bombe' }).click();
      await expect(page.getByRole('heading', { name: 'La bombe', level: 1 })).toBeVisible();
      await volet.locator('summary').click();
      await expect(famille).not.toBeChecked();
      await volet.getByRole('button', { name: 'Tout cocher' }).click();
      await volet.getByRole('button', { name: 'Tout décocher' }).click();
      // Sans cette attente, la case peut être encore cochée à l'écran et `check()` ne fait rien.
      await expect(page.getByTestId('resume-themes')).toHaveText('Aucune famille');
      await famille.check();
      await expect(page.getByTestId('resume-themes')).toHaveText('Thèmes de la famille');
      await verifierLEcran(page, info, `${mode}-themes-famille-configuration`);

      await lancerUnePartie(page, 3);
      await toucher(page, 'Voir le thème');
      await expect(page.getByTestId('theme')).toHaveText(THEME_DE_LA_FAMILLE);
      await verifierLEcran(page, info, `${mode}-themes-famille-theme`);
    });
  }

  test('affichage grand-texte : un mot trop long d’un thème de la famille se coupe au lieu de déborder', async ({
    page,
  }) => {
    const themeAuLongMot = 'Une panne chez Anticonstitutionnellement';
    /** Rien ne dépasse du téléphone : ni la page, ni le thème sur sa carte. */
    const verifierQueRienNeDeborde = async (): Promise<void> => {
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        )
        .toBeLessThanOrEqual(0);
      const cadre = await page.getByTestId('theme').boundingBox();
      expect(cadre?.x).toBeGreaterThanOrEqual(0);
      expect((cadre?.x ?? 0) + (cadre?.width ?? LARGEUR + 1)).toBeLessThanOrEqual(LARGEUR);
    };

    await page.clock.install();
    await inscrireLesJoueurs(page, PRENOMS_LONGS);
    await choisirLAffichage(page, 'grand-texte');
    await page.goto('./#/la-bombe/themes-de-la-famille');
    await page.getByLabel('Nouveau thème').fill(themeAuLongMot);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(page.getByTestId('theme-famille')).toHaveCount(1);
    await page.getByRole('link', { name: 'Revenir à La bombe' }).click();
    const volet = page.getByTestId('volet-themes');
    await volet.locator('summary').click();
    await volet.getByRole('button', { name: 'Tout cocher' }).click();
    await volet.getByRole('button', { name: 'Tout décocher' }).click();
    await expect(page.getByTestId('resume-themes')).toHaveText('Aucune famille');
    await volet.getByRole('checkbox', { name: 'Thèmes de la famille' }).check();
    await expect(page.getByTestId('resume-themes')).toHaveText('Thèmes de la famille');

    await lancerUnePartie(page, 3);
    await toucher(page, 'Voir le thème');
    await expect(page.getByTestId('theme')).toHaveText(themeAuLongMot);
    await verifierQueRienNeDeborde();
    await toucher(page, 'Allumer la mèche');
    await expect(page.getByTestId('bouton-passe')).toBeVisible();
    await expect(page.getByTestId('theme')).toHaveText(themeAuLongMot);
    await verifierQueRienNeDeborde();
  });
});

test('égalité parfaite : pas de départage, tout le monde gagne et marque autant', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await expect(page.getByTestId('regles')).toContainText(
    'Si tout le monde est à égalité, pas de départage',
  );
  await lancerUnePartie(page, 3);

  // Manche 1 : Alice garde la bombe. Manche 2 : elle la passe à Bruno. Manche 3 : Bruno à Chloé.
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Alice');
  await expect(page.getByTestId('points-manche')).toHaveText('1 point pour Bruno et Chloé.');
  await toucher(page, 'Manche suivante');
  await allumerLaMeche(page);
  await passer(page, 'Bruno');
  await attendreLExplosion(page, 'Bruno');
  await toucher(page, 'Manche suivante');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await allumerLaMeche(page);
  await passer(page, 'Chloé');
  await attendreLExplosion(page, 'Chloé');
  await expect(page.getByText(/départage/)).toHaveCount(0);
  await toucher(page, 'Voir les résultats');

  await expect(page.getByTestId('titre-fin')).toHaveText('Égalité parfaite');
  await expect(page.getByText('3 manches jouées, autant d’explosions.')).toBeVisible();
  await expect(page.getByTestId('resultat-points')).toHaveText([
    '+2 points',
    '+2 points',
    '+2 points',
  ]);
  expect(await lignesDuClassement(page)).toEqual([
    '1Alice2points',
    '1Bruno2points',
    '1Chloé2points',
  ]);
});

test('« Dernière manche explosive » : annoncée, comptée double, puis deux ex æquo départagés', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, [...PRENOMS, 'Dorian']);
  await ouvrirLaBombe(page);
  await expect(page.getByTestId('regles')).toContainText(
    'La dernière manche rapporte 2\u00a0points à chaque joueur épargné au lieu de 1',
  );
  await page.getByRole('checkbox', { name: /^Dernière manche explosive/ }).check();
  await lancerUnePartie(page, 3);

  // Seule la dernière manche est annoncée explosive.
  await expect(page.getByTestId('annonce-explosive')).toHaveCount(0);
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Alice');
  await expect(page.getByTestId('points-manche')).toHaveText(
    '1 point pour Bruno, Chloé et Dorian.',
  );
  await toucher(page, 'Manche suivante');
  await expect(page.getByTestId('annonce-explosive')).toHaveCount(0);
  await allumerLaMeche(page);
  await passer(page, 'Bruno');
  await attendreLExplosion(page, 'Bruno');
  await toucher(page, 'Manche suivante');

  await expect(page.getByTestId('manche')).toHaveText('Manche 3 sur 3');
  await expect(page.getByTestId('annonce-explosive')).toHaveText(
    'Dernière manche\u00a0: 2\u00a0points pour chaque épargné',
  );
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Bruno');
  await expect(page.getByTestId('points-manche')).toHaveText(
    '2\u00a0points pour Alice, Chloé et Dorian.',
  );

  // Alice 1 + 2, Bruno 1, Chloé et Dorian 1 + 1 + 2 : Chloé et Dorian se départagent.
  await expect(page.getByTestId('suite-explosion')).toHaveText(
    'Chloé et Dorian sont ex æquo en tête\u00a0: le départage les attend.',
  );
  await toucher(page, 'Manche suivante');
  await expect(titre(page)).toHaveText('Passe le téléphone à Chloé');
  await expect(page.getByTestId('annonce-explosive')).toHaveCount(0);
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Chloé');
  await toucher(page, 'Voir les résultats');

  await expect(page.getByTestId('titre-fin')).toHaveText('Dorian gagne la partie');
  expect(await lignesDuClassement(page)).toEqual([
    '1Chloé4points',
    '1Dorian4points',
    '3Alice3points',
    '4Bruno1point',
  ]);
});

test('« Demi-tour » : l’écran annonce l’inversion et à qui rendre le téléphone, chaque manche repart dans le sens de la tablée', async ({
  page,
}) => {
  // Hasard figé sous la chance de demi-tour : chaque « Passé ! » inverse le sens.
  await page.addInitScript(() => {
    Math.random = () => 0.1;
  });
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await page.getByRole('checkbox', { name: /^Demi-tour/ }).check();
  await lancerUnePartie(page, 3);

  await allumerLaMeche(page);
  await expect(page.getByTestId('annonce-demi-tour')).toHaveCount(0);
  await expect(page.getByTestId('joueur-suivant')).toHaveText('Puis passe le téléphone à Bruno.');
  await passer(page, 'Bruno');
  await expect(page.getByTestId('annonce-demi-tour')).toHaveText('Demi-tour');
  await expect(page.getByTestId('joueur-suivant')).toHaveText('Puis passe le téléphone à Alice.');

  // Le sens inversé survit à un rechargement.
  await page.reload();
  await expect(page.getByTestId('annonce-demi-tour')).toHaveText('Demi-tour');
  await expect(page.getByTestId('joueur-suivant')).toHaveText('Puis passe le téléphone à Alice.');

  await passer(page, 'Alice');
  await expect(page.getByTestId('annonce-demi-tour')).toHaveText('Demi-tour');
  await expect(page.getByTestId('joueur-suivant')).toHaveText('Puis passe le téléphone à Bruno.');
  await attendreLExplosion(page, 'Alice');

  await toucher(page, 'Manche suivante');
  await allumerLaMeche(page);
  await expect(page.getByTestId('annonce-demi-tour')).toHaveCount(0);
  await expect(page.getByTestId('joueur-suivant')).toHaveText('Puis passe le téléphone à Bruno.');
});

test('retour arrière pendant la mèche puis en avant : même manche, même thème, mêmes points', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await lancerUnePartie(page, 3);
  const theme = await allumerLaMeche(page);
  await passer(page, 'Bruno');

  await page.goBack();
  await expect(page.getByRole('heading', { name: 'La bombe', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('theme')).toHaveText(theme);
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Bruno');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');

  // « Reprendre la partie » depuis l'écran de configuration ramène au même point.
  await page.goBack();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page.getByTestId('joueur-en-cours')).toHaveText('À toi, Bruno');
  await attendreLExplosion(page, 'Bruno');

  // Recharger l'explosion ne la compte pas deux fois.
  await page.reload();
  await expect(page.getByTestId('texte-explosion')).toHaveText(
    'Elle était dans les mains de Bruno.',
  );
  await toucher(page, 'Manche suivante');
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');

  // Recharger l'écran de passage ne change ni la manche ni le joueur.
  await page.reload();
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Bruno');
  await toucher(page, 'Manche suivante');
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Bruno');
  // Alice et Chloé, ex æquo, se départagent : la bombe explose chez Chloé.
  await toucher(page, 'Manche suivante');
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Chloé');
  await toucher(page, 'Voir les résultats');
  const classement = ['1Alice3points', '1Chloé3points', '3Bruno0point'];
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice gagne la partie');
  expect(await lignesDuClassement(page)).toEqual(classement);

  // Retour arrière puis en avant depuis l'écran de fin : ni reprise proposée, ni points redonnés.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'La bombe', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);
  await page.goForward();
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice gagne la partie');
  expect(await lignesDuClassement(page)).toEqual(classement);
});

test('abandon en pleine partie : « Continuer la partie » ne change rien, abandonner ne donne aucun point', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaBombe(page);
  await lancerUnePartie(page, 3);
  await allumerLaMeche(page);
  await attendreLExplosion(page, 'Alice');
  await toucher(page, 'Manche suivante');
  const theme = await allumerLaMeche(page);

  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  const dialogue = page.getByRole('dialog');
  await expect(dialogue).toContainText('personne ne gagne');
  await dialogue.getByRole('button', { name: 'Continuer la partie' }).click();
  await expect(dialogue).toBeHidden();
  await expect(page.getByTestId('theme')).toHaveText(theme);
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');

  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await dialogue.getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  expect(await lignesDuClassement(page)).toEqual([]);

  // L'adresse de la partie ne la rouvre pas : retour à la configuration.
  await page.goto('./#/la-bombe/partie');
  await expect(page.getByRole('heading', { name: 'La bombe', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);
});
