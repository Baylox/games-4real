import { expect, test, type Page, type TestInfo } from '@playwright/test';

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

/** Ce que lit un voleur, puis un honnête, avant de raccrocher. */
const AIDES = [
  'Tu peux modifier le camp ou les prénoms.',
  'Tu dois respecter le camp et les prénoms.',
];

/** À cinq, quatre personnes décrochent : un voleur au moins en fait partie. */
const APPELS_A_CINQ = 4;

/** Une nuit entière fait une cinquantaine d'écrans : plus que les 30 secondes habituelles. */
test.setTimeout(90_000);

/** Ce qu'on vérifie à l'arrivée de chaque écran, dans les scénarios à 360 px. */
type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

/** Ce que dit un tuyau, lu à l'écran : deux prénoms et un camp. */
interface Tuyau {
  readonly prenoms: readonly string[];
  readonly camps: 'Même camp' | 'Camps opposés';
}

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

async function lancer(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de Ne quittez pas – La Veillée');
}

async function commencerUnePartie(page: Page, prenoms: readonly string[]): Promise<void> {
  await page.clock.install();
  await inscrireLesJoueurs(page, prenoms);
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Ne quittez pas/ }).click();
  await expect(titre(page)).toHaveText('Ne quittez pas');
  await lancer(page);
}

/** Touche un bouton, une fois passé le délai anti double toucher. */
async function toucher(page: Page, libelle: string): Promise<void> {
  const bouton = page.getByRole('button', { name: libelle, exact: true });
  // Le délai part de l'arrivée de l'écran : l'attendre avant d'avancer l'horloge.
  await expect(bouton).toBeVisible();
  await page.clock.fastForward(UN_INSTANT);
  await bouton.click();
}

const choix = (page: Page, prenom: string) => page.getByTestId('choix').filter({ hasText: prenom });

/** Le joueur maintient le bouton : son camp n'est à l'écran que le temps de l'appui. */
async function lireSaCarte(
  page: Page,
  pendantLAppui: () => Promise<void> = async () => undefined,
): Promise<string> {
  const bouton = page.getByTestId('bouton-mot');
  await expect(page.getByTestId('carte')).toHaveCount(0);
  // Appuyé dès l'arrivée de l'écran, le bouton ne montrerait rien : double toucher.
  await page.clock.fastForward(UN_INSTANT);
  await bouton.hover();
  const avant = await bouton.boundingBox();
  await page.mouse.down();
  const camp = (await page.getByTestId('camp').innerText()).trim();
  // Le prénom d'un complice garde sa couleur sur la carte ouverte.
  for (const repere of await page.getByTestId('voleurs').locator('.carte__dos').all()) {
    await expect(repere).toHaveCSS('opacity', '1');
    // Largeur de mise en page : la carte, vue de profil pendant qu'elle se retourne, n'en a pas à l'écran.
    expect(await repere.evaluate((dos) => (dos as HTMLElement).offsetWidth)).toBeGreaterThan(8);
  }
  // La carte qui s'ouvre ne fait pas bouger le bouton sous le doigt.
  expect(await bouton.boundingBox()).toEqual(avant);
  await pendantLAppui();
  await page.mouse.up();
  await expect(page.getByTestId('carte')).toHaveCount(0);
  return camp;
}

interface Camps {
  readonly tousLesVoleurs: readonly string[];
  readonly honnetes: readonly string[];
}

