import { expect, test, type Page } from '@playwright/test';

import lieux from '../src/app/games/les-complices/data/alibis.json' with { type: 'json' };
import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';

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

/**
 * Touche un bouton, une fois passé le délai anti double toucher. Ce délai part de l'arrivée de
 * l'écran : avancer l'horloge avant, juste après un rechargement, ferait ignorer le toucher.
 */
async function toucher(page: Page, libelle: string): Promise<void> {
  const bouton = page.getByRole('button', { name: libelle, exact: true });
  await expect(bouton).toBeVisible();
  await page.clock.fastForward(UN_INSTANT);
  await bouton.click();
}

/** Le joueur maintient le bouton : sa carte n'est à l'écran que le temps de l'appui. */
async function lireSaCarte(
  page: Page,
  pendantLAppui: () => Promise<void> = async () => undefined,
): Promise<Carte> {
  const carte = page.getByTestId('carte');
  const bouton = page.getByTestId('bouton-mot');
  await expect(carte).toHaveCount(0);
  // Appuyé dès l'arrivée de l'écran, le bouton ne montrerait rien : double toucher.
  await page.clock.fastForward(UN_INSTANT);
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
  await toucher(page, 'Ouvrir la discussion');
  await expect(page.getByTestId('moment')).toHaveText('Première discussion');
  await expect(titre(page)).toHaveText('Qui sont les deux complices\u00a0?');
  await expect(page.getByText('Vous pouvez dire où vous étiez, en vrai ou en faux.')).toBeVisible();
  await verifier('premiere-discussion');
  await toucher(page, 'Dernier mot');
  await expect(page.getByTestId('moment')).toHaveText('Mot 3 sur 3');
  await expect(page.getByText('Chacun redit ses deux premiers mots')).toBeVisible();
  await verifier('dernier-mot');
  await toucher(page, 'Dernière discussion');
  await expect(page.getByTestId('moment')).toHaveText('Dernière discussion');
  await verifier('derniere-discussion');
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

const verite = ([un, deux]: Vote): RegExp =>
  new RegExp(`^\\s*${un}\\s+et\\s+${deux}\\s+étaient complices\\s*$`);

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

  await expect(titre(page)).toHaveText(verite(complices));
  await expect(page.getByTestId('alibi-commun')).toContainText(
    cartes.get(complices[0])?.lieu ?? '',
  );
  await expect(page.getByTestId('piege')).toHaveCount(0);
  expect(await lignes(page, 'compte')).toEqual([
    `Ont trouvé la paire : ${complices[0]} et ${complices[1]} chez les complices, ${temoin} chez les innocents.`,
  ]);
  expect(await lignes(page, 'verdict')).toEqual(['Deux contre un : les complices gagnent.']);
  expect(await lignes(page, 'alibi')).toEqual(
    PRENOMS.map((prenom) => `${prenom} ${cartes.get(prenom)?.lieu}`),
  );

  // La fin survit à un rechargement, puis « Rejouer » distribue d'autres alibis.
  await page.reload();
  await expect(titre(page)).toHaveText(verite(complices));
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
  await expect(titre(page)).toHaveText(verite(complices));
  expect(await lignes(page, 'verdict')).toEqual(['Deux partout : les innocents gagnent.']);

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
  const cartes = await lireToutesLesCartes(page, PRENOMS);
  const { complices, innocents } = camps(cartes);
  await discuter(page);
  const menteur = innocents[1];
  await toutLeMondeVote(page, PRENOMS, (prenom) =>
    complices.includes(prenom) ? [prenom, menteur] : [innocents[0], innocents[2]],
  );
  await expect(titre(page)).toHaveText(verite(complices));
  expect(await lignes(page, 'piege')).toEqual([
    `${complices[0]} et ${complices[1]} ont pris ${menteur} pour l’autre complice. ${menteur} était ${cartes.get(menteur)?.lieu}.`,
  ]);
  expect(await lignes(page, 'compte')).toEqual(['Personne n’a trouvé la paire.']);
  expect(await lignes(page, 'verdict')).toEqual(['Zéro partout : les innocents gagnent.']);
});

