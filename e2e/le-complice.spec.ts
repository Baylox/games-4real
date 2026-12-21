import { expect, test, type Page } from '@playwright/test';
import donnees from '../src/app/games/le-complice/data/questions.json' with { type: 'json' };

interface Question {
  readonly question: string;
  readonly choix: readonly string[];
  readonly reponse: string;
}

const QUESTIONS: readonly Question[] = donnees.familles.flatMap((famille) => famille.questions);

const QUESTIONS_DE_GEOGRAPHIE: readonly Question[] =
  donnees.familles.find((famille) => famille.id === 'geographie')?.questions ?? [];

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Maximilien', 'Jean-Baptiste', 'Anne-Charlotte'];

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

async function ouvrirLeComplice(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Le complice/ }).click();
  await expect(page.getByRole('heading', { name: 'Le complice', level: 1 })).toBeVisible();
}

async function lancerUnePartie(page: Page, manches: 3 | 5): Promise<void> {
  await page.getByLabel(`${manches} manches`).check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie du Complice – Papillotes');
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
 * Le joueur qui tient le téléphone maintient le bouton sous la papillote pour lire son rôle. Le
 * rôle n'est dans la page ni avant ni après.
 */
async function lireSonRole(page: Page): Promise<boolean> {
  const role = page.getByTestId('role');
  const bouton = page.getByTestId('bouton-mot');
  await expect(role).toHaveCount(0);
  await bouton.hover();
  const avant = await bouton.boundingBox();
  await page.mouse.down();
  const texte = (await role.textContent()) ?? '';
  // Le papier qui s'ouvre ne fait pas bouger le bouton sous le doigt.
  expect(await bouton.boundingBox()).toEqual(avant);
  await page.mouse.up();
  await expect(role).toHaveCount(0);
  expect(texte).toMatch(/Tu es complice|Tu n’es pas complice/);
  return texte.includes('Tu es complice');
}

/** Le téléphone fait le tour : rend le prénom du complice, le seul à l'avoir lu. */
async function faireLireLesRoles(
  page: Page,
  prenoms: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<string> {
  const complices: string[] = [];
  for (const [rang, prenom] of prenoms.entries()) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    await verifier(`role-${rang + 1}`);
    if (await lireSonRole(page)) {
      complices.push(prenom);
    }
    await toucher(page, rang === prenoms.length - 1 ? 'Passer au quiz' : 'Joueur suivant');
  }
  expect(complices).toHaveLength(1);
  return complices[0];
}

/**
 * Chacun répond seul aux `parJoueur` questions (5, ou 3 à partir de 7 joueurs). `justes` : le nombre de premières questions auxquelles
 * le joueur répond juste, les suivantes étant fausses. Rend les scores lus par le scénario.
 */
async function repondreAuQuiz(
  page: Page,
  prenoms: readonly string[],
  complice: string,
  justes: (prenom: string) => number,
  verifier: Verification = rienAVerifier,
  parmi: readonly Question[] = QUESTIONS,
  parJoueur = 5,
): Promise<Map<string, number>> {
  const scores = new Map<string, number>();
  let serie: string[] | null = null;
  for (const prenom of prenoms) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    await expect(page.getByTestId('question')).toHaveCount(0);
    await verifier(`passage-quiz-${prenom}`);
    await toucher(page, `Je suis ${prenom}, je commence`);
    const enonces: string[] = [];
    let bonnes = 0;
    for (let rang = 0; rang < parJoueur; rang++) {
      await expect(page.getByTestId('numero-question')).toHaveText(
        `Question ${rang + 1} sur ${parJoueur}`,
      );
      await expect(page.getByTestId('joueur-quiz')).toHaveText(prenom);
      const enonce = (await page.getByTestId('question').textContent())?.trim() ?? '';
      const question = parmi.find((candidate) => candidate.question === enonce);
      expect(question, enonce).toBeDefined();
      if (question === undefined) {
        return scores;
      }
      enonces.push(enonce);
      const textes = (await page.getByTestId('texte-choix').allTextContents()).map((t) => t.trim());
      expect([...textes].sort()).toEqual([...question.choix].sort());
      const bonne = textes.indexOf(question.reponse);
      if (prenom === complice) {
        await expect(page.getByTestId('bonne-reponse')).toHaveCount(1);
        await expect(page.getByTestId('choix').nth(bonne).getByTestId('bonne-reponse')).toHaveCount(
          1,
        );
        await expect(page.getByTestId('conseil-complice')).toContainText(
          'Rate exprès une ou deux questions pour passer inaperçu',
        );
      } else {
        await expect(page.getByTestId('bonne-reponse')).toHaveCount(0);
        await expect(page.getByTestId('conseil-complice')).toHaveCount(0);
      }
      if (rang === 0) {
        await verifier(`question-${prenom}`);
      }
      const juste = rang < justes(prenom);
      await page.clock.fastForward(UN_INSTANT);
      await page
        .getByTestId('choix')
        .nth(juste ? bonne : (bonne + 1) % 3)
        .click();
      bonnes += juste ? 1 : 0;
    }
    // Les mêmes questions pour toute la table.
    serie ??= enonces;
    expect(enonces).toEqual(serie);
    scores.set(prenom, bonnes);
  }
  return scores;
}

