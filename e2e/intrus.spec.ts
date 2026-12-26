import { expect, test, type Page } from '@playwright/test';
import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

/** Les inséparables ne se jouent qu'à partir de 6 joueurs. */
const SIX_PRENOMS = [...PRENOMS, 'Fanny'];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

// L'horloge de la page avance d'elle-même ; `toucher` la fait aussi sauter d'un instant.
test.beforeEach(async ({ page }) => {
  await page.clock.install();
});

/**
 * Touche un bouton de la zone du pouce, une fois passé le délai anti double toucher : sans quoi
 * le jeu le prendrait pour le second toucher d'un double toucher, et l'ignorerait.
 */
async function toucher(page: Page, libelle: string): Promise<void> {
  const bouton = page.getByRole('button', { name: libelle });
  // Le délai part de l'arrivée de l'écran : l'attendre avant d'avancer l'horloge.
  await expect(bouton).toBeVisible();
  await page.clock.fastForward(UN_INSTANT);
  await bouton.click();
}

/** Ouvre un volet de l'écran de configuration en touchant son titre. */
async function ouvrirVolet(page: Page, titre: string): Promise<void> {
  await page.getByRole('heading', { name: titre, exact: true }).click();
}

async function inscrireLesJoueurs(page: Page, prenoms: readonly string[] = PRENOMS): Promise<void> {
  await page.goto('./');
  await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of prenoms) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(prenoms.length);
}

async function ouvrirLIntrus(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^L’intrus/ }).click();
}

async function lancerUnePartie(page: Page): Promise<void> {
  await ouvrirLIntrus(page);
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');
}

async function prenomQuiTientLeTelephone(page: Page): Promise<string> {
  const titre = await page.getByRole('heading', { level: 1 }).textContent();
  return (titre ?? '').replace('Passe le téléphone à', '').trim();
}

interface Papier {
  readonly mot: string;
  readonly dindon: boolean;
  /** Prénom de son inséparable, lu sous le mot, `null` pour les autres joueurs. */
  readonly inseparable: string | null;
  /** Vrai si la ligne de l'enquêteur apparaît sous son mot. */
  readonly enqueteur: boolean;
}

const MENTION_ENQUETEUR = 'Tu es l’enquêteur\u00a0: en votant, tu pourras enquêter une fois.';

const MENTION_INSEPARABLE = /^Ton inséparable\u00a0: (.+)\. Vous sortez ensemble\.$/;

/** Appui maintenu sur le bouton sous la carte : le mot et les lignes du dindon et de l'inséparable n'existent que pendant l'appui. */
async function lireSonPapier(page: Page): Promise<Papier> {
  const mot = page.getByTestId('mot');
  const dindon = page.getByTestId('dindon');
  const mention = page.getByTestId('inseparable');
  const enqueteur = page.getByTestId('enqueteur');
  await expect(mot).toHaveCount(0);
  await expect(dindon).toHaveCount(0);
  await expect(mention).toHaveCount(0);
  await expect(enqueteur).toHaveCount(0);
  const bouton = page.getByTestId('bouton-mot');
  // Appuyé dès l'arrivée de l'écran, le bouton du mot ne montrerait rien : double toucher.
  await expect(bouton).toBeVisible();
  await page.clock.fastForward(UN_INSTANT);
  await bouton.hover();
  await page.mouse.down();
  const texte = (await mot.textContent())?.trim() ?? '';
  const estDindon = (await dindon.count()) > 0;
  if (estDindon) {
    await expect(dindon).toHaveText('Tu es le dindon\u00a0: fais-toi éliminer pour gagner.');
  }
  let inseparable: string | null = null;
  if ((await mention.count()) > 0) {
    await expect(mention).toHaveText(MENTION_INSEPARABLE);
    inseparable =
      MENTION_INSEPARABLE.exec((await mention.textContent())?.trim() ?? '')?.[1] ?? null;
  }
  const estEnqueteur = (await enqueteur.count()) > 0;
  if (estEnqueteur) {
    await expect(enqueteur).toHaveText(MENTION_ENQUETEUR);
  }
  await page.mouse.up();
  await expect(mot).toHaveCount(0);
  await expect(dindon).toHaveCount(0);
  await expect(mention).toHaveCount(0);
  await expect(enqueteur).toHaveCount(0);
  return { mot: texte, dindon: estDindon, inseparable, enqueteur: estEnqueteur };
}

async function lireSonMot(page: Page): Promise<string> {
  return (await lireSonPapier(page)).mot;
}

/** Passe le téléphone et attend que l'écran ait changé avant de continuer. */
async function passerLeTelephone(page: Page, dernier: boolean): Promise<void> {
  const titre = page.getByRole('heading', { level: 1 });
  const avant = (await titre.textContent()) ?? '';
  await toucher(page, dernier ? 'Passer aux indices' : 'Joueur suivant');
  await expect(titre).not.toHaveText(avant);
}

async function distribuerLesPapiers(
  page: Page,
  nombreJoueurs = PRENOMS.length,
): Promise<Map<string, Papier>> {
  const papiers = new Map<string, Papier>();
  for (let rang = 1; rang <= nombreJoueurs; rang++) {
    const dernier = rang === nombreJoueurs;
    const prenom = await prenomQuiTientLeTelephone(page);
    await expect(
      page.getByRole('button', { name: dernier ? 'Passer aux indices' : 'Joueur suivant' }),
    ).toBeDisabled();
    papiers.set(prenom, await lireSonPapier(page));
    await passerLeTelephone(page, dernier);
  }
  return papiers;
}

async function distribuerLesMots(page: Page): Promise<Map<string, string>> {
  const papiers = await distribuerLesPapiers(page);
  return new Map([...papiers].map(([prenom, papier]) => [prenom, papier.mot]));
}