async function lireToutesLesCartes(
  page: Page,
  prenoms: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<Camps> {
  const camps = new Map<string, string>();
  for (const [rang, prenom] of prenoms.entries()) {
    await expect(titre(page)).toHaveText(passeA(prenom));
    await verifier(`lecture-${rang + 1}`);
    camps.set(prenom, await lireSaCarte(page, () => verifier(`carte-${rang + 1}`)));
    await toucher(page, rang === prenoms.length - 1 ? 'Commencer la nuit' : 'Joueur suivant');
  }
  await expect(titre(page)).toHaveText('La nuit tombe');
  const de = (camp: string): string[] => prenoms.filter((prenom) => camps.get(prenom) === camp);
  return { tousLesVoleurs: de('Voleur'), honnetes: de('Honnête') };
}

async function lireLeTuyau(page: Page, prenoms: readonly string[]): Promise<Tuyau> {
  const texte = await page.getByTestId('tuyau').innerText();
  return {
    prenoms: prenoms.filter((prenom) => texte.includes(prenom)),
    camps: texte.includes('Même camp') ? 'Même camp' : 'Camps opposés',
  };
}

/** Celui chez qui ça sonne décroche, joue l'appel et raccroche. */
async function tenirLAppel(
  page: Page,
  prenoms: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<Tuyau> {
  await expect(titre(page)).toHaveText('Le téléphone sonne');
  await verifier('sonnerie');
  await toucher(page, 'Décrocher');
  const question = page.getByTestId('question');
  await expect(question).toBeVisible();
  await verifier('question-1');
  const premiere = await question.innerText();
  await toucher(page, 'J’ai répondu');
  await expect(question).not.toHaveText(premiere);
  await verifier('question-2');
  await toucher(page, 'J’ai répondu');
  await expect(titre(page)).toHaveText('Ton indice secret');
  await verifier('tuyau');
  const tuyau = await lireLeTuyau(page, prenoms);
  await toucher(page, 'J’ai lu');
  await expect(question).toBeVisible();
  await verifier('question-3');
  await toucher(page, 'J’ai répondu');
  await expect(titre(page)).toHaveText('Relis ton indice');
  expect(await lireLeTuyau(page, prenoms)).toEqual(tuyau);
  await verifier('raccrocher');
  await toucher(page, 'Raccrocher');
  return tuyau;
}

async function raconter(page: Page, { prenoms, camps }: Tuyau): Promise<void> {
  for (const prenom of prenoms) {
    await choix(page, prenom).click();
  }
  await toucher(page, camps);
  await toucher(page, 'Valider mon récit');
}

const quiDecroche = async (page: Page, prenoms: readonly string[]): Promise<string> => {
  const texte = await page.getByTestId('appele').innerText();
  return prenoms.find((prenom) => texte.includes(prenom)) ?? '';
};

async function faireSonnerChez(
  page: Page,
  prenom: string,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await expect(titre(page)).toHaveText('Qui décroche\u00a0?');
  await toucher(page, 'Choisir qui décroche');
  await expect(titre(page)).toHaveText('Qui est le plus pointé\u00a0?');
  await verifier('designation');
  await choix(page, prenom).click();
  await toucher(page, 'Faire sonner');
}

/**
 * Une nuit entière, à cinq sauf mention contraire, chacun disant son vrai tuyau. `suivants` choisit, parmi ceux qui restent, qui
 * décroche après le premier appel. Rend ceux qui ont décroché.
 */
async function passerLaNuit(
  page: Page,
  prenoms: readonly string[],
  suivants: (restants: readonly string[]) => string,
  verifier: Verification = rienAVerifier,
  appels = APPELS_A_CINQ,
): Promise<string[]> {
  await toucher(page, 'Commencer la nuit');
  const appeles: string[] = [];
  for (let appel = 1; appel <= appels; appel++) {
    if (appel > 1) {
      await expect(titre(page)).toHaveText('Qui décroche\u00a0?');
      // Celui qui vient de raccrocher est questionné ; avant le deuxième récit, personne n'a pu mentir.
      await expect(page.getByTestId('question-de-table')).toContainText(appeles[appel - 2]);
      await expect(page.getByTestId('question-proposee')).toHaveCount(appel === 2 ? 2 : 3);
      await verifier(`debat-${appel}`);
      await faireSonnerChez(
        page,
        suivants(prenoms.filter((p) => !appeles.includes(p))),
        appel === 2 ? verifier : rienAVerifier,
      );
    }
    await expect(titre(page)).toHaveText('Le téléphone sonne');
    appeles.push(await quiDecroche(page, prenoms));
    const tuyau = await tenirLAppel(page, prenoms, appel === 1 ? verifier : rienAVerifier);
    expect(tuyau.prenoms).toHaveLength(2);
    expect(tuyau.prenoms).not.toContain(appeles[appel - 1]);
    await expect(titre(page)).toHaveText(/raconte/);
    if (appel === 1) {
      await verifier('recit');
    }
    await raconter(page, tuyau);
  }
  await expect(titre(page)).toHaveText('C’est l’aube');
  return appeles;
}

async function rejouerLaNuit(
  page: Page,
  verifier: Verification = rienAVerifier,
  appels = APPELS_A_CINQ,
): Promise<void> {
  for (let rang = 0; rang < appels; rang++) {
    await expect(titre(page)).toHaveText(/a décroché/);
    await expect(page.getByTestId('moment')).toHaveText(`Appel ${rang + 1} sur ${appels}`);
    await verifier(`nuit-${rang + 1}`);
    await toucher(page, rang === appels - 1 ? 'Qui a gagné\u00a0?' : 'Appel suivant');
  }
}

test('la partie en exemple s’ouvre sans déplier les règles, et la nuit rappelle les deux buts', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await page.goto('./#/ne-quittez-pas');
  await page.getByText('Une partie, en exemple').click();
  await expect(page.getByTestId('exemple')).toContainText('Karim et Sophie sont les voleurs.');
  await expect(page.getByTestId('exemple').getByRole('listitem').last()).toBeVisible();
  await lancer(page);
  await lireToutesLesCartes(page, PRENOMS);
  await expect(page.getByTestId('annonce').filter({ hasText: 'Le but des' })).toHaveText([
    /honnêtes\s: trouver qui a volé\./,
    /voleurs\s: faire accuser un honnête\./,
  ]);
});

test('les honnêtes gagnent : un voleur décroche, la table l’accuse', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  const { tousLesVoleurs, honnetes } = await lireToutesLesCartes(page, PRENOMS);
  expect([tousLesVoleurs.length, honnetes.length]).toEqual([2, 3]);
  const appeles = await passerLaNuit(
    page,
    PRENOMS,
    // Au moins un voleur décroche.
    (restants) => restants.find((prenom) => tousLesVoleurs.includes(prenom)) ?? restants[0],
  );
  const voleurs = appeles.filter((prenom) => tousLesVoleurs.includes(prenom));

  await toucher(page, 'Compter les tableaux');
  await expect(titre(page)).toHaveText(
    voleurs.length === 1 ? 'Un tableau a disparu.' : 'Deux tableaux ont disparu.',
  );
  await toucher(page, voleurs.length === 1 ? 'Chercher le voleur' : 'Chercher les voleurs');
  await expect(page.getByTestId('recit')).toHaveCount(4);
  for (const prenom of PRENOMS) {
    await expect(page.getByTestId('accusables').filter({ hasText: prenom })).toHaveCount(
      appeles.includes(prenom) ? 1 : 0,
    );
  }
  await toucher(page, voleurs.length === 1 ? 'Désigner l’accusé' : 'Désigner les accusés');
  await expect(page.getByTestId('choix')).toHaveCount(4);
  for (const voleur of voleurs) {
    await choix(page, voleur).click();
  }
  await toucher(page, 'Accuser');
  await expect(page.getByTestId('question-posee')).toHaveCount(3);
  await expect(page.getByTestId('jugement')).toHaveText('C’était bien son indice.');
  await rejouerLaNuit(page);
  await expect(titre(page)).toHaveText('Les honnêtes gagnent');
  await expect(page.getByTestId('voleur')).toHaveText(
    tousLesVoleurs.map((prenom) => new RegExp(prenom)),
  );

  // La fin survit à un rechargement, puis « Rejouer » distribue une autre nuit.
  await page.reload();
  await expect(titre(page)).toHaveText('Les honnêtes gagnent');
  await toucher(page, 'Rejouer');
  await expect(titre(page)).toHaveText(passeA('Alice'));
});