/** Les scores affichés à toute la table, dans l'ordre de la tablée. */
async function verifierLesScores(page: Page, scores: ReadonlyMap<string, number>): Promise<void> {
  await expect(titre(page)).toHaveText('Les scores de la manche');
  const lignes = page.getByTestId('score');
  await expect(lignes).toHaveCount(scores.size);
  for (const [rang, [prenom, bonnes]] of [...scores].entries()) {
    await expect(lignes.nth(rang)).toContainText(prenom);
    await expect(lignes.nth(rang)).toContainText(`${bonnes}/5`);
  }
}

/**
 * Le téléphone fait le tour : chacun désigne en secret son suspect, et confirme. `votants` : ceux
 * qui votent maintenant, toute la tablée par défaut.
 */
async function voterTous(
  page: Page,
  prenoms: readonly string[],
  designer: (votant: string) => string,
  verifier: Verification = rienAVerifier,
  votants: readonly string[] = prenoms,
): Promise<void> {
  for (const votant of votants) {
    await expect(page.getByTestId('chapeau-vote')).toHaveText(
      `${votant}, désigne en secret ton suspect.`,
    );
    const suspects = page.getByTestId('suspect');
    await expect(suspects).toHaveCount(prenoms.length - 1);
    await expect(suspects.filter({ hasText: votant })).toHaveCount(0);
    await verifier(`vote-${votant}`);
    const suspect = designer(votant);
    await suspects.filter({ hasText: suspect }).click();
    await page.clock.fastForward(UN_INSTANT);
    await page
      .getByRole('dialog')
      .getByRole('button', { name: `Désigner ${suspect}`, exact: true })
      .click();
  }
}

/** Démasqué : tous désignent le complice, qui désigne son voisin. */
function toutLeMondeTrouve(prenoms: readonly string[], complice: string) {
  return (votant: string): string =>
    votant === complice ? (prenoms.find((prenom) => prenom !== complice) ?? '') : complice;
}

/** Inaperçu : personne ne désigne le complice. */
function personneNeTrouve(prenoms: readonly string[], complice: string) {
  return (votant: string): string =>
    prenoms.find((prenom) => prenom !== complice && prenom !== votant) ?? '';
}

interface Manche {
  readonly complice: string;
  readonly points: Map<string, number>;
}

/**
 * Une manche entière, du tour des rôles à la révélation. Le complice répond juste à tout ; les
 * autres à leurs `justes` premières questions. Rend les points de la manche.
 */
