import { expect, test, type Page } from '@playwright/test';

import { lignesDuClassement } from './classement';

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = [
  'Marie-Christine',
  'Maximilien',
  'Jean-Baptiste',
  'Anne-Charlotte',
  'Bernadette',
];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

interface Carte {
  readonly camp: string;
  readonly lieu: string;
}

type Cartes = ReadonlyMap<string, Carte>;
type Vote = readonly [string, string];

/** Ce qu'on vérifie à l'arrivée de chaque écran, dans les scénarios à 360 px. */
type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

const titre = (page: Page) => page.getByRole('heading', { level: 1 });

/** Le prénom suit sa couleur, dans son propre élément. */
const passeA = (prenom: string): RegExp =>
  new RegExp(`^\\s*Passe le téléphone à\\s+${prenom}\\s*$`);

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

async function commencerUnePartie(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.clock.install();
  await inscrireLesJoueurs(page, prenoms);
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Les complices/ }).click();
  await expect(titre(page)).toHaveText('Les complices');
  await lancer(page);
}

async function lancer(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie des Complices – La Veillée');
}

/** Touche un bouton, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: libelle, exact: true }).click();
}

/** Le joueur maintient le bouton : sa carte n'est à l'écran que le temps de l'appui. */
async function lireSaCarte(
  page: Page,
  pendantLAppui: () => Promise<void> = async () => undefined,
): Promise<Carte> {
  const carte = page.getByTestId('carte');
  const bouton = page.getByTestId('bouton-mot');
  await expect(carte).toHaveCount(0);
  await bouton.hover();
  const avant = await bouton.boundingBox();
  await page.mouse.down();
  const camp = (await carte.locator('> *').first().innerText()).trim();
  const lieu = (await page.getByTestId('lieu').innerText()).trim();
  // La carte qui s'ouvre ne fait pas bouger le bouton sous le doigt.
  expect(await bouton.boundingBox()).toEqual(avant);
  await pendantLAppui();
  await page.mouse.up();
  await expect(carte).toHaveCount(0);
  return { camp, lieu };
}

async function lireToutesLesCartes(
  page: Page,
  prenoms: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<Cartes> {
  const cartes = new Map<string, Carte>();
  for (const [rang, prenom] of prenoms.entries()) {
    await expect(titre(page)).toHaveText(passeA(prenom));
    await verifier(`lecture-${rang + 1}`);
    cartes.set(prenom, await lireSaCarte(page, () => verifier(`carte-${rang + 1}`)));
    await toucher(page, rang === prenoms.length - 1 ? 'Premier mot' : 'Joueur suivant');
  }
  return cartes;
}

async function discuter(page: Page, verifier: Verification = rienAVerifier): Promise<void> {
  await expect(page.getByTestId('moment')).toHaveText('Mot 1 sur 3');
  await verifier('consigne');
  await toucher(page, 'Mot suivant');
  await expect(page.getByTestId('moment')).toHaveText('Mot 2 sur 3');
  await toucher(page, 'Mot suivant');
  await expect(page.getByTestId('moment')).toHaveText('Mot 3 sur 3');
  await toucher(page, 'Ouvrir le débat');
  await expect(titre(page)).toHaveText('Qui sont les deux complices\u00a0?');
  await verifier('debat');
  await toucher(page, 'Passer au vote');
}

const choix = (page: Page, prenom: string) => page.getByTestId('choix').filter({ hasText: prenom });

async function voter(page: Page, vote: Vote, libelle: string): Promise<void> {
  for (const prenom of vote) {
    await choix(page, prenom).click();
  }
  await toucher(page, libelle);
}

async function toutLeMondeVote(
  page: Page,
  prenoms: readonly string[],
  voteDe: (prenom: string) => Vote,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  for (const [rang, prenom] of prenoms.entries()) {
    await expect(titre(page)).toHaveText(passeA(prenom));
    await expect(page.getByTestId('choix')).toHaveCount(prenoms.length);
    await expect(page.locator('[data-testid="choix"][aria-pressed="true"]')).toHaveCount(0);
    if (rang === 0) {
      await verifier('vote');
    }
    await voter(
      page,
      voteDe(prenom),
      rang === prenoms.length - 1 ? 'Finir le vote' : 'Joueur suivant',
    );
  }
  await expect(titre(page)).toHaveText('Tout le monde a voté');
  await verifier('depouillement');
  await toucher(page, 'Voir la vérité');
}

/** Les complices, dans l'ordre de la tablée, puis les innocents. */
function camps(cartes: Cartes): { complices: Vote; innocents: string[] } {
  const du = (camp: string): string[] =>
    [...cartes].filter(([, carte]) => carte.camp === camp).map(([prenom]) => prenom);
  const [un, deux, ...trop] = du('Complice');
  expect(trop).toEqual([]);
  expect(cartes.get(un)?.lieu).toBe(cartes.get(deux)?.lieu);
  return { complices: [un, deux], innocents: du('Innocent') };
}

/** Le texte affiché, espaces insécables ramenées à des espaces simples. */
const lignes = async (page: Page, testId: string): Promise<string[]> =>
  (await page.getByTestId(testId).allTextContents()).map((texte) =>
    texte.replace(/\s+/g, ' ').trim(),
  );

test('les complices gagnent : ils se trouvent, un seul innocent les a vus', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  const cartes = await lireToutesLesCartes(page, PRENOMS);
  const { complices, innocents } = camps(cartes);
  expect(new Set([...cartes.values()].map(({ lieu }) => lieu)).size).toBe(4);
  await discuter(page);
  const temoin = innocents[0];
  await toutLeMondeVote(page, PRENOMS, (prenom) =>
    complices.includes(prenom) || prenom === temoin ? complices : [complices[0], innocents[1]],
  );

  await expect(titre(page)).toHaveText('Les complices gagnent');
  await expect(page.getByTestId('chapeau-fin')).toHaveText(
    'Les deux complices se sont trouvés. Un seul innocent les a démasqués.',
  );
  await expect(page.getByTestId('alibi-commun')).toContainText(
    cartes.get(complices[0])?.lieu ?? '',
  );
  expect(await lignes(page, 'complice')).toEqual([
    `${complices[0]} a touché ${complices[1]}. C’est juste.`,
    `${complices[1]} a touché ${complices[0]}. C’est juste.`,
  ]);
  expect(await lignes(page, 'temoin')).toEqual([temoin]);
  expect(await lignes(page, 'alibi')).toEqual(
    PRENOMS.map((prenom) => `${prenom} ${cartes.get(prenom)?.lieu}`),
  );

  // La fin survit à un rechargement, puis « Rejouer » distribue d'autres alibis.
  await page.reload();
  await expect(titre(page)).toHaveText('Les complices gagnent');
  await toucher(page, 'Rejouer');
  const nouvelles = await lireToutesLesCartes(page, PRENOMS);
  const anciens = [...cartes.values()].map(({ lieu }) => lieu);
  expect([...nouvelles.values()].filter(({ lieu }) => anciens.includes(lieu))).toEqual([]);
});

