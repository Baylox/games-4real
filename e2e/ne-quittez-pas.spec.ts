import { expect, test, type Page } from '@playwright/test';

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
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: libelle, exact: true }).click();
}

const choix = (page: Page, prenom: string) => page.getByTestId('choix').filter({ hasText: prenom });

/** Le joueur maintient le bouton : son camp n'est à l'écran que le temps de l'appui. */
async function lireSaCarte(
  page: Page,
  pendantLAppui: () => Promise<void> = async () => undefined,
): Promise<string> {
  const bouton = page.getByTestId('bouton-mot');
  await expect(page.getByTestId('carte')).toHaveCount(0);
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
  readonly bande: readonly string[];
  readonly maison: readonly string[];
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
  return { bande: de('La bande'), maison: de('La maison') };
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
  await expect(titre(page)).toHaveText('Ton tuyau secret');
  await verifier('tuyau');
  const tuyau = await lireLeTuyau(page, prenoms);
  await toucher(page, 'J’ai lu');
  await expect(question).toBeVisible();
  await verifier('question-3');
  await toucher(page, 'J’ai répondu');
  await expect(titre(page)).toHaveText('Relis ton tuyau');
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

async function faireSonnerChez(page: Page, prenom: string): Promise<void> {
  await expect(titre(page)).toHaveText('Qui décroche\u00a0?');
  await toucher(page, 'Choisir qui décroche');
  await choix(page, prenom).click();
  await toucher(page, 'Faire sonner');
}

/**
 * Une nuit à cinq, chacun disant son vrai tuyau. `suivants` choisit, parmi ceux qui restent, qui
 * décroche aux deuxième et troisième appels. Rend ceux qui ont décroché.
 */
async function passerLaNuit(
  page: Page,
  prenoms: readonly string[],
  suivants: (restants: readonly string[]) => string,
  verifier: Verification = rienAVerifier,
): Promise<string[]> {
  await toucher(page, 'Commencer la nuit');
  const appeles: string[] = [];
  for (let appel = 1; appel <= 3; appel++) {
    if (appel > 1) {
      await expect(titre(page)).toHaveText('Qui décroche\u00a0?');
      await verifier(`debat-${appel}`);
      await faireSonnerChez(page, suivants(prenoms.filter((p) => !appeles.includes(p))));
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

async function rejouerLaNuit(page: Page, verifier: Verification = rienAVerifier): Promise<void> {
  for (const [rang, libelle] of [
    'Appel suivant',
    'Appel suivant',
    'Qui a gagné\u00a0?',
  ].entries()) {
    await expect(titre(page)).toHaveText(/a décroché/);
    await expect(page.getByTestId('moment')).toHaveText(`Appel ${rang + 1} sur 3`);
    await verifier(`nuit-${rang + 1}`);
    await toucher(page, libelle);
  }
}

test('la maison gagne : un voleur décroche, la table l’accuse', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  const { bande, maison } = await lireToutesLesCartes(page, PRENOMS);
  expect([bande.length, maison.length]).toEqual([2, 3]);
  const appeles = await passerLaNuit(
    page,
    PRENOMS,
    // Au moins un voleur décroche.
    (restants) => restants.find((prenom) => bande.includes(prenom)) ?? restants[0],
  );
  const voleurs = appeles.filter((prenom) => bande.includes(prenom));

  await toucher(page, 'Compter les tableaux');
  await expect(titre(page)).toHaveText(
    voleurs.length === 1 ? 'Un tableau a disparu.' : 'Deux tableaux ont disparu.',
  );
  await toucher(page, voleurs.length === 1 ? 'Chercher le voleur' : 'Chercher les voleurs');
  await expect(page.getByTestId('recit')).toHaveCount(3);
  await toucher(page, voleurs.length === 1 ? 'Désigner l’accusé' : 'Désigner les accusés');
  await expect(page.getByTestId('choix')).toHaveCount(3);
  for (const voleur of voleurs) {
    await choix(page, voleur).click();
  }
  await toucher(page, 'Accuser');
  await expect(page.getByTestId('question-posee')).toHaveCount(3);
  await expect(page.getByTestId('jugement')).toHaveText('C’était vrai.');
  await rejouerLaNuit(page);
  await expect(titre(page)).toHaveText('La maison gagne');
  await expect(page.getByTestId('voleur')).toHaveText(bande.map((prenom) => new RegExp(prenom)));

  // La fin survit à un rechargement, puis « Rejouer » distribue une autre nuit.
  await page.reload();
  await expect(titre(page)).toHaveText('La maison gagne');
  await toucher(page, 'Rejouer');
  await expect(titre(page)).toHaveText(passeA('Alice'));
});

test('la bande gagne : deux égalités de suite à l’aube', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  const { bande } = await lireToutesLesCartes(page, PRENOMS);
  const appeles = await passerLaNuit(
    page,
    PRENOMS,
    (restants) => restants.find((prenom) => bande.includes(prenom)) ?? restants[0],
  );
  const un = appeles.filter((prenom) => bande.includes(prenom)).length === 1;
  await toucher(page, 'Compter les tableaux');
  await toucher(page, un ? 'Chercher le voleur' : 'Chercher les voleurs');
  const designer = un ? 'Désigner l’accusé' : 'Désigner les accusés';
  await toucher(page, designer);
  await toucher(page, 'Il y a égalité');
  await expect(page.getByTestId('moment')).toHaveText('Égalité\u00a0: dernier essai');
  await toucher(page, designer);
  await toucher(page, 'Encore une égalité');
  await rejouerLaNuit(page);
  await expect(titre(page)).toHaveText('La bande gagne');

  // Le jeu ne rapporte aucun point : rien au classement, rien à reprendre.
  await toucher(page, 'Retour à l’accueil');
  await expect(titre(page)).toHaveText('La Veillée');
  expect(await lignesDuClassement(page)).toEqual([]);
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Rejouer à Ne quittez pas' }).click();
  await expect(titre(page)).toHaveText(passeA('Alice'));
});

test('la bande gagne : un voleur ment, et la table accuse un innocent', async ({ page }) => {
  await commencerUnePartie(page, PRENOMS);
  const { bande, maison } = await lireToutesLesCartes(page, PRENOMS);
  await toucher(page, 'Commencer la nuit');
  const premier = await quiDecroche(page, PRENOMS);
  await raconter(page, await tenirLAppel(page, PRENOMS));

  // Égalité au deuxième appel : entre les deux voleurs, ou entre deux innocents si un voleur a déjà
  // décroché. Dans les deux cas, un seul tableau disparaît de la nuit.
  const exAequo = bande.includes(premier) ? maison.slice(0, 2) : bande;
  await toucher(page, 'Choisir qui décroche');
  await toucher(page, 'Il y a égalité');
  for (const prenom of exAequo) {
    await choix(page, prenom).click();
  }
  await toucher(page, 'Tirer au sort');
  await expect(page.getByRole('button', { name: 'Choisir quelqu’un d’autre' })).toHaveCount(0);
  const deuxieme = await quiDecroche(page, PRENOMS);
  expect(exAequo).toContain(deuxieme);
  const tuyau = await tenirLAppel(page, PRENOMS);
  const mensonge: Tuyau = {
    ...tuyau,
    camps: tuyau.camps === 'Même camp' ? 'Camps opposés' : 'Même camp',
  };
  await raconter(page, bande.includes(deuxieme) ? mensonge : tuyau);
  await expect(page.getByTestId('recit')).toHaveCount(2);

  const dernier = PRENOMS.find(
    (prenom) => maison.includes(prenom) && ![premier, deuxieme].includes(prenom),
  );
  await faireSonnerChez(page, dernier ?? '');
  await raconter(page, await tenirLAppel(page, PRENOMS));
  await toucher(page, 'Compter les tableaux');
  await expect(titre(page)).toHaveText('Un tableau a disparu.');
  await toucher(page, 'Chercher le voleur');
  await toucher(page, 'Désigner l’accusé');
  await choix(page, dernier ?? '').click();
  await toucher(page, 'Accuser');
  await toucher(page, 'Appel suivant');
  if (bande.includes(deuxieme)) {
    await expect(page.getByTestId('jugement')).toHaveText('C’était faux.');
    await expect(page.getByTestId('vol')).toHaveText('Un tableau a disparu.');
  }
  await toucher(page, 'Appel suivant');
  await toucher(page, 'Qui a gagné\u00a0?');
  await expect(titre(page)).toHaveText('La bande gagne');
  await expect(page.getByTestId('chapeau-fin')).toHaveText('La table a accusé un innocent.');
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
  await toucher(page, 'Relire mon tuyau');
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
  expect(await lireSaCarte(page)).toMatch(/^La (maison|bande)$/);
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
  const { bande } = await lireToutesLesCartes(page, sept);
  expect(bande).toHaveLength(3);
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
    const { bande } = await lireToutesLesCartes(page, huit, async (nom) => {
      if (nom.startsWith('carte-')) {
        const depassement = await page
          .getByTestId('carte')
          .evaluate((contenu) => contenu.scrollHeight - contenu.clientHeight);
        expect.soft(depassement, nom).toBeLessThanOrEqual(0);
        await page.clock.runFor(1_000);
        await page.screenshot({ path: info.outputPath(`huit-${nom}.png`) });
      }
    });
    expect(bande).toHaveLength(3);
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
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`), fullPage: true });
      };

      await verifier('configuration');
      await page.getByText('Les règles du jeu').click();
      await verifier('regles');
      await page.getByText('Les détails et les cas rares').click();
      await page.getByText('Une partie, en exemple').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('regles-entieres');
      await lancer(page);
      const { bande, maison } = await lireToutesLesCartes(page, PRENOMS_LONGS, verifier);
      await verifier('annonce');
      const appeles = await passerLaNuit(
        page,
        PRENOMS_LONGS,
        // Les deux voleurs décrochent toujours.
        (restants) => restants.find((prenom) => bande.includes(prenom)) ?? restants[0],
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
      const innocent = appeles.find((prenom) => maison.includes(prenom)) ?? '';
      await choix(page, bande[0]).click();
      await choix(page, innocent).click();
      await verifier('accuses');
      await toucher(page, 'Accuser');
      await rejouerLaNuit(page, verifier);
      await expect(titre(page)).toHaveText('La bande gagne');
      await verifier('fin');
      await page.getByText('Revoir toute la nuit').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier('fin-entiere');
    });
  }
});