async function jouerUneManche(
  page: Page,
  prenoms: readonly string[],
  demasque: boolean,
  verifier: Verification = rienAVerifier,
  parmi: readonly Question[] = QUESTIONS,
): Promise<Manche> {
  const complice = await faireLireLesRoles(page, prenoms, verifier);
  const justes = (prenom: string): number =>
    prenom === complice ? 5 : [3, 2, 4, 5][prenoms.indexOf(prenom)];
  const scores = await repondreAuQuiz(page, prenoms, complice, justes, verifier, parmi);
  await verifierLesScores(page, scores);
  await verifier('scores');
  await toucher(page, 'Passer au vote');
  const designer = (demasque ? toutLeMondeTrouve : personneNeTrouve)(prenoms, complice);
  await voterTous(page, prenoms, designer, verifier);

  await expect(page.getByTestId('titre-revelation')).toHaveText(`${complice} était complice`);
  await expect(page.getByTestId('texte-revelation')).toHaveText(
    demasque
      ? `Bien vu : ${prenoms.length - 1} joueurs sur ${prenoms.length - 1} ont désigné ${complice}.`
      : `Raté : personne n’a désigné ${complice}.`,
  );
  const points = new Map<string, number>();
  for (const prenom of prenoms) {
    const bonnes = scores.get(prenom) ?? 0;
    const bonus = prenom === complice ? (demasque ? 0 : 3) : designer(prenom) === complice ? 2 : 0;
    points.set(prenom, bonnes + bonus);
  }
  const lignes = page.getByTestId('points-joueur');
  for (const [rang, prenom] of prenoms.entries()) {
    await expect(lignes.nth(rang)).toContainText(prenom);
    await expect(lignes.nth(rang)).toContainText(`a désigné ${designer(prenom)}`);
    await expect(lignes.nth(rang)).toContainText(`+${points.get(prenom)} points`);
  }
  await verifier('revelation');
  return { complice, points };
}

async function lignesDuClassement(page: Page): Promise<string[]> {
  return page
    .getByTestId('ligne-classement')
    .evaluateAll((lignes) => lignes.map((ligne) => (ligne.textContent ?? '').replace(/\s+/g, '')));
}

test('partie complète de 3 manches à 4 joueurs : complice démasqué, puis passé inaperçu', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeComplice(page);
  await expect(page.getByTestId('regles')).toContainText(
    'Chacun répond en secret à un petit quiz, mais un complice voit les bonnes réponses',
  );
  await expect(page.getByTestId('exemple')).toContainText('David, 5 sur 5, c’est louche…');
  await expect(page.getByLabel('3 manches')).toBeChecked();
  await lancerUnePartie(page, 3);

  const totaux = new Map(PRENOMS.map((prenom) => [prenom, 0]));
  for (const [rang, demasque] of [true, false, true].entries()) {
    await expect(page.getByTestId('manche')).toHaveText(`Manche ${rang + 1} sur 3`);
    const { points } = await jouerUneManche(page, PRENOMS, demasque);
    for (const [prenom, gagnes] of points) {
      totaux.set(prenom, (totaux.get(prenom) ?? 0) + gagnes);
    }
    await toucher(page, rang === 2 ? 'Voir les résultats' : 'Manche suivante');
  }

  // Du plus de points au moins de points, puis dans l'ordre de la tablée.
  const ordre = [...PRENOMS].sort(
    (a, b) =>
      (totaux.get(b) ?? 0) - (totaux.get(a) ?? 0) || PRENOMS.indexOf(a) - PRENOMS.indexOf(b),
  );
  const meilleur = totaux.get(ordre[0]) ?? 0;
  const gagnants = PRENOMS.filter((prenom) => totaux.get(prenom) === meilleur);
  await expect(page.getByTestId('titre-fin')).toHaveText(
    gagnants.length === 1
      ? `${gagnants[0]} gagne la partie`
      : `${gagnants.slice(0, -1).join(', ')} et ${gagnants.at(-1)} gagnent la partie`,
  );
  const resultats = page.getByTestId('resultat-joueur');
  for (const [rang, prenom] of ordre.entries()) {
    await expect(resultats.nth(rang)).toContainText(prenom);
    await expect(resultats.nth(rang)).toContainText(`+${totaux.get(prenom)} points`);
  }
  const classement = await lignesDuClassement(page);
  expect(classement).toHaveLength(4);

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

test('avec la seule famille « Géographie », la manche ne pose que ses questions', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeComplice(page);
  await expect(page.getByTestId('regles')).toContainText(
    'Les questions de culture générale sont tirées au sort dans les familles cochées',
  );

  const volet = page.getByTestId('volet-questions');
  await expect(page.getByTestId('resume-questions')).toHaveText('Toutes les familles');
  await volet.locator('summary').click();
  await expect(volet.getByRole('checkbox')).toHaveCount(4);
  await expect(volet).not.toContainText('Pour les petits');
  await volet.getByRole('button', { name: 'Tout décocher' }).click();
  await expect(page.getByTestId('resume-questions')).toHaveText('Aucune famille');
  await expect(page.getByRole('alert')).toHaveText(
    'Coche au moins une famille de questions pour lancer la partie.',
  );
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeDisabled();
  await volet.getByLabel('Géographie').check();
  await expect(page.getByTestId('resume-questions')).toHaveText('Géographie');

  // Le choix est gardé sur l'appareil.
  await page.reload();
  await expect(page.getByTestId('resume-questions')).toHaveText('Géographie');

  await lancerUnePartie(page, 3);
  await jouerUneManche(page, PRENOMS, true, rienAVerifier, QUESTIONS_DE_GEOGRAPHIE);
});