test('les innocents gagnent : les complices se trouvent, mais deux innocents les démasquent', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  const { complices, innocents } = camps(await lireToutesLesCartes(page, PRENOMS));
  await discuter(page);
  await toutLeMondeVote(page, PRENOMS, (prenom) =>
    prenom === innocents[2] ? [innocents[0], innocents[1]] : complices,
  );
  await expect(titre(page)).toHaveText('Les innocents gagnent');
  await expect(page.getByTestId('chapeau-fin')).toHaveText(
    'Les deux complices se sont trouvés. 2 innocents les ont démasqués. À égalité, les innocents gagnent.',
  );
  await expect(page.getByTestId('temoin')).toHaveCount(2);

  // Le jeu ne rapporte aucun point : rien au classement, rien à reprendre.
  await toucher(page, 'Retour à l’accueil');
  await expect(titre(page)).toHaveText('La Veillée');
  expect(await lignesDuClassement(page)).toEqual([]);
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Rejouer aux Complices' }).click();
  await expect(titre(page)).toHaveText(passeA('Alice'));
});

test('les complices se trompent de partenaire : l’innocent qui les a trompés est à l’honneur', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  const { complices, innocents } = camps(await lireToutesLesCartes(page, PRENOMS));
  await discuter(page);
  const menteur = innocents[1];
  await toutLeMondeVote(page, PRENOMS, (prenom) =>
    complices.includes(prenom) ? [prenom, menteur] : [innocents[0], innocents[2]],
  );
  await expect(titre(page)).toHaveText('Les innocents gagnent');
  await expect(page.getByTestId('chapeau-fin')).toHaveText('Aucun complice n’a trouvé l’autre.');
  expect(await lignes(page, 'complice')).toEqual(
    complices.map((prenom) => `${prenom} a touché ${menteur}. C’est faux.`),
  );
  expect(await lignes(page, 'bluff')).toEqual([
    `${menteur} a trompé ${complices[0]} et ${complices[1]}.`,
  ]);
  await expect(page.getByTestId('temoin')).toHaveCount(0);
});