test('les voleurs gagnent : deux égalités de suite à l’aube', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  const { tousLesVoleurs } = await lireToutesLesCartes(page, PRENOMS);
  const appeles = await passerLaNuit(
    page,
    PRENOMS,
    (restants) => restants.find((prenom) => tousLesVoleurs.includes(prenom)) ?? restants[0],
  );
  const un = appeles.filter((prenom) => tousLesVoleurs.includes(prenom)).length === 1;
  await toucher(page, 'Compter les tableaux');
  await toucher(page, un ? 'Chercher le voleur' : 'Chercher les voleurs');
  const designer = un ? 'Désigner l’accusé' : 'Désigner les accusés';
  await toucher(page, designer);
  await toucher(page, 'Il y a égalité');
  await expect(page.getByTestId('moment')).toHaveText('Égalité\u00a0: dernier essai');
  await toucher(page, designer);
  await toucher(page, 'Encore une égalité');
  await rejouerLaNuit(page);
  await expect(titre(page)).toHaveText('Les voleurs gagnent');

  // Le jeu ne rapporte aucun point : rien au classement, rien à reprendre.
  await toucher(page, 'Retour à l’accueil');
  await expect(titre(page)).toHaveText('La Veillée');
  expect(await lignesDuClassement(page)).toEqual([]);
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Rejouer à Ne quittez pas' }).click();
  await expect(titre(page)).toHaveText(passeA('Alice'));
});