test('un appareil qui ne gardait que « Pour les petits » repart avec toutes les familles', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, PRENOMS);
  // Ce qu'enregistrait l'appareil quand seule l'ancienne famille « Pour les petits » était cochée.
  await page.evaluate(() =>
    localStorage.setItem(
      'games-4real:v1:le-complice:familles-ecartees',
      JSON.stringify(['pour-tout-le-monde']),
    ),
  );
  await ouvrirLeComplice(page);

  await expect(page.getByTestId('resume-questions')).toHaveText('Toutes les familles');
  await expect(page.getByRole('button', { name: 'Lancer la partie' })).toBeEnabled();
});

test('la partie reprend à la même question après un rechargement, et depuis l’accueil', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeComplice(page);
  await lancerUnePartie(page, 3);
  await faireLireLesRoles(page, PRENOMS);
  await toucher(page, 'Je suis Alice, je commence');
  for (let rang = 0; rang < 2; rang++) {
    await page.clock.fastForward(UN_INSTANT);
    await page.getByTestId('choix').first().click();
  }
  await expect(page.getByTestId('numero-question')).toHaveText('Question 3 sur 5');
  const enonce = await page.getByTestId('question').textContent();

  await page.reload();
  await expect(page.getByTestId('numero-question')).toHaveText('Question 3 sur 5');
  await expect(page.getByTestId('question')).toHaveText(enonce ?? '');

  await page.goto('./');
  await expect(page.getByText('Une partie du Complice est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page.getByTestId('numero-question')).toHaveText('Question 3 sur 5');
  await expect(page.getByTestId('joueur-quiz')).toHaveText('Alice');
});

test('à 7 joueurs, chacun répond à 3 questions, même après un rechargement', async ({ page }) => {
  const prenoms = [...PRENOMS, 'Emma', 'Farid', 'Gaston'];
  await page.clock.install();
  await inscrireLesJoueurs(page, prenoms);
  await ouvrirLeComplice(page);
  await page.getByText('Les règles du jeu').click();
  await expect(
    page.getByText('Une manche compte 5 questions, 3 à partir de 7 joueurs'),
  ).toBeVisible();
  await lancerUnePartie(page, 3);
  const complice = await faireLireLesRoles(page, prenoms);
  await expect(page.getByText('Alice, réponds seul aux 3 questions')).toBeVisible();

  await toucher(page, 'Je suis Alice, je commence');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByTestId('choix').first().click();
  await expect(page.getByTestId('numero-question')).toHaveText('Question 2 sur 3');
  await page.reload();
  await expect(page.getByTestId('numero-question')).toHaveText('Question 2 sur 3');
  for (let rang = 1; rang < 3; rang++) {
    await page.clock.fastForward(UN_INSTANT);
    await page.getByTestId('choix').first().click();
  }

  const scores = await repondreAuQuiz(
    page,
    prenoms.slice(1),
    complice,
    () => 3,
    rienAVerifier,
    QUESTIONS,
    3,
  );
  await expect(titre(page)).toHaveText('Les scores de la manche');
  await expect(page.getByTestId('score')).toHaveCount(prenoms.length);
  for (const [prenom, bonnes] of scores) {
    await expect(page.getByTestId('score').filter({ hasText: prenom })).toContainText(
      `${bonnes}/3`,
    );
  }
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms et les plus longues questions', () => {
  const LARGEUR = 360;
  const HAUTEUR = 740;
  test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

  const longueur = (question: Question): number =>
    question.question.length + Math.max(...question.choix.map((choix) => choix.length));

  /** Les cinq plus longues questions : les seules encore à poser, donc celles de la manche. */
  const PLUS_LONGUES = [...QUESTIONS]
    .sort((a, b) => longueur(b) - longueur(a))
    .slice(0, 5)
    .map((question) => question.question);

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

  async function neLaisserQueLesPlusLonguesQuestions(page: Page): Promise<void> {
    const dejaPosees = QUESTIONS.map((question) => question.question).filter(
      (question) => !PLUS_LONGUES.includes(question),
    );
    await page.evaluate(
      (questions) =>
        localStorage.setItem(
          'games-4real:v1:le-complice:questions-posees',
          JSON.stringify(questions),
        ),
      dejaPosees,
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

  /** Grandes cibles pour le doigt, entièrement à l'écran et bien espacées l'une de l'autre. */
  async function verifierLesCibles(page: Page, testId: string): Promise<void> {
    const cadres = await page
      .getByTestId(testId)
      .evaluateAll((cibles) => cibles.map((cible) => cible.getBoundingClientRect().toJSON()));
    expect(cadres.length).toBeGreaterThan(0);
    for (const [rang, cadre] of cadres.entries()) {
      expect(cadre.width, testId).toBeGreaterThanOrEqual(LARGEUR * 0.8);
      expect(cadre.height, testId).toBeGreaterThanOrEqual(56);
      expect(cadre.left).toBeGreaterThanOrEqual(0);
      expect(cadre.right).toBeLessThanOrEqual(LARGEUR);
      if (rang > 0) {
        expect(
          cadre.top - cadres[rang - 1].bottom,
          `écart avant ${testId} ${rang}`,
        ).toBeGreaterThanOrEqual(12);
      }
    }
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : chaque écran s’ouvre en haut, rien ne dépasse, le bouton de lecture est sous la main`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLeMode(page, mode);
      await neLaisserQueLesPlusLonguesQuestions(page);
      await page.goto('./#/le-complice');
      await expect(page.getByRole('heading', { name: 'Le complice', level: 1 })).toBeVisible();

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
        if (nom.startsWith('role-')) {
          // Le bouton qui montre le rôle est entièrement à l'écran dès l'arrivée.
          const bouton = await page.getByTestId('bouton-mot').boundingBox();
          expect(bouton).not.toBeNull();
          expect(bouton?.y ?? -1).toBeGreaterThanOrEqual(0);
          expect((bouton?.y ?? 0) + (bouton?.height ?? HAUTEUR)).toBeLessThanOrEqual(HAUTEUR);
        }
        if (nom.startsWith('question-')) {
          await verifierLesCibles(page, 'choix');
        }
        if (nom.startsWith('vote-')) {
          await verifierLesCibles(page, 'suspect');
        }
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`) });
        // Puis on quitte l'écran depuis tout en bas : le suivant doit repartir du haut.
        await page.evaluate(() =>
          window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
        );
      };

      await verifier('configuration');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await lancerUnePartie(page, 3);

      await jouerUneManche(page, PRENOMS_LONGS, true, verifier);
      await toucher(page, 'Manche suivante');
      await jouerUneManche(page, PRENOMS_LONGS, false);
      await toucher(page, 'Manche suivante');
      await jouerUneManche(page, PRENOMS_LONGS, true);
      await toucher(page, 'Voir les résultats');
      await expect(page.getByTestId('titre-fin')).toBeVisible();
      await verifier('fin');
    });
  }
});