test('un rechargement à chaque étape reprend au même endroit, sans rien révéler', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  const recharger = async (attendu: string | RegExp): Promise<void> => {
    await page.reload();
    await expect(titre(page)).toHaveText(attendu);
    await expect(page.getByTestId('carte')).toHaveCount(0);
    await expect(page.locator('[data-testid="choix"][aria-pressed="true"]')).toHaveCount(0);
  };

  const carteDAlice = await lireSaCarte(page);
  await recharger(passeA('Alice'));
  expect(await lireSaCarte(page)).toEqual(carteDAlice);
  await toucher(page, 'Joueur suivant');
  await recharger(passeA('Bruno'));
  const cartes = new Map([
    ['Alice', carteDAlice],
    ...(await lireToutesLesCartes(page, PRENOMS.slice(1))),
  ]);
  const { complices } = camps(cartes);
  // L'écran de la consigne doit être arrivé avant qu'on en lise le titre.
  await expect(page.getByTestId('moment')).toHaveText('Mot 1 sur 3');
  const texteDeLaConsigne = await titre(page).innerText();
  await recharger(texteDeLaConsigne);

  // Emma relit sa carte pendant la discussion : elle seule se rouvre.
  await toucher(page, 'Relire une carte');
  await recharger('Qui veut relire sa carte\u00a0?');
  await page.clock.fastForward(UN_INSTANT);
  await choix(page, 'Emma').click();
  await recharger(passeA('Emma'));
  expect(await lireSaCarte(page)).toEqual(cartes.get('Emma'));
  await toucher(page, 'Reprendre la discussion');
  await expect(titre(page)).toHaveText(texteDeLaConsigne);

  await discuter(page);
  await voter(page, complices, 'Joueur suivant');
  await choix(page, 'Chloé').click();
  await recharger(passeA('Bruno'));

  // Depuis l'accueil aussi.
  await page.goto('./');
  await expect(page.getByText('Une partie des Complices est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText(passeA('Bruno'));
  for (const prenom of PRENOMS.slice(1)) {
    await voter(page, complices, prenom === 'Emma' ? 'Finir le vote' : 'Joueur suivant');
  }
  await recharger('Tout le monde a voté');
  await expect(page.getByText(cartes.get('Emma')?.lieu ?? '')).toHaveCount(0);
});

test('une partie enregistrée avec les deux questions d’avant se termine normalement', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  const { complices } = camps(await lireToutesLesCartes(page, PRENOMS));
  await expect(page.getByTestId('moment')).toHaveText('Mot 1 sur 3');
  await page.evaluate(() => {
    const cle = 'games-4real:v1:les-complices:session';
    const session = JSON.parse(localStorage.getItem(cle) ?? '{}');
    session.questions = ['Qui commandait là-bas\u00a0?', 'Qu’est-ce qui brillait\u00a0?'];
    session.premiers = [2, 0];
    localStorage.setItem(cle, JSON.stringify(session));
  });
  await page.reload();
  await expect(titre(page)).toHaveText('Qui commandait là-bas\u00a0?');
  await expect(page.getByTestId('moment')).toHaveText('Mot 1 sur 2');
  await toucher(page, 'Mot suivant');
  await toucher(page, 'Ouvrir le débat');
  await toucher(page, 'Passer au vote');
  await toutLeMondeVote(page, PRENOMS, () => complices);
  await expect(titre(page)).toHaveText('Les innocents gagnent');
});