test('les voleurs gagnent : une égalité, un voleur ment, et la table accuse un honnête', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  const { tousLesVoleurs, honnetes } = await lireToutesLesCartes(page, PRENOMS);
  await toucher(page, 'Commencer la nuit');
  const premier = await quiDecroche(page, PRENOMS);
  const appeles = [premier];
  const mentir = async (): Promise<void> => {
    const tuyau = await tenirLAppel(page, PRENOMS);
    await raconter(page, {
      ...tuyau,
      camps: tuyau.camps === 'Même camp' ? 'Camps opposés' : 'Même camp',
    });
  };
  if (tousLesVoleurs.includes(premier)) {
    await mentir();
  } else {
    await raconter(page, await tenirLAppel(page, PRENOMS));
  }

  // Égalité : celui qui vient de raccrocher choisit à voix haute, et la table touche ce prénom. Un
  // voleur au moins décroche ; l'autre reste à table, donc un seul tableau disparaît.
  await toucher(page, 'Choisir qui décroche');
  await expect(page.getByTestId('egalite')).toContainText(premier);
  await expect(page.getByTestId('egalite')).toContainText('choisit à voix haute');
  await toucher(page, 'Revenir au débat');
  const suivants = [
    ...(tousLesVoleurs.includes(premier) ? [] : tousLesVoleurs.slice(0, 1)),
    ...honnetes.filter((prenom) => prenom !== premier),
  ];
  for (const prenom of suivants) {
    await faireSonnerChez(page, prenom);
    appeles.push(prenom);
    if (tousLesVoleurs.includes(prenom)) {
      await mentir();
    } else {
      await raconter(page, await tenirLAppel(page, PRENOMS));
    }
  }
  expect(appeles).toHaveLength(APPELS_A_CINQ);

  await toucher(page, 'Compter les tableaux');
  await expect(titre(page)).toHaveText('Un tableau a disparu.');
  await expect(page.getByTestId('accusables')).toContainText('Accusez une personne\u00a0:');
  await toucher(page, 'Chercher le voleur');
  await toucher(page, 'Désigner l’accusé');
  await choix(page, appeles.find((prenom) => honnetes.includes(prenom)) ?? '').click();
  await toucher(page, 'Accuser');
  for (const [rang, prenom] of appeles.entries()) {
    if (tousLesVoleurs.includes(prenom)) {
      await expect(page.getByTestId('jugement')).toHaveText('Ce n’était pas son indice.');
      await expect(page.getByTestId('vol')).toHaveText('Un tableau a disparu.');
    }
    await toucher(page, rang === APPELS_A_CINQ - 1 ? 'Qui a gagné\u00a0?' : 'Appel suivant');
  }
  await expect(titre(page)).toHaveText('Les voleurs gagnent');
  await expect(page.getByTestId('chapeau-fin')).toHaveText('La table a accusé un honnête.');
});