/**
 * Une manche où chacun marque 2 points, quel que soit le complice : il répond juste à 2
 * questions ; deux autres le désignent sans rien savoir (0 + 2) ; le dernier répond juste à 2
 * questions et désigne un de ces deux-là.
 */
async function jouerUneMancheAEgalite(page: Page, prenoms: readonly string[]): Promise<void> {
  const complice = await faireLireLesRoles(page, prenoms);
  const autres = prenoms.filter((prenom) => prenom !== complice);
  const [premier, second, dernier] = autres;
  const justes = (prenom: string): number => (prenom === complice || prenom === dernier ? 2 : 0);
  await repondreAuQuiz(page, prenoms, complice, justes);
  await toucher(page, 'Passer au vote');
  await voterTous(page, prenoms, (votant) =>
    votant === premier || votant === second ? complice : votant === dernier ? premier : premier,
  );
  await expect(page.getByTestId('texte-revelation')).toHaveText(
    `Bien vu : 2 joueurs sur 3 ont désigné ${complice}.`,
  );
  const lignes = page.getByTestId('points-joueur');
  for (const rang of prenoms.keys()) {
    await expect(lignes.nth(rang)).toContainText('+2 points');
  }
}

test('égalité parfaite sur 3 manches, puis une revanche qui ajoute ses points une seule fois', async ({
  page,
}) => {
  // Six manches de suite.
  test.setTimeout(180_000);
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeComplice(page);
  await lancerUnePartie(page, 3);
  for (let manche = 1; manche <= 3; manche++) {
    await expect(page.getByTestId('manche')).toHaveText(`Manche ${manche} sur 3`);
    await jouerUneMancheAEgalite(page, PRENOMS);
    await toucher(page, manche === 3 ? 'Voir les résultats' : 'Manche suivante');
  }
  await expect(page.getByTestId('titre-fin')).toHaveText('Égalité parfaite');
  const resultats = page.getByTestId('resultat-joueur');
  for (const [rang, prenom] of PRENOMS.entries()) {
    await expect(resultats.nth(rang)).toContainText(prenom);
    await expect(resultats.nth(rang)).toContainText('+6 points');
  }
  const avant = await lignesDuClassement(page);
  expect(avant).toHaveLength(4);
  for (const ligne of avant) {
    expect(ligne).toContain('6');
  }

  // La revanche : mêmes joueurs, nouvelle partie, nouveaux complices.
  await toucher(page, 'Rejouer');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  const totaux = new Map(PRENOMS.map((prenom) => [prenom, 6]));
  for (const [rang, demasque] of [false, true, false].entries()) {
    const { points } = await jouerUneManche(page, PRENOMS, demasque);
    for (const [prenom, gagnes] of points) {
      totaux.set(prenom, (totaux.get(prenom) ?? 0) + gagnes);
    }
    await toucher(page, rang === 2 ? 'Voir les résultats' : 'Manche suivante');
  }
  await expect(page.getByTestId('titre-fin')).toBeVisible();

  // Le classement de la soirée cumule les deux parties, chacune une fois.
  await page.goto('./');
  const classement = await lignesDuClassement(page);
  expect(classement).toHaveLength(4);
  const attendus = [...totaux.values()].sort((a, b) => b - a);
  const lus = classement.map((ligne) => Number(/(\d+)points?$/.exec(ligne)?.[1] ?? NaN));
  expect([...lus].sort((a, b) => b - a)).toEqual(attendus);
});