function trouverLIntrus(mots: Map<string, string>): { intrus: string; civils: string[] } {
  const occurrences = new Map<string, number>();
  for (const mot of mots.values()) {
    occurrences.set(mot, (occurrences.get(mot) ?? 0) + 1);
  }
  const prenoms = [...mots.keys()];
  const intrus = prenoms.find((prenom) => occurrences.get(mots.get(prenom) ?? '') === 1);
  if (intrus === undefined) {
    throw new Error(`Aucun mot unique parmi ${JSON.stringify([...mots])}`);
  }
  return { intrus, civils: prenoms.filter((prenom) => prenom !== intrus) };
}

async function eliminer(page: Page, prenom: string): Promise<void> {
  await page.getByTestId('choix-vote').filter({ hasText: prenom }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: `Éliminer ${prenom}` })
    .click();
}

/** Tant que la partie peut continuer, le mot des civils ne s'affiche que pendant l'appui de l'éliminé. */
async function verifierEnSecretSiBesoin(page: Page): Promise<void> {
  await expect(page.getByTestId('regle-mot-juste')).toBeVisible();
  const appui = page.getByTestId('bouton-mot');
  if ((await appui.count()) === 0) {
    await expect(page.getByTestId('mot-civils')).toBeVisible();
    return;
  }
  await expect(page.getByTestId('mot-civils')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ce n’est pas ça' })).toBeDisabled();
  await appui.hover();
  const avant = await appui.boundingBox();
  await page.mouse.down();
  await expect(page.getByTestId('mot-civils')).toBeVisible();
  // Le bouton ne bouge pas sous le doigt quand la carte s'ouvre.
  expect(await appui.boundingBox()).toEqual(avant);
  await page.mouse.up();
  await expect(page.getByTestId('mot-civils')).toHaveCount(0);
}

/** Dernière chance de l'intrus éliminé : il dit un mot à voix haute, et ce n'est pas celui des civils. */
async function raterLaDevinette(page: Page, prenom: string): Promise<void> {
  await expect(
    page.getByText(`Dernière chance pour ${prenom}\u00a0: deviner le mot des civils.`),
  ).toBeVisible();
  await toucher(page, 'Passer à la devinette');
  await expect(
    page.getByRole('heading', { name: new RegExp(`^La devinette (de |d’)${prenom}$`) }),
  ).toBeVisible();
  await expect(page.getByTestId('mot-civils')).toHaveCount(0);
  await toucher(page, 'J’ai dit mon mot');
  await verifierEnSecretSiBesoin(page);
  await toucher(page, 'Ce n’est pas ça');
}

/** Les points de la soirée, prénom par prénom, lus sur la page du classement. */
async function pointsAuClassement(page: Page): Promise<Map<string, number>> {
  const lignes = await lignesDuClassement(page);
  return new Map(
    lignes.map((ligne) => {
      const [, prenom, points] = /^\d+(\D+)(\d+)points?$/.exec(ligne) ?? [];
      return [prenom, Number(points)];
    }),
  );
}

/** Sur l'écran de fin, qui gagne et qui perd. */
async function attendreLesGagnants(
  page: Page,
  gagnants: readonly string[],
  perdants: readonly string[],
): Promise<void> {
  const lignes = page.getByTestId('resultat-joueur');
  for (const prenom of gagnants) {
    await expect(lignes.filter({ hasText: prenom })).toContainText('Gagne');
  }
  for (const prenom of perdants) {
    await expect(lignes.filter({ hasText: prenom })).toContainText('Perd');
  }
}

test('partie complète à 5 joueurs, jusqu’au classement', async ({ page }) => {
  await inscrireLesJoueurs(page);
  await lancerUnePartie(page);

  const mots = await distribuerLesMots(page);
  expect([...mots.keys()].sort()).toEqual([...PRENOMS].sort());
  const { intrus, civils } = trouverLIntrus(mots);

  await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(5);
  await expect(page.getByTestId('ordre-joueur').first()).toContainText('commence');
  await toucher(page, 'Passer au vote');
  await expect(page.getByText('En cas d’égalité, revotez entre les ex æquo.')).toBeVisible();

  await eliminer(page, civils[0]);
  await expect(
    page.getByRole('heading', { name: `${civils[0]} avait le mot des civils` }),
  ).toBeVisible();
  await expect(page.getByTestId('role-revele')).toHaveText('Civil');
  await toucher(page, 'Commencer le tour suivant');

  await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(4);
  await toucher(page, 'Passer au vote');
  await expect(page.getByTestId('choix-vote')).toHaveCount(4);

  await eliminer(page, intrus);
  await expect(
    page.getByRole('heading', { name: `${intrus} avait le mot de l’intrus` }),
  ).toBeVisible();
  await raterLaDevinette(page, intrus);

  await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');
  await expect(page.getByTestId('annonce-intrus')).toHaveText(`L’intrus était ${intrus}`);
  await expect(page.getByTestId('resultat-joueur').first()).toContainText(intrus);
  await expect(page.getByTestId('mot-civils')).toContainText(mots.get(civils[0]) ?? '');
  await expect(page.getByTestId('mot-intrus')).toContainText(mots.get(intrus) ?? '');

  await attendreLesGagnants(page, civils, [intrus]);
  await expect(page.getByText(/points?\b|classement/)).toHaveCount(0);

  await toucher(page, 'Retour à l’accueil');
  await expect(page.getByTestId('ligne-classement')).toHaveCount(0);
  await page.getByRole('link', { name: 'Le classement de la soirée' }).click();
  await expect(
    page.getByRole('heading', { name: 'Le classement de la soirée', level: 1 }),
  ).toBeVisible();
  const classement = page.getByTestId('ligne-classement');
  await expect(classement).toHaveCount(5);
  for (const civil of civils) {
    await expect(classement.filter({ hasText: civil })).toContainText('2 points');
  }
  await expect(classement.filter({ hasText: intrus })).toContainText('0 point');
  await expect(classement.last()).toContainText(intrus);
  await page.getByRole('link', { name: 'Retour' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
});

test('partie avec un dindon, éliminé au premier vote', async ({ page }) => {
  await inscrireLesJoueurs(page);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Les rôles');
  await page.getByLabel('Ajouter un dindon').check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

  const papiers = await distribuerLesPapiers(page);
  const dindons = [...papiers].filter(([, papier]) => papier.dindon).map(([prenom]) => prenom);
  expect(dindons).toHaveLength(1);
  const [dindon] = dindons;
  const { intrus, civils } = trouverLIntrus(
    new Map([...papiers].map(([prenom, papier]) => [prenom, papier.mot])),
  );
  expect(civils).toContain(dindon);
  const vraisCivils = civils.filter((prenom) => prenom !== dindon);

  await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
  await toucher(page, 'Passer au vote');
  await eliminer(page, dindon);
  await expect(page.getByRole('heading', { name: `${dindon} était le dindon` })).toBeVisible();
  await expect(page.getByTestId('role-revele')).toHaveText('Dindon');
  await expect(
    page.getByText('Le dindon a réussi son coup\u00a0: il gagne. La partie continue.'),
  ).toBeVisible();
  await toucher(page, 'Commencer le tour suivant');

  await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(4);
  await toucher(page, 'Passer au vote');
  await expect(page.getByTestId('choix-vote')).toHaveCount(4);
  await expect(page.getByTestId('choix-vote').filter({ hasText: dindon })).toHaveCount(0);

  await eliminer(page, intrus);
  await expect(
    page.getByRole('heading', { name: `${intrus} avait le mot de l’intrus` }),
  ).toBeVisible();
  await raterLaDevinette(page, intrus);

  await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');
  await expect(page.getByTestId('annonce-dindon')).toHaveText(
    `Le dindon était ${dindon}, qui s’est fait éliminer`,
  );
  const ligneDindon = page.getByTestId('resultat-joueur').filter({ hasText: dindon });
  await expect(ligneDindon).toContainText('Dindon');
  await attendreLesGagnants(page, [dindon, ...vraisCivils], [intrus]);

  const points = await pointsAuClassement(page);
  expect([...points][0]).toEqual([dindon, 6]);
  expect(points.get(intrus)).toBe(0);
  for (const civil of vraisCivils) {
    expect(points.get(civil), civil).toBe(2);
  }
});

test('partie avec des inséparables, qui sortent ensemble au premier vote', async ({ page }) => {
  await inscrireLesJoueurs(page, SIX_PRENOMS);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Les rôles');
  await page.getByLabel('Ajouter des inséparables').check();
  await expect(page.getByTestId('resume-roles')).toHaveText('1 intrus · inséparables');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

  const papiers = await distribuerLesPapiers(page, SIX_PRENOMS.length);
  const lies = [...papiers].filter(([, papier]) => papier.inseparable !== null);
  expect(lies).toHaveLength(2);
  const [[premier, papierDuPremier], [second, papierDuSecond]] = lies;
  expect(papierDuPremier.inseparable).toBe(second);
  expect(papierDuSecond.inseparable).toBe(premier);
  const { intrus, civils } = trouverLIntrus(
    new Map([...papiers].map(([prenom, papier]) => [prenom, papier.mot])),
  );
  expect(civils).toContain(premier);
  expect(civils).toContain(second);

  await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
  await expect(page.getByTestId('rappel-regles')).toContainText(
    'Deux civils sont inséparables. Si l’un est éliminé, l’autre sort avec lui.',
  );
  await toucher(page, 'Passer au vote');
  await expect(page.getByTestId('choix-vote')).toHaveCount(6);

  await eliminer(page, premier);
  const titre = page.getByRole('heading', {
    name: `${premier} et ${second} avaient le mot des civils`,
  });
  await expect(titre).toBeVisible();
  await expect(page.getByTestId('role-revele')).toHaveText('Civils');
  await expect(
    page.getByText(
      `${premier} et ${second} étaient inséparables\u00a0: ${second} sort aussi. La partie continue.`,
    ),
  ).toBeVisible();

  await page.reload();
  await expect(titre).toBeVisible();
  await toucher(page, 'Commencer le tour suivant');

  await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(4);
  await toucher(page, 'Passer au vote');
  await expect(page.getByTestId('choix-vote')).toHaveCount(4);
  for (const sorti of [premier, second]) {
    await expect(page.getByTestId('choix-vote').filter({ hasText: sorti })).toHaveCount(0);
  }

  await eliminer(page, intrus);
  await raterLaDevinette(page, intrus);

  await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');
  await expect(page.getByTestId('annonce-inseparables')).toHaveText(
    `Les inséparables étaient ${premier} et ${second}`,
  );
  await attendreLesGagnants(page, civils, [intrus]);
  const points = await pointsAuClassement(page);
  expect(points.size).toBe(6);
  expect(points.get(intrus)).toBe(0);
  for (const civil of civils) {
    expect(points.get(civil), civil).toBe(2);
  }
});

test('partie avec la contrainte du tour, qui change à chaque tour', async ({ page }) => {
  await inscrireLesJoueurs(page);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Les variantes');
  await page.getByLabel('Jouer avec la contrainte du tour').check();
  await expect(page.getByTestId('resume-variantes')).toHaveText('Contrainte du tour');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

  const { civils } = trouverLIntrus(await distribuerLesMots(page));

  const consigne = page.getByTestId('contrainte-du-tour').locator('p');
  await expect(page.getByRole('heading', { name: 'La contrainte du tour' })).toBeVisible();
  await expect(consigne).toHaveText(/^Votre indice .+\.$/);
  const premiere = (await consigne.textContent()) ?? '';

  await page.reload();
  await expect(consigne).toHaveText(premiere);

  await toucher(page, 'Passer au vote');
  await eliminer(page, civils[0]);
  await toucher(page, 'Commencer le tour suivant');

  await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();
  await expect(consigne).toHaveText(/^Votre indice .+\.$/);
  await expect(consigne).not.toHaveText(premiere);
});

test('partie avec le minuteur de discussion, qui reprend après un rechargement', async ({
  page,
}) => {
  await inscrireLesJoueurs(page);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Les variantes');
  await page.getByLabel('2 min').check();
  await expect(page.getByTestId('resume-variantes')).toHaveText('Minuteur de 2 min');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

  const { civils } = trouverLIntrus(await distribuerLesMots(page));
  await expect(page.getByTestId('rappel-regles')).toContainText(
    'Avant chaque vote, vous avez 2 minutes pour discuter.',
  );

  await toucher(page, 'Passer au vote');
  const temps = page.getByTestId('temps-restant');
  await expect(temps).toHaveText(/^(2:00|1:5\d)$/);

  await page.clock.fastForward('01:00');
  await expect(temps).toHaveText(/^0:[45]\d$/);

  await page.reload();
  await expect(temps).toHaveText(/^0:[45]\d$/);

  await page.clock.fastForward('01:00');
  await expect(page.getByTestId('fin-discussion')).toHaveText(
    'Fin de la discussion, place au vote.',
  );
  await expect(temps).toHaveCount(0);

  await eliminer(page, civils[0]);
  await toucher(page, 'Commencer le tour suivant');
  await toucher(page, 'Passer au vote');
  await expect(temps).toHaveText(/^(2:00|1:5\d)$/);

  await eliminer(page, civils[1]);
  await expect(
    page.getByRole('heading', { name: `${civils[1]} avait le mot des civils` }),
  ).toBeVisible();
});

test('partie avec les indices chronométrés, qui reprennent après un rechargement', async ({
  page,
}) => {
  await inscrireLesJoueurs(page);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Les variantes');
  await page.getByLabel('Indices chronométrés').check();
  await expect(page.getByTestId('resume-variantes')).toHaveText('Indices chronométrés');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

  const { civils } = trouverLIntrus(await distribuerLesMots(page));
  await expect(page.getByTestId('rappel-regles')).toContainText(
    'Chacun a 10 secondes pour donner son indice.',
  );
  const ordre = (await page.getByTestId('ordre-joueur').allTextContents()).map((ligne) =>
    ligne
      .replace(/^\s*\d+/, '')
      .replace('commence', '')
      .trim(),
  );
  expect(ordre).toHaveLength(5);

  const chrono = page.getByTestId('chrono-indice');
  const consigne = page.getByTestId('consigne-parole');
  // Rien ne court pendant que la table lit l'écran.
  await expect(chrono).toHaveCount(0);
  const lancer = page.getByRole('button', { name: /^Lancer le chrono (de |d’)/ });
  await expect(lancer).toContainText(ordre[0]);
  await page.clock.fastForward(UN_INSTANT);
  await lancer.click();
  await expect(consigne).toHaveText(`À toi, ${ordre[0]}\u00a0: ton indice en 10 secondes.`);
  await expect(chrono).toHaveText(/^(10|9) s$/);
  await page.clock.fastForward(4_000);
  await expect(chrono).toHaveText(/^[56] s$/);

  await page.reload();
  await expect(consigne).toContainText(ordre[0]);
  // Le chrono a continué pendant le rechargement, plus ou moins long : il n'est pas reparti de 10.
  await expect(chrono).toHaveText(/^([1-6] s|Temps écoulé|Temps dépassé de \d+ s)$/);
  await page.clock.fastForward(10_000);
  await expect(chrono).toHaveText(/^Temps dépassé de \d+ s$/);
  // Le long libellé reste dans son cadre, sans écraser la consigne.
  await page.setViewportSize({ width: 360, height: 740 });
  const cadre = await page.locator('.indices__chrono').boundingBox();
  const temps = await chrono.boundingBox();
  const phrase = await consigne.boundingBox();
  expect(temps!.x + temps!.width).toBeLessThanOrEqual(cadre!.x + cadre!.width);
  expect(phrase!.width).toBeGreaterThan(cadre!.width / 2);

  for (const suivant of ordre.slice(1)) {
    await toucher(page, `Au tour de ${suivant}`);
    await expect(consigne).toContainText(suivant);
    await expect(chrono).toHaveText(/^(10|9) s$/);
  }
  await toucher(page, 'Passer au vote');
  await eliminer(page, civils[0]);
  await expect(
    page.getByRole('heading', { name: `${civils[0]} avait le mot des civils` }),
  ).toBeVisible();
  await toucher(page, 'Commencer le tour suivant');
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(4);
  await expect(lancer).toBeVisible();
  await expect(chrono).toHaveCount(0);
});

test('partie avec le vote secret, qui reprend au même votant après un rechargement', async ({
  page,
}) => {
  await inscrireLesJoueurs(page);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Les variantes');
  await page.getByRole('checkbox', { name: /^Vote secret/ }).check();
  await expect(page.getByTestId('resume-variantes')).toHaveText('Vote secret');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

  const { civils } = trouverLIntrus(await distribuerLesMots(page));
  await expect(page.getByTestId('rappel-regles')).toContainText(
    'Le vote est secret, sur le téléphone. On ne vote pas pour soi.',
  );
  await toucher(page, 'Passer au vote');
  await expect(page.getByTestId('choix-vote')).toHaveCount(0);
  await toucher(page, 'Commencer le vote secret');

  // Tout le monde vote contre le premier civil, qui vote lui-même contre le deuxième.
  const titre = page.getByRole('heading', { level: 1 });
  for (const [rang, votant] of PRENOMS.entries()) {
    if (rang === 2) {
      await page.reload();
    }
    await expect(titre).toHaveText(`Passe le téléphone à ${votant}`);
    await expect(page.getByTestId('choix-vote')).toHaveCount(0);
    await toucher(page, 'C’est moi');
    await expect(page.getByTestId('choix-vote')).toHaveCount(4);
    await expect(page.getByTestId('choix-vote').filter({ hasText: votant })).toHaveCount(0);
    const cible = votant === civils[0] ? civils[1] : civils[0];
    await page.getByTestId('choix-vote').filter({ hasText: cible }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: `Voter contre ${cible}` })
      .click();
  }

  await expect(titre).toHaveText('Le résultat du vote');
  await expect(page.getByTestId('annonce-depouillement')).toHaveText(
    `${civils[0]} a reçu le plus de voix.`,
  );
  await expect(page.getByTestId('decompte-voix').first()).toHaveText('4 voix');
  await toucher(page, `Révéler le rôle de ${civils[0]}`);
  await expect(
    page.getByRole('heading', { name: `${civils[0]} avait le mot des civils` }),
  ).toBeVisible();
});

test('partie avec un enquêteur, dont l’enquête reste après un rechargement', async ({ page }) => {
  await inscrireLesJoueurs(page);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Les rôles');
  await expect(page.getByLabel('Ajouter un enquêteur')).toBeDisabled();
  await ouvrirVolet(page, 'Les variantes');
  await page.getByRole('checkbox', { name: /^Vote secret/ }).check();
  await page.getByLabel('Ajouter un enquêteur').check();
  await expect(page.getByTestId('resume-roles')).toHaveText('1 intrus · enquêteur');
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

  const papiers = await distribuerLesPapiers(page);
  const enqueteurs = [...papiers].filter(([, papier]) => papier.enqueteur);
  expect(enqueteurs).toHaveLength(1);
  const [[enqueteur]] = enqueteurs;
  const { intrus, civils } = trouverLIntrus(
    new Map([...papiers].map(([prenom, papier]) => [prenom, papier.mot])),
  );
  expect(civils).toContain(enqueteur);
  await expect(page.getByTestId('rappel-regles')).toContainText(
    'Un civil est l’enquêteur. Une fois, en votant, il apprend si un joueur a le mot des civils.',
  );
  await toucher(page, 'Passer au vote');
  await toucher(page, 'Commencer le vote secret');

  // Tout le monde vote contre l'intrus, qui vote lui-même contre un civil.
  const titre = page.getByRole('heading', { level: 1 });
  for (const votant of PRENOMS) {
    await expect(titre).toHaveText(`Passe le téléphone à ${votant}`);
    await toucher(page, 'C’est moi');
    if (votant === enqueteur) {
      await toucher(page, 'Enquêter avant de voter');
      await expect(page.getByTestId('choix-enquete')).toHaveCount(4);
      await page.getByTestId('choix-enquete').filter({ hasText: intrus }).click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: `Enquêter sur ${intrus}` })
        .click();
      const resultat = page.getByTestId('resultat-enquete');
      await expect(resultat).toHaveText(`${intrus} n’a pas le mot des civils.`);
      await page.reload();
      await expect(resultat).toHaveText(`${intrus} n’a pas le mot des civils.`);
      await expect(page.getByRole('button', { name: 'Enquêter avant de voter' })).toHaveCount(0);
    } else {
      await expect(page.getByRole('button', { name: 'Enquêter avant de voter' })).toHaveCount(0);
      await expect(page.getByTestId('resultat-enquete')).toHaveCount(0);
    }
    const cible = votant === intrus ? civils[0] : intrus;
    await page.getByTestId('choix-vote').filter({ hasText: cible }).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: `Voter contre ${cible}` })
      .click();
  }

  await expect(page.getByTestId('annonce-depouillement')).toHaveText(
    `${intrus} a reçu le plus de voix.`,
  );
  await toucher(page, `Révéler le rôle de ${intrus}`);
  await raterLaDevinette(page, intrus);

  await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');
  await expect(page.getByTestId('annonce-enqueteur')).toHaveText(`L’enquêteur était ${enqueteur}`);
  await attendreLesGagnants(page, [enqueteur], [intrus]);
  expect((await pointsAuClassement(page)).get(enqueteur)).toBe(2);
});

