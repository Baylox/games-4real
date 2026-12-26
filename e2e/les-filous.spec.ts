import { expect, test, type Page } from '@playwright/test';

import { CONTRATS, estRempli } from '../src/app/games/les-filous/domaine/contrats';
import type { Contrat } from '../src/app/games/les-filous/domaine/types';
import { nomDuContrat } from '../src/app/games/les-filous/ui/libelles';
import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';

const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Une tablée complète de longs prénoms, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = [
  'Marie-Christine',
  'Maximilien',
  'Jean-Baptiste',
  'Anne-Charlotte',
  'Bernadette',
];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

/** Ce qu'on vérifie à l'arrivée de chaque écran, dans les scénarios à 360 px. */
type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

const titre = (page: Page) => page.getByRole('heading', { level: 1 });

/** Toujours les mêmes tirages : le scénario se rejoue à l'identique. */
async function fixerLeHasard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    let etat = 20_261;
    Math.random = () => {
      etat = (etat * 48_271) % 2_147_483_647;
      return etat / 2_147_483_647;
    };
  });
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

async function commencerUnePartie(page: Page): Promise<void> {
  await fixerLeHasard(page);
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Les filous/ }).click();
  await expect(titre(page)).toHaveText('Les filous');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie des Filous – La Veillée');
}

/** Touche un bouton, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  const bouton = page.getByRole('button', { name: libelle, exact: true });
  // Le délai part de l'arrivée de l'écran : l'attendre avant d'avancer l'horloge.
  await expect(bouton).toBeVisible();
  await page.clock.fastForward(UN_INSTANT);
  await bouton.click();
}

/** Les prénoms dans l'ordre du jeu de cette manche, lus sur l'écran de la donne. */
async function ordreDuJeu(page: Page, prenoms: readonly string[]): Promise<string[]> {
  await expect(page.getByTestId('ordre')).toHaveCount(prenoms.length);
  const lignes = await page.getByTestId('ordre').allTextContents();
  return lignes.map((ligne) => prenoms.find((prenom) => ligne.trim().startsWith(prenom)) ?? '');
}