test('une partie enregistrée dans l’ancien ordre se termine normalement, où qu’elle en soit', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  const { complices } = camps(await lireToutesLesCartes(page, PRENOMS));
  await expect(page.getByTestId('moment')).toHaveText('Mot 1 sur 3');
  const reprendreA = async (etape: object): Promise<void> => {
    await page.evaluate((ancienneEtape) => {
      const cle = 'games-4real:v1:les-complices:session';
      const session = JSON.parse(localStorage.getItem(cle) ?? '{}');
      session.questions = ['Un bruit', 'Une couleur', 'Une chose interdite'];
      session.etape = ancienneEtape;
      localStorage.setItem(cle, JSON.stringify(session));
    }, etape);
    await page.reload();
  };

  await reprendreA({ phase: 'question', numero: 2 });
  await expect(titre(page)).toHaveText('Une chose interdite');
  await toucher(page, 'Dernière discussion');
  await expect(page.getByRole('button', { name: 'Passer au vote' })).toBeVisible();

  await reprendreA({ phase: 'debat' });
  await toucher(page, 'Passer au vote');
  await toutLeMondeVote(page, PRENOMS, () => complices);
  await expect(titre(page)).toHaveText(verite(complices));
});

test('un rechargement à chaque étape reprend au même endroit, sans rien révéler', async ({
  page,
}) => {
  test.slow();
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
  await toucher(page, 'Dernière discussion');
  await toucher(page, 'Passer au vote');
  await toutLeMondeVote(page, PRENOMS, () => complices);
  await expect(titre(page)).toHaveText(verite(complices));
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

  for (const mode of AFFICHAGES) {
    test(`affichage ${mode} : chaque écran se lit sans effort, rien ne dépasse`, async ({
      page,
    }, info) => {
      test.slow();
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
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
            .evaluate(
              (contenu) => contenu.scrollHeight - (contenu.parentElement?.clientHeight ?? 0),
            );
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
      await expect(titre(page)).toHaveText(verite(complices));
      await page.getByText('Tous les votes').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('fin');
      await page.screenshot({ path: info.outputPath(`${mode}-fin-entiere.png`), fullPage: true });
    });

    test(`affichage ${mode} : le lieu le plus long tient sur la carte, et rien ne dit le camp de loin`, async ({
      page,
    }, info) => {
      test.slow();
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
      await page.goto('./#/les-complices');
      await lancer(page);
      const missions = new Set<number>();
      for (const lieu of ['dans un ascenseur en panne', 'dans un refuge de montagne']) {
        for (const complices of [
          [0, 1],
          [2, 3],
        ]) {
          await page.evaluate(
            ([alibi, paire]) => {
              const cle = 'games-4real:v1:les-complices:session';
              const session = JSON.parse(localStorage.getItem(cle) ?? '{}');
              session.complices = paire;
              session.alibis = session.alibis.map(() => alibi);
              localStorage.setItem(cle, JSON.stringify(session));
            },
            [lieu, complices] as const,
          );
          await page.reload();
          await expect(titre(page)).toHaveText(passeA(PRENOMS_LONGS[0]));
          await page.evaluate(() => document.fonts.ready);
          const bouton = await page.getByTestId('bouton-mot').boundingBox();
          const nom = `${lieu}, ${complices.includes(0) ? 'complice' : 'innocent'}`;
          expect
            .soft((bouton?.y ?? 0) + (bouton?.height ?? HAUTEUR), nom)
            .toBeLessThanOrEqual(HAUTEUR);
          await lireSaCarte(page, async () => {
            const carte = page.getByTestId('carte');
            const mesures = await carte.evaluate((contenu) => ({
              contenu: contenu.scrollHeight,
              place: contenu.parentElement?.clientHeight ?? 0,
              mission: contenu.lastElementChild?.clientHeight ?? 0,
            }));
            expect.soft(mesures.contenu, nom).toBeLessThanOrEqual(mesures.place);
            missions.add(mesures.mission);
            await page.screenshot({
              path: info.outputPath(`${mode}-long-${nom.replaceAll(' ', '-')}.png`),
            });
          });
        }
      }
      expect.soft(missions.size, 'missions de même hauteur').toBe(1);
    });
  }

  /** De longs alibis de la famille, jusqu'à la longueur maximale, autour de longs prénoms. */
  const ALIBIS_DE_LA_FAMILLE = [
    'dans la vieille 4L de tonton Jean-Pierre',
    'au repas de famille de tante Bernadette',
    'sur le canapé-lit de tonton Maximilien',
    'dans la caravane de Marie-Christine',
  ];

  for (const mode of AFFICHAGES) {
    test(`affichage ${mode} : les alibis de la famille s’écrivent, se cochent et sortent sur les cartes`, async ({
      page,
    }, info) => {
      test.slow();
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
      // Aléa maîtrisé : l'appareil a déjà montré tous les alibis du jeu, ceux de la famille sortent
      // donc en premier. Cinq joueurs, quatre alibis : chaque carte en porte un.
      await page.evaluate((alibis) => {
        localStorage.setItem(
          'games-4real:v1:les-complices:deja-vus',
          JSON.stringify({ alibis, questions: [], relances: [] }),
        );
      }, lieux.alibis);

      const verifier = async (nom: string): Promise<void> => {
        await page.evaluate(() =>
          Promise.all(
            document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
          ),
        );
        expect(await defautsDeLecture(page), nom).toEqual([]);
        expect
          .soft(
            await page.evaluate(
              () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
            ),
            `largeur : ${nom}`,
          )
          .toBeLessThanOrEqual(0);
        if (nom.startsWith('carte-')) {
          const depassement = await page
            .getByTestId('carte')
            .evaluate(
              (contenu) => contenu.scrollHeight - (contenu.parentElement?.clientHeight ?? 0),
            );
          expect(depassement, nom).toBeLessThanOrEqual(0);
        }
        if (nom.startsWith('lecture-')) {
          const bouton = await page.getByTestId('bouton-mot').boundingBox();
          expect((bouton?.y ?? 0) + (bouton?.height ?? HAUTEUR), nom).toBeLessThanOrEqual(HAUTEUR);
        }
        await page.screenshot({ path: info.outputPath(`${mode}-alibis-famille-${nom}.png`) });
      };

      await page.goto('./#/les-complices');
      const volet = page.getByTestId('volet-alibis');
      const option = volet.getByRole('checkbox', { name: /^Avec les alibis de la famille/ });
      await volet.locator('summary').click();
      await expect(page.getByTestId('resume-alibis')).toHaveText('Les alibis du jeu');
      await expect(option).toHaveCount(0);

      await volet.getByRole('link', { name: 'Alibis de la famille', exact: true }).click();
      await expect(page).toHaveTitle('Alibis de la famille – La Veillée');
      await verifier('ecran-vide');
      const champ = page.getByLabel('Nouvel alibi');
      for (const alibi of ALIBIS_DE_LA_FAMILLE) {
        await champ.fill(alibi);
        await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
      }
      await expect(page.getByTestId('texte-alibi')).toHaveText(ALIBIS_DE_LA_FAMILLE);
      // Un alibi du jeu, écrit autrement : refusé, en clair, sous le champ.
      await champ.fill('AU CASINO');
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
      await expect(page.getByTestId('erreur-alibi')).toHaveText(
        '\u00ab\u00a0au casino\u00a0\u00bb est déjà un alibi du jeu.',
      );
      await expect(page.getByTestId('alibi-famille')).toHaveCount(ALIBIS_DE_LA_FAMILLE.length);
      await verifier('ecran-refus');

      await page.getByRole('link', { name: 'Revenir aux Complices' }).click();
      await expect(titre(page)).toHaveText('Les complices');
      await volet.locator('summary').click();
      await expect(option).not.toBeChecked();
      await option.check();
      await expect(page.getByTestId('resume-alibis')).toHaveText('Avec les alibis de la famille');
      await verifier('configuration');

      await lancer(page);
      const cartes = await lireToutesLesCartes(page, PRENOMS_LONGS, verifier);
      camps(cartes);
      const lus = [...cartes.values()].map((carte) => carte.lieu);
      expect(
        lus.every((lieu) => ALIBIS_DE_LA_FAMILLE.includes(lieu)),
        lus.join(' | '),
      ).toBe(true);
      expect(new Set(lus).size).toBe(ALIBIS_DE_LA_FAMILLE.length);
    });
  }
});