test('reprend la partie en cours après un rechargement de la page', async ({ page }) => {
  await inscrireLesJoueurs(page);
  await lancerUnePartie(page);

  const premier = await prenomQuiTientLeTelephone(page);
  await lireSonMot(page);
  await passerLeTelephone(page, false);
  const second = await prenomQuiTientLeTelephone(page);
  expect(second).not.toBe(premier);

  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    `Passe le téléphone à ${second}`,
  );
  await expect(page.getByRole('button', { name: 'Joueur suivant' })).toBeDisabled();

  for (let rang = 2; rang <= PRENOMS.length; rang++) {
    await lireSonMot(page);
    await passerLeTelephone(page, rang === PRENOMS.length);
  }
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(PRENOMS.length);
  const ordre = await page.getByTestId('ordre-joueur').allTextContents();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
  expect(await page.getByTestId('ordre-joueur').allTextContents()).toEqual(ordre);

  await page.goto('./');
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
});

test('en mode toucher, un toucher montre le mot et le suivant le cache', async ({ page }) => {
  await inscrireLesJoueurs(page);
  await ouvrirLIntrus(page);
  await ouvrirVolet(page, 'Affichage du mot');
  await page.getByLabel('Toucher pour afficher, toucher pour cacher').check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();

  const mot = page.getByTestId('mot');
  const zone = page.getByTestId('bouton-mot');
  await expect(zone).toContainText('Touche ici pour lire ton mot');
  await expect(mot).toHaveCount(0);
  await page.clock.fastForward(UN_INSTANT);
  await zone.click();
  await expect(mot).toHaveCount(1);
  await zone.click();
  await expect(mot).toHaveCount(0);

  await zone.click();
  await expect(mot).toHaveCount(1);
  await passerLeTelephone(page, false);
  await expect(mot).toHaveCount(0);

  await page.goto('./');
  await page.getByRole('link', { name: /^L’intrus/ }).click();
  await expect(page.getByText('Toucher pour afficher', { exact: true })).toBeVisible();
  await ouvrirVolet(page, 'Affichage du mot');
  await expect(page.getByLabel('Toucher pour afficher, toucher pour cacher')).toBeChecked();
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  const PRENOMS_LONGS = [
    'Marie-Christine',
    'Maximilien',
    'Jean-Baptiste',
    'Anne-Charlotte',
    'Pierre-Antoine',
    'Marie-Françoise',
  ];

  /** Rien ne dépasse de l'écran, et aucun mot n'est coupé en deux lignes. */
  async function verifierLaMiseEnPage(page: Page, ecran: string): Promise<void> {
    const defauts = await page.evaluate(() => {
      const largeur = document.documentElement.clientWidth;
      const trouves: string[] = [];
      if (document.documentElement.scrollWidth > largeur) {
        trouves.push('la page défile de côté');
      }
      const parcours = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let noeud = parcours.nextNode(); noeud !== null; noeud = parcours.nextNode()) {
        const parent = noeud.parentElement;
        const texte = noeud.textContent ?? '';
        if (
          parent === null ||
          !parent.checkVisibility() ||
          parent.closest('.visuellement-cache, dialog:not([open]), script, style') !== null
        ) {
          continue;
        }
        for (const { 0: mot, index } of texte.matchAll(/[^ \t\r\n\u00a0-]+-?/g)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, index);
          etendue.setEnd(noeud, index + mot.length);
          const boites = Array.from(etendue.getClientRects()).filter((boite) => boite.width > 0);
          if (new Set(boites.map((boite) => Math.round(boite.top))).size > 1) {
            trouves.push(`coupé : ${mot}`);
          }
          if (boites.some((boite) => boite.left < -0.5 || boite.right > largeur + 0.5)) {
            trouves.push(`hors de l’écran : ${mot}`);
          }
        }
      }
      return trouves;
    });
    expect.soft(defauts, ecran).toEqual([]);
  }

  const defilement = (page: Page): Promise<number> => page.evaluate(() => window.scrollY);

  /** Descend tout en bas de l'écran. Rend le défilement obtenu : 0 quand l'écran tient dans le téléphone. */
  async function defilerJusquEnBas(page: Page): Promise<number> {
    return page.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
      return window.scrollY;
    });
  }

  for (const affichage of AFFICHAGES.filter((nom) => nom !== 'habituel')) {
    test(`chaque écran de la partie s’ouvre en haut de page et tient, affichage ${affichage}`, async ({
      page,
    }) => {
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, affichage);
      await page.goto('./#/intrus');
      await page.getByRole('button', { name: 'Lancer la partie' }).click();
      await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

      /** Écrans plus hauts que le téléphone : ceux qu'on a pu faire défiler avant de les quitter. */
      const ecransDefiles: string[] = [];
      const quitterDepuisLeBas = async (ecran: string): Promise<void> => {
        if ((await defilerJusquEnBas(page)) > 0) {
          ecransDefiles.push(ecran);
        }
      };
      const verifierLeHautDePage = async (ecran: string): Promise<void> => {
        await verifierLaMiseEnPage(page, ecran);
        expect.soft(await defilement(page), `défilement à l’arrivée sur ${ecran}`).toBe(0);
      };

      // La distribution : lire son mot ne fait pas bouger la page, passer le téléphone la remonte.
      const mots = new Map<string, string>();
      for (let rang = 1; rang <= PRENOMS_LONGS.length; rang++) {
        const prenom = await prenomQuiTientLeTelephone(page);
        await verifierLeHautDePage(`la distribution de ${prenom}`);
        await quitterDepuisLeBas('distribution');
        const avantLecture = await defilement(page);
        mots.set(prenom, await lireSonMot(page));
        expect(await defilement(page), 'défilement après la lecture du mot').toBe(avantLecture);
        await passerLeTelephone(page, rang === PRENOMS_LONGS.length);
      }
      const { intrus, civils } = trouverLIntrus(mots);

      await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
      await verifierLeHautDePage('les indices du tour 1');
      await quitterDepuisLeBas('indices');
      await toucher(page, 'Passer au vote');

      await expect(page.getByTestId('choix-vote')).toHaveCount(6);
      await verifierLeHautDePage('le vote du tour 1');
      await quitterDepuisLeBas('vote');
      await eliminer(page, civils[0]);

      await expect(page.getByTestId('titre-revelation')).toBeVisible();
      await verifierLeHautDePage('la révélation du tour 1');
      await quitterDepuisLeBas('revelation');
      await toucher(page, 'Commencer le tour suivant');

      await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();
      await verifierLeHautDePage('les indices du tour 2');
      await quitterDepuisLeBas('indices');
      await toucher(page, 'Passer au vote');

      await expect(page.getByTestId('choix-vote')).toHaveCount(5);
      await verifierLeHautDePage('le vote du tour 2');
      await quitterDepuisLeBas('vote');
      await eliminer(page, intrus);

      await expect(page.getByTestId('titre-revelation')).toBeVisible();
      await verifierLeHautDePage('la révélation du tour 2');
      await quitterDepuisLeBas('revelation');
      await toucher(page, 'Passer à la devinette');

      await expect(page.getByTestId('enjeu-devinette')).toBeVisible();
      await verifierLeHautDePage('la devinette');
      await toucher(page, 'J’ai dit mon mot');
      await expect(page.getByTestId('mot-civils')).toBeVisible();
      await verifierLeHautDePage('la vérification de la devinette');
      await quitterDepuisLeBas('devinette');
      await toucher(page, 'Ce n’est pas ça');

      await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');
      await verifierLeHautDePage('la fin de la partie');

      // Le scénario n'a de sens que si des écrans dépassaient bien du téléphone.
      expect(ecransDefiles, 'écrans plus hauts que le téléphone').not.toEqual([]);
    });
  }
});