test('une partie enregistrée avec trois appels se termine avec trois appels', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  const { tousLesVoleurs } = await lireToutesLesCartes(page, PRENOMS);
  await expect(page.getByTestId('annonce').filter({ hasText: 'quatre fois' })).toHaveCount(1);
  await page.evaluate(() => {
    for (const cle of Object.keys(localStorage)) {
      const valeur: unknown = JSON.parse(localStorage.getItem(cle) ?? 'null');
      if (typeof valeur === 'object' && valeur !== null && 'fiches' in valeur) {
        const fiches = (valeur.fiches as unknown[]).slice(0, 3);
        localStorage.setItem(cle, JSON.stringify({ ...valeur, fiches }));
      }
    }
  });
  await page.reload();
  await expect(page.getByTestId('annonce').filter({ hasText: 'trois fois' })).toHaveCount(1);
  await passerLaNuit(
    page,
    PRENOMS,
    (restants) => restants.find((prenom) => tousLesVoleurs.includes(prenom)) ?? restants[0],
    rienAVerifier,
    3,
  );
  await toucher(page, 'Compter les tableaux');
  await expect(titre(page)).toHaveText(/disparu/);
});

test('un rechargement en plein appel reprend au même endroit, sans montrer le tuyau', async ({
  page,
}) => {
  await commencerUnePartie(page, PRENOMS);
  await page.reload();
  await expect(titre(page)).toHaveText(passeA('Alice'));
  await expect(page.getByTestId('carte')).toHaveCount(0);
  await lireToutesLesCartes(page, PRENOMS);
  await page.reload();
  await expect(titre(page)).toHaveText('La nuit tombe');
  await toucher(page, 'Commencer la nuit');
  const premier = await quiDecroche(page, PRENOMS);
  await page.reload();
  await expect(titre(page)).toHaveText('Le téléphone sonne');
  await toucher(page, 'Décrocher');
  await toucher(page, 'J’ai répondu');
  await toucher(page, 'J’ai répondu');
  const tuyau = await lireLeTuyau(page, PRENOMS);

  await page.reload();
  await expect(titre(page)).toHaveText(passeA(premier));
  await expect(page.getByTestId('tuyau')).toHaveCount(0);
  await toucher(page, 'Reprendre l’appel');
  expect(await lireLeTuyau(page, PRENOMS)).toEqual(tuyau);
  await toucher(page, 'J’ai lu');
  await toucher(page, 'J’ai répondu');
  await toucher(page, 'Raccrocher');

  // Un tuyau oublié se relit, une fois le téléphone repris en main.
  await page.reload();
  await expect(titre(page)).toHaveText(new RegExp(`${premier}\\s+raconte`));
  await expect(page.getByTestId('tuyau')).toHaveCount(0);
  await toucher(page, 'Relire mon indice');
  await expect(page.getByTestId('tuyau')).toHaveCount(0);
  await toucher(page, 'Reprendre l’appel');
  expect(await lireLeTuyau(page, PRENOMS)).toEqual(tuyau);
  await toucher(page, 'Raccrocher');
  await raconter(page, tuyau);

  // Depuis l'accueil aussi. Puis Emma relit sa carte : elle seule se rouvre.
  await page.goto('./');
  await expect(page.getByText('Une partie de Ne quittez pas est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText('Qui décroche\u00a0?');
  await expect(page.getByTestId('recit')).toHaveCount(1);
  await toucher(page, 'Relire une carte');
  await choix(page, 'Emma').click();
  await toucher(page, 'Relire cette carte');
  await page.reload();
  await expect(titre(page)).toHaveText(passeA('Emma'));
  expect(await lireSaCarte(page)).toMatch(/^(Honnête|Voleur)$/);
  await toucher(page, 'Reprendre la partie');
  await expect(titre(page)).toHaveText('Qui décroche\u00a0?');
});

test('revenir sur la partie par la navigation ne montre pas le tuyau', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  await lireToutesLesCartes(page, PRENOMS);
  await toucher(page, 'Commencer la nuit');
  const premier = await quiDecroche(page, PRENOMS);
  await toucher(page, 'Décrocher');
  await toucher(page, 'J’ai répondu');
  await toucher(page, 'J’ai répondu');
  const tuyau = await lireLeTuyau(page, PRENOMS);

  // Un geste « retour » ramène sur l'écran de configuration, sans recharger la page.
  await page.goBack();
  await expect(titre(page)).toHaveText('Ne quittez pas');
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText(passeA(premier));
  await expect(page.getByTestId('tuyau')).toHaveCount(0);
  await toucher(page, 'Reprendre l’appel');
  expect(await lireLeTuyau(page, PRENOMS)).toEqual(tuyau);
});

test('à 4, le dormeur a un camp ; à 7, le répondeur parle à toute la table', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS.slice(0, 4));
  await lireToutesLesCartes(page, PRENOMS.slice(0, 4));
  await expect(page.getByTestId('annonce').last()).toContainText('Le dormeur');
  await toucher(page, 'Commencer la nuit');
  await toucher(page, 'Décrocher');
  for (const libelle of ['J’ai répondu', 'J’ai répondu', 'J’ai lu', 'J’ai répondu', 'Raccrocher']) {
    await toucher(page, libelle);
  }
  await expect(choix(page, 'Le dormeur')).toHaveCount(1);

  const sept = [...PRENOMS, 'Fanny', 'Gabin'];
  await page.goto('./#/joueurs');
  for (const prenom of sept.slice(4)) {
    await page.getByLabel('Prénom', { exact: true }).fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await page.goto('./#/ne-quittez-pas');
  await lancer(page);
  const { tousLesVoleurs } = await lireToutesLesCartes(page, sept);
  expect(tousLesVoleurs).toHaveLength(3);
  await toucher(page, 'Commencer la nuit');
  const premier = await quiDecroche(page, sept);
  await raconter(page, await tenirLAppel(page, sept));
  await faireSonnerChez(page, sept.find((prenom) => prenom !== premier) ?? '');
  await raconter(page, await tenirLAppel(page, sept));
  await expect(titre(page)).toHaveText('Un message sur le répondeur');
  await toucher(page, 'Continuer');
  await expect(page.getByTestId('recit-repondeur')).toHaveCount(1);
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

  test('à 8, la carte d’un voleur garde ses deux complices entiers, dans le plus grand affichage', async ({
    page,
  }, info) => {
    const huit = [...PRENOMS_LONGS, 'Marie-Antoinette', 'Christopher', 'Marie-Françoise'];
    await page.clock.install();
    await inscrireLesJoueurs(page, huit);
    await choisirLAffichage(page, 'lecture-facile-et-grand-texte');
    await page.goto('./#/ne-quittez-pas');
    await lancer(page);
    const { tousLesVoleurs } = await lireToutesLesCartes(page, huit, async (nom) => {
      if (nom.startsWith('carte-')) {
        const depassement = await page
          .getByTestId('carte')
          .evaluate((contenu) => contenu.scrollHeight - contenu.clientHeight);
        expect.soft(depassement, nom).toBeLessThanOrEqual(0);
        await page.clock.runFor(1_000);
        await page.screenshot({ path: info.outputPath(`huit-${nom}.png`) });
      }
    });
    expect(tousLesVoleurs).toHaveLength(3);
  });

  /** L'aide de l'autre camp prendrait exactement la même place : de loin, rien ne les distingue. */
  async function memeEcranPourLesDeuxCamps(page: Page): Promise<void> {
    const mesures = await page.getByTestId('aide').evaluate((aide, phrases) => {
      const avant = aide.textContent;
      const lire = phrases.map((phrase) => {
        aide.textContent = phrase;
        const texte = document.createRange();
        texte.selectNodeContents(aide);
        const lignes = Array.from(texte.getClientRects()).map(({ width }) => width);
        return { cadre: JSON.stringify(aide.getBoundingClientRect()), lignes };
      });
      aide.textContent = avant;
      return { lire, connue: phrases.includes(avant.trim()) };
    }, AIDES);
    expect(mesures.connue).toBe(true);
    const [voleur, honnetes] = mesures.lire;
    expect(voleur.cadre).toBe(honnetes.cadre);
    expect(voleur.lignes).toHaveLength(honnetes.lignes.length);
    for (const [rang, largeur] of voleur.lignes.entries()) {
      expect(Math.abs(largeur - honnetes.lignes[rang]), `ligne ${rang + 1}`).toBeLessThan(40);
    }
  }

  function verificationComplete(page: Page, info: TestInfo, mode: string): Verification {
    return async (nom) => {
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
      // Pendant l'appel, tout tient sans défiler : celui qui le tient n'a rien à chercher.
      if (/^(lecture|question|tuyau|raccrocher|sonnerie)/.test(nom)) {
        const bouton = nom.startsWith('lecture')
          ? page.getByTestId('bouton-mot')
          : page.locator('.bouton--principal');
        const cadre = await bouton.boundingBox();
        expect((cadre?.y ?? 0) + (cadre?.height ?? HAUTEUR), nom).toBeLessThanOrEqual(HAUTEUR);
        if (!nom.startsWith('lecture')) {
          const reste = await page.evaluate(
            () => document.documentElement.scrollHeight - window.innerHeight,
          );
          expect(reste, `défilement : ${nom}`).toBeLessThanOrEqual(1);
        }
      }
      if (nom === 'raccrocher') {
        await memeEcranPourLesDeuxCamps(page);
      }
      await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`), fullPage: true });
    };
  }

  test('à 6, cinq appels : les cinq récits restent lisibles dans le plus grand affichage', async ({
    page,
  }, info) => {
    test.slow();
    const six = [...PRENOMS_LONGS, 'Marie-Antoinette'];
    const mode = 'lecture-facile-et-grand-texte';
    await page.clock.install();
    await inscrireLesJoueurs(page, six);
    await choisirLAffichage(page, mode);
    await page.goto('./#/ne-quittez-pas');
    await lancer(page);
    await lireToutesLesCartes(page, six);
    const verifier = verificationComplete(page, info, `six-${mode}`);
    const appeles = await passerLaNuit(page, six, ([premier]) => premier, verifier, 5);
    expect(new Set(appeles).size).toBe(5);
    await toucher(page, 'Compter les tableaux');
    await expect(titre(page)).toHaveText(/^(Un tableau a|Deux tableaux ont) disparu\.$/);
    await verifier('compte');
    await page.clock.fastForward(UN_INSTANT);
    await page.getByRole('button', { name: /^Chercher/ }).click();
    await expect(page.getByTestId('recit')).toHaveCount(5);
    await verifier('accusation');
  });

  for (const mode of AFFICHAGES) {
    test(`affichage ${mode} : chaque écran se lit sans effort, rien ne dépasse`, async ({
      page,
    }, info) => {
      test.slow();
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLAffichage(page, mode);
      await page.goto('./#/ne-quittez-pas');
      await expect(titre(page)).toHaveText('Ne quittez pas');

      const verifier = verificationComplete(page, info, mode);
      await verifier('configuration');
      await page.getByText('Les règles du jeu').click();
      await verifier('regles');
      await page.getByText('Les détails et les cas rares').click();
      await page.getByText('Une partie, en exemple').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('regles-entieres');
      await lancer(page);
      const { tousLesVoleurs, honnetes } = await lireToutesLesCartes(page, PRENOMS_LONGS, verifier);
      await verifier('annonce');
      const appeles = await passerLaNuit(
        page,
        PRENOMS_LONGS,
        // Les deux voleurs décrochent toujours.
        (restants) => restants.find((prenom) => tousLesVoleurs.includes(prenom)) ?? restants[0],
        verifier,
      );
      await verifier('aube');
      await toucher(page, 'Compter les tableaux');
      await expect(titre(page)).toHaveText('Deux tableaux ont disparu.');
      await verifier('compte');
      await toucher(page, 'Chercher les voleurs');
      await expect(titre(page)).toHaveText('Qui a volé\u00a0?');
      await verifier('accusation');
      await toucher(page, 'Désigner les accusés');
      await expect(titre(page)).toHaveText('Qui accusez-vous\u00a0?');
      const honnete = appeles.find((prenom) => honnetes.includes(prenom)) ?? '';
      await choix(page, tousLesVoleurs[0]).click();
      await choix(page, honnete).click();
      await verifier('accuses');
      await toucher(page, 'Accuser');
      await rejouerLaNuit(page, verifier);
      await expect(titre(page)).toHaveText('Les voleurs gagnent');
      await verifier('fin');
      await page.getByText('Revoir toute la nuit').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('fin-entiere');
    });
  }
});