test('abandonner en plein vote : « Continuer » ne change rien, « Abandonner » ne compte aucun point', async ({
  page,
}) => {
  test.slow();
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeComplice(page);
  await lancerUnePartie(page, 3);
  const premiere = await jouerUneManche(page, PRENOMS, true);
  await toucher(page, 'Manche suivante');
  const complice = await faireLireLesRoles(page, PRENOMS);
  await repondreAuQuiz(page, PRENOMS, complice, () => 5);
  await toucher(page, 'Passer au vote');
  await voterTous(
    page,
    PRENOMS,
    personneNeTrouve(PRENOMS, complice),
    rienAVerifier,
    PRENOMS.slice(0, 2),
  );
  await expect(page.getByTestId('chapeau-vote')).toHaveText(
    'Chloé, désigne en secret ton suspect.',
  );

  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  const dialogue = page.getByRole('dialog');
  await expect(dialogue).toContainText('personne ne marque de points');
  await dialogue.getByRole('button', { name: 'Continuer la partie' }).click();
  await expect(dialogue).toBeHidden();
  await expect(page.getByTestId('chapeau-vote')).toHaveText(
    'Chloé, désigne en secret ton suspect.',
  );

  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'Papillotes', level: 1 })).toBeVisible();
  await expect(page.getByText('Une partie du Complice est en cours.')).toHaveCount(0);
  // Même la manche déjà jouée ne rapporte rien.
  expect(premiere.points.size).toBe(4);
  expect(await lignesDuClassement(page)).toEqual([]);

  // La partie abandonnée ne se rouvre pas par son adresse.
  await page.goto('./#/le-complice/partie');
  await expect(page.getByRole('heading', { name: 'Le complice', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);
});