/** Chacun garde un contrat, tiré de son offre par `garder`. */
async function choisirLesContrats(
  page: Page,
  ordre: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<Map<string, Contrat>> {
  const contrats = new Map<string, Contrat>();
  await toucher(page, 'Les cartes sont données');
  for (const [rang, prenom] of ordre.entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    await expect(page.getByTestId('offre')).toHaveCount(0);
    await verifier(`passage-${rang + 1}`);
    await toucher(page, 'C’est moi');
    const offre = page.getByTestId('offre');
    await expect(offre).toHaveCount(2);
    const premier = (await offre.first().textContent()) ?? '';
    const contrat = CONTRATS.find((candidat) => premier.trim().startsWith(nomDuContrat(candidat)));
    expect(contrat, premier).toBeDefined();
    contrats.set(prenom, contrat as Contrat);
    await offre.first().click();
    await verifier(`contrat-${rang + 1}`);
    await toucher(page, 'Garder ce contrat');
  }
  await expect(titre(page)).toHaveText(`Qu’annonce ${ordre[0]}\u00a0?`);
  return contrats;
}

/** Chacun annonce un contrat, le vrai pour les `sinceres`, un autre pour les menteurs. */
async function annoncerTous(
  page: Page,
  ordre: readonly string[],
  contrats: ReadonlyMap<string, Contrat>,
  sinceres: readonly string[] = [],
): Promise<void> {
  for (const prenom of ordre) {
    await expect(titre(page)).toHaveText(`Qu’annonce ${prenom}\u00a0?`);
    const nom = nomDuContrat(contrats.get(prenom) as Contrat);
    const choix = page.getByTestId('annonce');
    await expect(choix).toHaveCount(CONTRATS.length);
    await page.clock.fastForward(UN_INSTANT);
    await (
      sinceres.includes(prenom) ? choix.filter({ hasText: nom }) : choix.filter({ hasNotText: nom })
    )
      .first()
      .click();
  }
  await expect(titre(page)).toHaveText('Les annonces');
}

/** Six plis où les contrats de `remplis` sont remplis, et eux seuls. */
function plisVoulus(
  prenoms: readonly string[],
  contrats: ReadonlyMap<string, Contrat>,
  remplis: readonly string[],
): number[] {
  for (let code = 0; code < prenoms.length ** 6; code += 1) {
    const plis = Array.from(
      { length: 6 },
      (_, rang) => Math.floor(code / prenoms.length ** rang) % prenoms.length,
    );
    const convient = prenoms.every(
      (prenom, id) =>
        estRempli(contrats.get(prenom) as Contrat, id, plis, prenoms.length) ===
        remplis.includes(prenom),
    );
    if (convient) {
      return plis;
    }
  }
  throw new Error(`Aucune suite de plis pour ${JSON.stringify([...contrats])}`);
}

async function ramasser(page: Page, prenom: string): Promise<void> {
  await page.clock.fastForward(UN_INSTANT);
  await page.getByTestId('gagnant').filter({ hasText: prenom }).click();
}

async function jouerLesPlis(
  page: Page,
  prenoms: readonly string[],
  plis: readonly number[],
): Promise<void> {
  for (const [rang, gagnant] of plis.entries()) {
    await expect(titre(page)).toHaveText(`Pli ${rang + 1} sur 6`);
    await ramasser(page, prenoms[gagnant]);
  }
  await expect(titre(page)).toHaveText('Vérifiez les plis');
}

/** Chacun accuse le joueur que `viser` lui donne, de son vrai contrat ou d'un autre. */
async function accuserTous(
  page: Page,
  ordre: readonly string[],
  contrats: ReadonlyMap<string, Contrat>,
  viser: (accusateur: string) => { readonly cible: string; readonly juste: boolean },
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await toucher(page, 'Passer aux accusations');
  for (const [rang, accusateur] of ordre.entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${accusateur}`);
    await toucher(page, 'C’est moi');
    await expect(titre(page)).toHaveText('Qui accuses-tu\u00a0?');
    await expect(page.getByTestId('cible')).toHaveCount(ordre.length - 1);
    await verifier(`cible-${rang + 1}`);
    const { cible, juste } = viser(accusateur);
    await page.getByTestId('cible').filter({ hasText: cible }).click();
    await expect(titre(page)).toHaveText(`Quel est le contrat de ${cible}\u00a0?`);
    await verifier(`accusation-${rang + 1}`);
    const nom = nomDuContrat(contrats.get(cible) as Contrat);
    const choix = page.getByTestId('accusation');
    await (juste ? choix.filter({ hasText: nom }) : choix.filter({ hasNotText: nom }))
      .first()
      .click();
    await toucher(page, 'Accuser');
  }
}

/** Le verdict de chaque joueur, lu à la révélation, dans l'ordre où les contrats se dévoilent. */
async function lireLesVerdicts(
  page: Page,
  ordre: readonly string[],
  contrats: ReadonlyMap<string, Contrat>,
  verifier: Verification = rienAVerifier,
): Promise<Map<string, string>> {
  const verdicts = new Map<string, string>();
  for (const rang of ordre.keys()) {
    await expect(titre(page)).toContainText('Que cachait ');
    const question = (await titre(page).textContent()) ?? '';
    const prenom = ordre.find((nom) => question.includes(` ${nom}\u00a0?`)) ?? '';
    await verifier(`soupcons-${rang + 1}`);
    await toucher(page, 'Voir son contrat');
    await expect(titre(page)).toHaveText(
      `${prenom} avait ${nomDuContrat(contrats.get(prenom) as Contrat)}`,
    );
    await verifier(`revelation-${rang + 1}`);
    verdicts.set(prenom, (await page.getByTestId('verdict').textContent()) ?? '');
    await toucher(page, rang === ordre.length - 1 ? 'Voir le bilan' : 'Joueur suivant');
  }
  return verdicts;
}

test('une partie complète : un contrat réussi, un découvert, un raté, et des plis corrigés', async ({
  page,
}) => {
  test.slow();
  await commencerUnePartie(page);
  const [heros, decouvert, rate] = PRENOMS;
  const viser = (accusateur: string) => ({
    cible: accusateur === decouvert ? heros : decouvert,
    juste: accusateur === heros,
  });

  // Première manche.
  await expect(titre(page)).toHaveText('Manche 1');
  const ordre = await ordreDuJeu(page, PRENOMS);
  const contrats = await choisirLesContrats(page, ordre);

  // Le contrat se relit, puis se cache.
  await toucher(page, 'Relire mon contrat');
  await page.getByTestId('lecteur').filter({ hasText: rate }).click();
  await expect(page.getByTestId('contrat-relu')).toHaveCount(0);
  await toucher(page, 'Voir mon contrat');
  await expect(page.getByTestId('contrat-relu')).toContainText(
    nomDuContrat(contrats.get(rate) as Contrat),
  );
  await toucher(page, 'Cacher mon contrat');
  await expect(page.getByTestId('contrat-relu')).toHaveCount(0);
  await annoncerTous(page, ordre, contrats, [heros]);

  // Une annonce mal notée se corrige.
  const nomDuHeros = nomDuContrat(contrats.get(heros) as Contrat);
  const annonceDuHeros = page.getByTestId('annonce-notee').filter({ hasText: heros });
  for (const juste of [false, true]) {
    await page.clock.fastForward(UN_INSTANT);
    await annonceDuHeros.click();
    await page.clock.fastForward(UN_INSTANT);
    const choix = page.getByTestId('corriger-annonce');
    await choix
      .filter(juste ? { hasText: nomDuHeros } : { hasNotText: nomDuHeros })
      .first()
      .click();
    await (juste
      ? expect(annonceDuHeros).toContainText(nomDuHeros)
      : expect(annonceDuHeros).not.toContainText(nomDuHeros));
  }
  await toucher(page, 'Jouer les plis');

  // Une erreur vue tout de suite s'annule ; une autre, vue au compte, se corrige.
  const plis = plisVoulus(PRENOMS, contrats, [heros, decouvert]);
  await ramasser(page, PRENOMS[(plis[0] + 1) % 3]);
  await expect(titre(page)).toHaveText('Pli 2 sur 6');
  await toucher(page, 'Annuler le dernier pli');
  const avecUneErreur = [...plis];
  avecUneErreur[3] = (plis[3] + 1) % 3;
  await jouerLesPlis(page, PRENOMS, avecUneErreur);
  await expect(page.getByTestId('pli-note').nth(3)).toBeVisible();
  await page.clock.fastForward(UN_INSTANT);
  await page.getByTestId('pli-note').nth(3).click();
  await expect(page.getByTestId('question-correction')).toHaveText('Qui a ramassé le pli 4\u00a0?');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByTestId('corriger').filter({ hasText: PRENOMS[plis[3]] }).click();
  await expect(page.getByTestId('pli-note').nth(3)).toHaveText(`Pli 4\u00a0: ${PRENOMS[plis[3]]}`);
  await toucher(page, 'Le compte est bon');

  await expect(titre(page)).toHaveText('Qui cache quoi\u00a0?');
  await accuserTous(page, ordre, contrats, viser);
  const verdicts = await lireLesVerdicts(page, ordre, contrats);
  expect(Object.fromEntries(verdicts)).toEqual({
    [heros]: 'Contrat réussi',
    [decouvert]: 'Contrat découvert',
    [rate]: 'Contrat raté',
  });
  expect([...verdicts.keys()], 'le plus accusé en dernier').toEqual([rate, heros, decouvert]);
  await expect(titre(page)).toHaveText('Bilan de la manche 1');
  await expect(page.getByTestId('texte-bilan')).toHaveText(
    'Le premier à 7 points gagne la partie.',
  );
  await expect(page.getByTestId('points')).toHaveText([
    new RegExp(`${heros}\\s*5 points`),
    new RegExp(`${decouvert}\\s*2 points`),
    new RegExp(`${rate}\\s*0 point`),
  ]);
  await toucher(page, 'Manche suivante');

  // Seconde manche : elle s'ouvre par le voisin, et le même joueur gagne la partie.
  await expect(titre(page)).toHaveText('Manche 2');
  const suivant = await ordreDuJeu(page, PRENOMS);
  expect(suivant).toEqual([...ordre.slice(1), ordre[0]]);
  const seconds = await choisirLesContrats(page, suivant);
  await annoncerTous(page, suivant, seconds);
  await toucher(page, 'Jouer les plis');
  await jouerLesPlis(page, PRENOMS, plisVoulus(PRENOMS, seconds, [heros, decouvert]));
  await toucher(page, 'Le compte est bon');
  await accuserTous(page, suivant, seconds, viser);
  await lireLesVerdicts(page, suivant, seconds);
  await expect(page.getByTestId('texte-bilan')).toHaveText('La partie est jouée.');
  await toucher(page, 'Voir la fin');
  await expect(titre(page)).toHaveText(`${heros} gagne la partie`);
  await page.getByText('Manche 1', { exact: true }).click();
  await expect(page.getByTestId('manche').first()).toContainText(
    `A accusé ${decouvert}\u00a0: ${nomDuContrat(contrats.get(decouvert) as Contrat)}. C’était juste.`,
  );

  await expect(page.getByTestId('points').first()).toContainText('9 points');

  // La fin survit à un rechargement. Ces points ne sortent pas de la partie : rien au classement, rien à reprendre.
  await page.reload();
  await expect(titre(page)).toHaveText(`${heros} gagne la partie`);
  await toucher(page, 'Retour à l’accueil');
  await expect(titre(page)).toHaveText('La Veillée');
  expect(await lignesDuClassement(page)).toEqual([]);
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Rejouer aux Filous' })).toBeVisible();
});

test('un rechargement à chaque étape reprend au même endroit, sans rien révéler', async ({
  page,
}) => {
  test.slow();
  await commencerUnePartie(page);

  /** Aucun contrat à l'écran après le rechargement, sauf ceux que la table a entendus. */
  const recharger = async (attendu: string, entendus = 0): Promise<void> => {
    await page.reload();
    await expect(titre(page)).toHaveText(attendu);
    await expect(page.getByText(/^Annonce\s:|\. Annonce\s:/)).toHaveCount(entendus);
    if (entendus > 0) {
      return;
    }
    const texte = await page.locator('body').innerText();
    for (const contrat of CONTRATS) {
      expect(texte, attendu).not.toContain(nomDuContrat(contrat));
    }
  };

  await recharger('Manche 1');
  const ordre = await ordreDuJeu(page, PRENOMS);
  await toucher(page, 'Les cartes sont données');

  // L'offre dévoilée se referme, et reste la même.
  await toucher(page, 'C’est moi');
  await expect(page.getByTestId('offre')).toHaveCount(2);
  const offre = await page.getByTestId('offre').allTextContents();
  await page.getByTestId('offre').first().click();
  await recharger(`Passe le téléphone à ${ordre[0]}`);
  await toucher(page, 'C’est moi');
  await expect(page.getByTestId('offre')).toHaveText(offre);
  await expect(page.getByRole('button', { name: 'Garder ce contrat' })).toBeDisabled();
  for (const prenom of ordre) {
    if (prenom !== ordre[0]) {
      await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
      await toucher(page, 'C’est moi');
    }
    await page.getByTestId('offre').first().click();
    await toucher(page, 'Garder ce contrat');
  }

  // Les annonces déjà notées restent notées.
  for (const prenom of ordre) {
    await page.reload();
    await expect(titre(page)).toHaveText(`Qu’annonce ${prenom}\u00a0?`);
    await toucher(page, 'Le jumeau');
  }
  await recharger('Les annonces', PRENOMS.length);
  await toucher(page, 'Jouer les plis');
  await ramasser(page, 'Bruno');
  await recharger('Pli 2 sur 6');
  await expect(page.getByTestId('dernier-pli')).toHaveText('Pli 1\u00a0: Bruno.');
  for (const prenom of ['Alice', 'Chloé', 'Alice', 'Bruno', 'Alice']) {
    await ramasser(page, prenom);
  }
  await recharger('Vérifiez les plis');
  await toucher(page, 'Le compte est bon');
  await recharger('Qui cache quoi\u00a0?', PRENOMS.length);
  await toucher(page, 'Passer aux accusations');
  await toucher(page, 'C’est moi');
  await page.getByTestId('cible').first().click();
  await page.getByTestId('accusation').first().click();
  await recharger(`Passe le téléphone à ${ordre[0]}`);

  // Depuis l'accueil aussi.
  await page.goto('./');
  await expect(page.getByText('Une partie des Filous est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  for (const prenom of ordre) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    await toucher(page, 'C’est moi');
    await page.getByTestId('cible').first().click();
    await page.getByTestId('accusation').first().click();
    await toucher(page, 'Accuser');
  }

  // Une révélation rechargée montre toujours le même contrat.
  await expect(titre(page)).toContainText('Que cachait ');
  await toucher(page, 'Voir son contrat');
  await expect(titre(page)).toContainText(' avait ');
  const devoile = (await titre(page).textContent()) ?? '';
  await page.reload();
  await expect(titre(page)).toHaveText(devoile);
});

test('une manche enregistrée sans annonces se finit avec l’ancien décompte', async ({ page }) => {
  test.slow();
  await commencerUnePartie(page);
  const ordre = await ordreDuJeu(page, PRENOMS);
  const contrats = await choisirLesContrats(page, ordre);
  await annoncerTous(page, ordre, contrats, PRENOMS);
  await toucher(page, 'Jouer les plis');
  await page.evaluate(() => {
    const cle = Object.keys(localStorage).find((nom) => nom.includes('les-filous:session'));
    if (cle === undefined) {
      throw new Error('Aucune partie enregistrée');
    }
    const session = JSON.parse(localStorage.getItem(cle) ?? '{}') as {
      manches: Record<string, unknown>[];
    };
    delete session.manches[0]['annonces'];
    localStorage.setItem(cle, JSON.stringify(session));
  });
  await page.reload();
  const [heros, autre] = PRENOMS;
  await jouerLesPlis(page, PRENOMS, plisVoulus(PRENOMS, contrats, [heros]));
  await toucher(page, 'Le compte est bon');
  await accuserTous(page, ordre, contrats, (accusateur) => ({
    cible: accusateur === autre ? heros : autre,
    juste: false,
  }));
  await lireLesVerdicts(page, ordre, contrats);
  await expect(page.getByTestId('points').filter({ hasText: heros })).toContainText('3 points');
  await toucher(page, 'Manche suivante');
  await expect(titre(page)).toHaveText('Manche 2');
});

test('une partie enregistrée avec les anciennes règles se ferme sans dégât', async ({ page }) => {
  await commencerUnePartie(page);
  await page.evaluate(() => {
    const cle = Object.keys(localStorage).find((nom) => nom.includes('les-filous:session'));
    if (cle === undefined) {
      throw new Error('Aucune partie enregistrée');
    }
    const session = JSON.parse(localStorage.getItem(cle) ?? '{}') as Record<string, unknown>;
    const configuration = session['configuration'] as object;
    localStorage.setItem(
      cle,
      JSON.stringify({
        ...session,
        version: 1,
        configuration: { ...configuration, objectif: 2 },
      }),
    );
  });
  await page.reload();
  await expect(titre(page)).toHaveText('Les filous');
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);
  await page.goto('./');
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  await page.goto('./#/les-filous');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(titre(page)).toHaveText('Manche 1');
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms', () => {
  const LARGEUR = 360;
  const HAUTEUR = 740;
  test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

  interface Defauts {
    readonly motsCoupes: string[];
    readonly horsEcran: string[];
    readonly horsDeLeurBoite: string[];
  }

  /** Un mot ne se coupe qu'à une espace ou après un trait d'union ; un texte reste dans sa boîte. */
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
        const boite = (parent.closest('.face-carte') ?? parent).getBoundingClientRect();
        const segment = /[^ \t\r\n-]+-?/g;
        for (let mot = segment.exec(texte); mot !== null; mot = segment.exec(texte)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, mot.index);
          etendue.setEnd(noeud, mot.index + mot[0].length);
          const rectangles = Array.from(etendue.getClientRects()).filter((r) => r.width > 0);
          if (new Set(rectangles.map((rectangle) => Math.round(rectangle.top))).size > 1) {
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

  /** Lecture facile : rien en italique ni tout en capitales, et tout texte courant à gauche. */
  function defautsDeLecture(page: Page): Promise<string[]> {
    return page.evaluate(() => {
      const defauts: string[] = [];
      for (const element of document.querySelectorAll('h1, h2, p, li, summary, span')) {
        const texte = element.textContent?.trim() ?? '';
        if (texte === '' || !element.checkVisibility() || element.closest('.bouton') !== null) {
          continue;
        }
        const style = getComputedStyle(element);
        if (
          style.fontStyle === 'italic' ||
          style.textTransform === 'uppercase' ||
          !['start', 'left'].includes(style.textAlign)
        ) {
          defauts.push(texte);
        }
      }
      return defauts;
    });
  }

  for (const mode of AFFICHAGES) {
    test(`affichage ${mode} : chaque écran s’ouvre en haut, se lit sans effort et rien ne dépasse`, async ({
      page,
    }, info) => {
      test.slow();
      await fixerLeHasard(page);
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
      await page.goto('./#/les-filous');
      await expect(titre(page)).toHaveText('Les filous');

      const verifier: Verification = async (nom) => {
        const fenetre = nom.startsWith('fenetre-');
        if (!fenetre) {
          expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
        }
        await page.evaluate(() =>
          Promise.all(
            document.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
          ),
        );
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
        expect(await defautsDeLecture(page), nom).toEqual([]);
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`), fullPage: !fenetre });
      };

      await verifier('configuration');
      await page.getByText('Les règles du jeu').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('regles');
      await page.getByRole('button', { name: 'Lancer la partie' }).click();
      await expect(titre(page)).toHaveText('Manche 1');
      await verifier('donne');
      await toucher(page, 'Les 6 contrats');
      await verifier('fenetre-contrats');
      await toucher(page, 'Fermer');

      const ordre = await ordreDuJeu(page, PRENOMS_LONGS);
      const contrats = await choisirLesContrats(page, ordre, verifier);
      await verifier('annonce');
      // Les six contrats sont à l'écran sans défiler, même en grand texte.
      const jumeau = await page.getByTestId('annonce').last().boundingBox();
      expect((jumeau?.y ?? HAUTEUR) + (jumeau?.height ?? 0)).toBeLessThanOrEqual(HAUTEUR);
      await toucher(page, 'Relire mon contrat');
      await verifier('fenetre-relecture');
      await page.getByTestId('lecteur').first().click();
      await toucher(page, 'Voir mon contrat');
      await verifier('fenetre-contrat-relu');
      await toucher(page, 'Cacher mon contrat');
      await annoncerTous(page, ordre, contrats, PRENOMS_LONGS.slice(0, 2));
      await verifier('annonces');
      await page.clock.fastForward(UN_INSTANT);
      await page.getByTestId('annonce-notee').first().click();
      await verifier('fenetre-corriger-annonce');
      await toucher(page, 'Fermer');

      await toucher(page, 'Jouer les plis');
      await expect(titre(page)).toHaveText('Pli 1 sur 6');
      await verifier('plis');
      // Tous les prénoms à toucher sont à l'écran sans défiler.
      const dernier = await page.getByTestId('gagnant').last().boundingBox();
      expect((dernier?.y ?? HAUTEUR) + (dernier?.height ?? 0)).toBeLessThanOrEqual(HAUTEUR);
      await jouerLesPlis(page, PRENOMS_LONGS, [0, 1, 1, 2, 3, 0]);
      await verifier('compte');
      await page.clock.fastForward(UN_INSTANT);
      await page.getByTestId('pli-note').first().click();
      await verifier('fenetre-correction');
      await toucher(page, 'Fermer');
      await toucher(page, 'Le compte est bon');
      await expect(titre(page)).toHaveText('Qui cache quoi\u00a0?');
      await verifier('debat');
      // Les cinq annonces se lisent au-dessus du bouton. En lecture facile ou en grand texte, on défile.
      if (mode === 'habituel' || mode === 'fort-contraste') {
        const derniere = await page.getByTestId('compte').last().boundingBox();
        const bouton = await page
          .getByRole('button', { name: 'Passer aux accusations' })
          .boundingBox();
        expect((derniere?.y ?? HAUTEUR) + (derniere?.height ?? 0)).toBeLessThanOrEqual(
          (bouton?.y ?? 0) - 8,
        );
      }
      await accuserTous(
        page,
        ordre,
        contrats,
        (accusateur) => ({
          cible: PRENOMS_LONGS[accusateur === PRENOMS_LONGS[0] ? 1 : 0],
          juste: false,
        }),
        verifier,
      );
      await lireLesVerdicts(page, ordre, contrats, verifier);
      await expect(titre(page)).toHaveText('Bilan de la manche 1');
      await verifier('bilan');
    });
  }
});