test('un téléphone qui a joué à l’ancien quiz : ses adresses mènent au nouveau jeu, rien ne casse', async ({
  page,
}) => {
  const erreurs: string[] = [];
  page.on('pageerror', (erreur) => erreurs.push(erreur.message));
  await inscrireLesJoueurs(page, PRENOMS);
  await page.evaluate((prenoms) => {
    const partie = {
      jeu: 'le-complice',
      vainqueur: 'gagnant',
      joueurs: prenoms.map((prenom) => ({ prenom, role: 'joueur', tourElimination: null })),
    };
    const contenu = {
      'dernier-jeu': 'le-complice',
      'le-complice:session': {
        version: 1,
        configuration: { prenoms, manches: 3, complicePunissable: false },
        etape: { phase: 'quiz', joueur: 1, question: 2, passage: false },
      },
      'le-complice:reglages': { manches: 3, complicePunissable: true },
      'le-complice:familles-ecartees': ['geographie'],
      'le-complice:questions-posees': ['Combien de cœurs a une pieuvre ?'],
      scores: [{ prenom: 'Alice', points: 9 }],
      historique: [partie, partie],
      palmares: [
        {
          date: new Date('2026-12-20T22:00:00Z').getTime(),
          classement: [{ rang: 1, prenom: 'Chloé', points: 12 }],
          parties: [{ jeu: 'le-complice', nombre: 2 }],
        },
      ],
    };
    for (const [cle, valeur] of Object.entries(contenu)) {
      localStorage.setItem(`games-4real:v1:${cle}`, JSON.stringify(valeur));
    }
  }, PRENOMS);
  await page.goto('./');
  await page.reload();
  await expect(page.getByRole('link', { name: /^Les complices/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  await expect(page.getByTestId('rejouer')).toHaveCount(0);

  for (const adresse of ['le-complice', 'le-complice/partie', 'le-complice/rejouer']) {
    await page.goto('./#/joueurs');
    await expect(titre(page)).toHaveText('Les joueurs');
    await page.goto(`./#/${adresse}`);
    await expect(page).toHaveURL(/#\/les-complices$/);
    await expect(titre(page)).toHaveText('Les complices');
  }
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);

  // Les points et les soirées gagnés avant restent.
  await page.goto('./#/palmares');
  await expect(page.getByTestId('parties-soiree')).toHaveText(['2 parties au Complice']);
  await page.goto('./');
  expect(await lignesDuClassement(page)).toHaveLength(1);

  await page.goto('./#/les-complices');
  await lancer(page);
  await expect(titre(page)).toHaveText(passeA('Alice'));
  expect(erreurs).toEqual([]);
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
  }

  /** Mots coupés ou sortis de l'écran, et textes en italique, en capitales ou centrés hors boutons. */
  function defautsDeLecture(page: Page): Promise<string[]> {
    return page.evaluate((largeur) => {
      const defauts: string[] = [];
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
        const segment = /[^\s-]+-?/g;
        for (let mot = segment.exec(texte); mot !== null; mot = segment.exec(texte)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, mot.index);
          etendue.setEnd(noeud, mot.index + mot[0].length);
          const rectangles = Array.from(etendue.getClientRects()).filter((r) => r.width > 0);
          if (new Set(rectangles.map((rectangle) => Math.round(rectangle.top))).size > 1) {
            defauts.push(`coupé : ${mot[0]}`);
          }
          if (rectangles.some((r) => r.left < -0.5 || r.right > largeur + 0.5)) {
            defauts.push(`hors de l’écran : ${mot[0]}`);
          }
        }
        const style = getComputedStyle(parent);
        const centre = style.textAlign === 'center' && parent.closest('.bouton, button') === null;
        // La tablée de la configuration, commune à tous les jeux, a son propre style.
        if (parent.closest('app-tablee') === null) {
          if (style.fontStyle === 'italic' || style.textTransform === 'uppercase' || centre) {
            defauts.push(`style : ${texte.trim()}`);
          }
        }
      }
      return defauts;
    }, LARGEUR);
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : chaque écran se lit sans effort, rien ne dépasse`, async ({
      page,
    }, info) => {
      test.slow();
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLeMode(page, mode);
      await page.goto('./#/les-complices');
      await expect(titre(page)).toHaveText('Les complices');

      const verifier: Verification = async (nom) => {
        const carteOuverte = nom.startsWith('carte-');
        if (!carteOuverte) {
          expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
        }
        await page.evaluate(() =>
          Promise.all(
            document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
          ),
        );
        expect(await defautsDeLecture(page), nom).toEqual([]);
        if (carteOuverte) {
          const depassement = await page
            .getByTestId('carte')
            .evaluate((contenu) => contenu.scrollHeight - contenu.clientHeight);
          expect(depassement, nom).toBeLessThanOrEqual(0);
        }
        if (nom.startsWith('lecture-')) {
          const bouton = await page.getByTestId('bouton-mot').boundingBox();
          expect((bouton?.y ?? 0) + (bouton?.height ?? HAUTEUR), nom).toBeLessThanOrEqual(HAUTEUR);
        }
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`) });
      };

      await verifier('configuration');
      await page.getByText('Les règles du jeu').click();
      await verifier('regles');
      await page.screenshot({
        path: info.outputPath(`${mode}-regles-entieres.png`),
        fullPage: true,
      });
      await lancer(page);
      const { complices, innocents } = camps(
        await lireToutesLesCartes(page, PRENOMS_LONGS, verifier),
      );
      await toucher(page, 'Relire une carte');
      await verifier('choix-relecture');
      await toucher(page, 'Reprendre la discussion');
      await discuter(page, verifier);
      await choix(page, PRENOMS_LONGS[0]).click();
      await choix(page, PRENOMS_LONGS[2]).click();
      await verifier('vote-choisi');
      await choix(page, PRENOMS_LONGS[0]).click();
      await choix(page, PRENOMS_LONGS[2]).click();
      await toutLeMondeVote(
        page,
        PRENOMS_LONGS,
        (prenom) => (prenom === complices[1] ? [prenom, innocents[0]] : complices),
        verifier,
      );
      await expect(titre(page)).toHaveText('Les innocents gagnent');
      await page.getByText('Tous les votes').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('fin');
      await page.screenshot({ path: info.outputPath(`${mode}-fin-entiere.png`), fullPage: true });
    });
  }
});