test('retour arrière du navigateur en plein quiz : la partie reprend à la même question', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeComplice(page);
  await lancerUnePartie(page, 3);
  await faireLireLesRoles(page, PRENOMS);
  await toucher(page, 'Je suis Alice, je commence');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByTestId('choix').first().click();
  await expect(page.getByTestId('numero-question')).toHaveText('Question 2 sur 5');
  const enonce = (await page.getByTestId('question').textContent()) ?? '';

  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Le complice', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page.getByTestId('numero-question')).toHaveText('Question 2 sur 5');
  await expect(page.getByTestId('question')).toHaveText(enonce);
  await expect(page.getByTestId('joueur-quiz')).toHaveText('Alice');
});

test('rechargement en plein vote puis sur la révélation : votes gardés, points comptés une fois', async ({
  page,
}) => {
  test.slow();
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLeComplice(page);
  await lancerUnePartie(page, 3);
  const totaux = new Map(PRENOMS.map((prenom) => [prenom, 0]));
  for (let manche = 1; manche <= 3; manche++) {
    if (manche < 3) {
      const { points } = await jouerUneManche(page, PRENOMS, manche === 1);
      for (const [prenom, gagnes] of points) {
        totaux.set(prenom, (totaux.get(prenom) ?? 0) + gagnes);
      }
      await toucher(page, 'Manche suivante');
      continue;
    }
    // Dernière manche : tout le monde répond juste, Alice et Bruno votent, puis on recharge.
    const complice = await faireLireLesRoles(page, PRENOMS);
    await repondreAuQuiz(page, PRENOMS, complice, () => 5);
    await toucher(page, 'Passer au vote');
    const designer = toutLeMondeTrouve(PRENOMS, complice);
    await voterTous(page, PRENOMS, designer, rienAVerifier, PRENOMS.slice(0, 2));
    await page.reload();
    await expect(page.getByTestId('chapeau-vote')).toHaveText(
      'Chloé, désigne en secret ton suspect.',
    );
    await voterTous(page, PRENOMS, designer, rienAVerifier, PRENOMS.slice(2));
    for (const prenom of PRENOMS) {
      const bonus = prenom !== complice ? 2 : 0;
      totaux.set(prenom, (totaux.get(prenom) ?? 0) + 5 + bonus);
    }
    // Les votes d'avant le rechargement comptent : tout le monde a trouvé.
    await expect(page.getByTestId('texte-revelation')).toHaveText(
      `Bien vu : 3 joueurs sur 3 ont désigné ${complice}.`,
    );
    await page.reload();
    await expect(page.getByTestId('titre-revelation')).toHaveText(`${complice} était complice`);
    await toucher(page, 'Voir les résultats');
  }
  const resultats = page.getByTestId('resultat-joueur');
  await expect(resultats).toHaveCount(4);
  for (const prenom of PRENOMS) {
    await expect(resultats.filter({ hasText: prenom })).toContainText(
      `+${totaux.get(prenom)} points`,
    );
  }

  // Retour arrière puis avant depuis l'écran de fin : ni nouvelle partie ni points redonnés.
  const classement = await lignesDuClassement(page);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Le complice', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);
  await page.goForward();
  await expect(page.getByTestId('titre-fin')).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual(classement);
});