test.describe('cas limites d’une partie', () => {
  /** Lance une partie à 5 joueurs et distribue les mots : on arrive sur les indices du tour 1. */
  async function jusquAuxIndices(page: Page): Promise<{
    mots: Map<string, string>;
    intrus: string;
    civils: string[];
  }> {
    await inscrireLesJoueurs(page);
    await lancerUnePartie(page);
    const mots = await distribuerLesMots(page);
    await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
    return { mots, ...trouverLIntrus(mots) };
  }

  test('l’intrus survit jusqu’à ce qu’il ne reste qu’un civil, et les civils ex æquo partagent le rang', async ({
    page,
  }) => {
    const { intrus, civils } = await jusquAuxIndices(page);

    for (let tour = 1; tour <= 3; tour++) {
      await expect(
        page.getByRole('heading', { name: `Les indices du tour ${tour}` }),
      ).toBeVisible();
      await toucher(page, 'Passer au vote');
      await expect(page.getByTestId('choix-vote')).toHaveCount(6 - tour);
      await eliminer(page, civils[tour - 1]);
      await expect(
        page.getByRole('heading', { name: `${civils[tour - 1]} avait le mot des civils` }),
      ).toBeVisible();
      await toucher(page, tour < 3 ? 'Commencer le tour suivant' : 'Voir les résultats');
    }

    // Règle affichée : « Les intrus gagnent s’il ne reste plus qu’un joueur avec le mot des civils. »
    await expect(page.getByTestId('titre-fin')).toHaveText('L’intrus gagne');
    const ligneIntrus = page.getByTestId('resultat-joueur').filter({ hasText: intrus });
    await expect(ligneIntrus).toContainText('Intrus');
    await attendreLesGagnants(page, [intrus], civils);
    // Les quatre civils, ex æquo à 0, partagent la deuxième place.
    expect((await lignesDuClassement(page)).sort()).toEqual(
      [`1${intrus}6points`, ...civils.map((civil) => `2${civil}0point`)].sort(),
    );
  });

  test('la devinette juste renverse la partie, sans seconde chance ni points doublés au rechargement', async ({
    page,
  }) => {
    const { mots, intrus, civils } = await jusquAuxIndices(page);
    const motCivil = mots.get(civils[0]) ?? '';

    await toucher(page, 'Passer au vote');
    await eliminer(page, intrus);
    await toucher(page, 'Passer à la devinette');
    await toucher(page, 'J’ai dit mon mot');
    await expect(page.getByTestId('mot-civils')).toHaveText(motCivil);

    // Recharger une fois le mot montré ne permet pas de redire un mot.
    await page.reload();
    await expect(page.getByTestId('mot-civils')).toHaveText(motCivil);
    await expect(page.getByRole('button', { name: 'J’ai dit mon mot' })).toHaveCount(0);
    await toucher(page, 'C’est ça');

    await expect(page.getByTestId('titre-fin')).toHaveText('L’intrus gagne');
    const avant = await pointsAuClassement(page);
    expect(avant.get(intrus)).toBe(6);
    for (const civil of civils) {
      expect(avant.get(civil)).toBe(0);
    }

    await page.reload();
    await expect(page.getByTestId('titre-fin')).toHaveText('L’intrus gagne');
    expect(await pointsAuClassement(page)).toEqual(avant);

    // Retour arrière puis avant depuis l'écran de fin : rien n'est recompté.
    await page.goBack();
    await expect(page).toHaveTitle('L’intrus – La Veillée');
    await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
    await page.goForward();
    await expect(page.getByTestId('titre-fin')).toHaveText('L’intrus gagne');
    expect(await pointsAuClassement(page)).toEqual(avant);
  });

  test('abandonner en pleine partie ne compte aucun point, et « Continuer la partie » ne change rien', async ({
    page,
  }) => {
    const { civils } = await jusquAuxIndices(page);
    await toucher(page, 'Passer au vote');
    await eliminer(page, civils[0]);
    await toucher(page, 'Commencer le tour suivant');
    await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();

    await page.getByRole('button', { name: 'Abandonner la partie' }).click();
    const dialogue = page.getByRole('dialog');
    await expect(dialogue).toContainText('personne ne gagne');
    await dialogue.getByRole('button', { name: 'Continuer la partie' }).click();
    await expect(dialogue).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();
    await expect(page.getByTestId('ordre-joueur')).toHaveCount(4);

    await page.getByRole('button', { name: 'Abandonner la partie' }).click();
    await dialogue.getByRole('button', { name: 'Abandonner la partie' }).click();
    await expect(page).toHaveTitle('La Veillée');
    await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
    expect(await lignesDuClassement(page)).toEqual([]);

    // La partie abandonnée ne se rouvre pas par son adresse.
    await page.goto('./#/intrus/partie');
    await expect(page).toHaveTitle('L’intrus – La Veillée');
    await expect(page.getByText('Une partie est déjà en cours.')).toHaveCount(0);
  });

  test('le retour arrière du navigateur en plein vote laisse reprendre la partie au même point', async ({
    page,
  }) => {
    const { civils } = await jusquAuxIndices(page);
    await toucher(page, 'Passer au vote');
    await eliminer(page, civils[0]);
    await toucher(page, 'Commencer le tour suivant');
    await toucher(page, 'Passer au vote');
    await expect(page.getByTestId('choix-vote')).toHaveCount(4);

    await page.goBack();
    await expect(page).toHaveTitle('L’intrus – La Veillée');
    await expect(page.getByText('Une partie est déjà en cours.')).toBeVisible();
    await page.getByRole('link', { name: 'Reprendre la partie' }).click();

    await expect(page.getByTestId('choix-vote')).toHaveCount(4);
    await expect(page.getByTestId('choix-vote').filter({ hasText: civils[0] })).toHaveCount(0);
  });

  test('la revanche tire une nouvelle paire et cumule les points au classement', async ({
    page,
  }) => {
    const premiere = await jusquAuxIndices(page);
    await toucher(page, 'Passer au vote');
    await eliminer(page, premiere.intrus);
    await raterLaDevinette(page, premiere.intrus);
    await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');

    await toucher(page, 'Rejouer');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Passe le téléphone à /);
    const mots = await distribuerLesMots(page);
    const seconde = trouverLIntrus(mots);
    expect(mots.get(seconde.civils[0])).not.toBe(premiere.mots.get(premiere.civils[0]));

    await toucher(page, 'Passer au vote');
    await eliminer(page, seconde.intrus);
    await raterLaDevinette(page, seconde.intrus);
    await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');

    const points = await pointsAuClassement(page);
    for (const prenom of PRENOMS) {
      const attendu =
        (premiere.civils.includes(prenom) ? 2 : 0) + (seconde.civils.includes(prenom) ? 2 : 0);
      expect(points.get(prenom), prenom).toBe(attendu);
    }
  });

  test('le joueur sans mot éliminé gagne seul en devinant le mot des civils', async ({ page }) => {
    await inscrireLesJoueurs(page);
    await ouvrirLIntrus(page);
    await ouvrirVolet(page, 'Les rôles');
    await page.getByLabel('Ajouter un joueur sans mot').check();
    await page.getByRole('button', { name: 'Lancer la partie' }).click();
    await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');

    const mots = await distribuerLesMots(page);
    const sansMot = [...mots].find(([, mot]) => mot.startsWith('Tu n’as pas de mot'))?.[0];
    expect(sansMot).toBeDefined();
    const autres = new Map([...mots].filter(([prenom]) => prenom !== sansMot));
    const { intrus, civils } = trouverLIntrus(autres);

    await expect(page.getByTestId('rappel-regles')).toContainText(
      'Le joueur sans mot bluffe. Il joue avec les intrus, puis pour lui seul s’ils sont tous éliminés.',
    );
    await toucher(page, 'Passer au vote');
    await eliminer(page, sansMot ?? '');
    await expect(page.getByTestId('role-revele')).toHaveText('Sans mot');
    await toucher(page, 'Passer à la devinette');
    await expect(page.getByTestId('enjeu-devinette')).toHaveText(
      `Si c’est le bon mot, ${sansMot} gagne la partie.`,
    );
    await toucher(page, 'J’ai dit mon mot');
    await verifierEnSecretSiBesoin(page);
    await toucher(page, 'C’est ça');

    await expect(page.getByTestId('titre-fin')).toHaveText(`${sansMot} gagne la partie`);
    await expect(page.getByTestId('annonce-sans-mot')).toHaveText(
      `Le joueur sans mot était ${sansMot}, qui a deviné le mot des civils`,
    );
    const points = await pointsAuClassement(page);
    expect(points.get(sansMot ?? '')).toBe(8);
    for (const prenom of [intrus, ...civils]) {
      expect(points.get(prenom), prenom).toBe(0);
    }
  });

  test('le joueur sans mot qui tient jusqu’au bout, l’intrus éliminé, gagne seul', async ({
    page,
  }) => {
    await inscrireLesJoueurs(page);
    await ouvrirLIntrus(page);
    await ouvrirVolet(page, 'Les rôles');
    await page.getByLabel('Ajouter un joueur sans mot').check();
    await page.getByRole('button', { name: 'Lancer la partie' }).click();

    const mots = await distribuerLesMots(page);
    const sansMot = [...mots].find(([, mot]) => mot.startsWith('Tu n’as pas de mot'))?.[0] ?? '';
    expect(sansMot).not.toBe('');
    const { intrus, civils } = trouverLIntrus(
      new Map([...mots].filter(([prenom]) => prenom !== sansMot)),
    );

    // Tour 1 : un civil ; tour 2 : l’intrus, qui rate sa devinette ; tour 3 : un civil.
    await toucher(page, 'Passer au vote');
    await eliminer(page, civils[0]);
    await toucher(page, 'Commencer le tour suivant');
    await toucher(page, 'Passer au vote');
    await eliminer(page, intrus);
    await raterLaDevinette(page, intrus);
    await expect(page.getByRole('heading', { name: 'Les indices du tour 3' })).toBeVisible();
    await toucher(page, 'Passer au vote');
    await eliminer(page, civils[1]);
    await expect(
      page.getByText('Il ne reste plus assez de civils\u00a0: la partie est finie.'),
    ).toBeVisible();
    await toucher(page, 'Voir les résultats');

    await expect(page.getByTestId('titre-fin')).toHaveText(`${sansMot} gagne la partie`);
    await expect(page.getByTestId('annonce-sans-mot')).toHaveText(
      `Le joueur sans mot était ${sansMot}, qui a tenu jusqu’au bout`,
    );
    const points = await pointsAuClassement(page);
    expect(points.get(sansMot)).toBe(8);
    for (const prenom of [intrus, ...civils]) {
      expect(points.get(prenom), prenom).toBe(0);
    }
  });

  test('le dindon compte parmi les civils restants : la partie continue tant qu’il reste avec un civil', async ({
    page,
  }) => {
    await inscrireLesJoueurs(page);
    await ouvrirLIntrus(page);
    await ouvrirVolet(page, 'Les rôles');
    await page.getByLabel('Ajouter un dindon').check();
    await page.getByRole('button', { name: 'Lancer la partie' }).click();

    const papiers = await distribuerLesPapiers(page);
    const dindon = [...papiers].find(([, papier]) => papier.dindon)?.[0] ?? '';
    const { intrus, civils } = trouverLIntrus(
      new Map([...papiers].map(([prenom, papier]) => [prenom, papier.mot])),
    );
    const vraisCivils = civils.filter((prenom) => prenom !== dindon);

    for (const [rang, civil] of vraisCivils.slice(0, 2).entries()) {
      await toucher(page, 'Passer au vote');
      await eliminer(page, civil);
      await expect(page.getByTestId('role-revele')).toHaveText('Civil');
      await toucher(page, 'Commencer le tour suivant');
      await expect(
        page.getByRole('heading', { name: `Les indices du tour ${rang + 2}` }),
      ).toBeVisible();
    }

    // Restent l’intrus, le dindon et un civil : deux joueurs ont encore le mot des civils.
    await expect(page.getByTestId('ordre-joueur')).toHaveCount(3);
    await toucher(page, 'Passer au vote');
    await eliminer(page, dindon);
    await expect(page.getByRole('heading', { name: `${dindon} était le dindon` })).toBeVisible();
    await toucher(page, 'Voir les résultats');

    await expect(page.getByTestId('titre-fin')).toHaveText('L’intrus gagne');
    const points = await pointsAuClassement(page);
    expect(points.get(intrus)).toBe(6);
    expect(points.get(dindon)).toBe(6);
    for (const civil of vraisCivils) {
      expect(points.get(civil), civil).toBe(0);
    }
  });
});
