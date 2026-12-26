import { expect, test, type Locator, type Page } from '@playwright/test';
import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';
import { sansPari } from './paris';
import { laisserLireLaDeclaration } from './declaration';

/** La famille de l'exemple, et un spectateur. */
const FAMILLE = ['Bruno', 'Léa', 'Tom'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Jean-Baptiste', 'Maximilien'];

const LARGEUR = 360;
const HAUTEUR = 740;

/** De quoi laisser l'écran se dessiner, l'horloge de la page étant arrêtée. */
const UN_RIEN = 100;

type Paire = 'Les tours' | 'Les fous' | 'Les cavaliers';

/** La pièce à déclarer avec « J’ai pris… » pour prendre une pièce de cette paire. */
const PIECE: Record<Paire, string> = {
  'Les tours': 'Tour',
  'Les fous': 'Fou',
  'Les cavaliers': 'Cavalier',
};

const PAIRES: readonly Paire[] = ['Les tours', 'Les fous', 'Les cavaliers'];

/** Une paire qui n'est pas celle-là. */
const autreQue = (paire: Paire): Paire => PAIRES.find((autre) => autre !== paire) ?? 'Les tours';

const titre = (page: Page) => page.getByRole('heading', { level: 1 });
const moitie = (page: Page, camp: 'blancs' | 'noirs') => page.getByTestId(`moitie-${camp}`);
const cote = (page: Page, camp: 'blancs' | 'noirs') => page.getByTestId(`cote-${camp}`);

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
  await page.getByRole('link', { name: /^Échec et paire/ }).click();
  await expect(page.getByRole('heading', { name: 'Échec et paire', level: 1 })).toBeVisible();
}

async function reglerLExemple(page: Page): Promise<void> {
  await page.getByLabel('Joueur avec les blancs').selectOption('Léa');
  await page.getByLabel('Joueur avec les noirs').selectOption('Bruno');
  await sansPari(page);
}

async function lancerLaPartie(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie d’Échec et paire – La Veillée');
}

async function toucher(page: Page, libelle: string): Promise<void> {
  await page.getByRole('button', { name: libelle, exact: true }).click();
  if (libelle === 'Fin de partie') {
    await laisserLireLaDeclaration(page);
  }
}

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

/** « C’est moi », touché le temps de prendre le téléphone : un toucher trop tôt est ignoré. */
async function prendreLeTelephone(page: Page): Promise<void> {
  const bouton = page.getByRole('button', { name: 'C’est moi', exact: true });
  await expect(bouton).toBeVisible();
  if (await page.evaluate(() => '__pwClock' in globalThis)) {
    await page.clock.runFor(UN_INSTANT);
  } else {
    await page.waitForTimeout(UN_INSTANT);
  }
  await bouton.click();
}

/**
 * Le joueur qui tient le téléphone garde le doigt sur le bouton sous la carte : sa paire
 * n'est dans la page que pendant l'appui.
 */
async function lireSaPaire(page: Page): Promise<Paire> {
  const secret = page.getByTestId('paire-secrete');
  const bouton = page.getByTestId('bouton-mot');
  await expect(secret).toHaveCount(0);
  await bouton.hover();
  const avant = await bouton.boundingBox();
  await page.mouse.down();
  const texte = (await secret.textContent())?.trim() ?? '';
  // La carte qui se retourne ne fait pas bouger le bouton sous le doigt.
  expect(await bouton.boundingBox()).toEqual(avant);
  await page.mouse.up();
  await expect(secret).toHaveCount(0);
  expect(PAIRES).toContain(texte);
  return texte as Paire;
}

type Verification = (nom: string) => Promise<void>;
const rienAVerifier: Verification = async () => undefined;

/** Chacun découvre sa paire à son tour : rend celles des blancs et des noirs. */
async function decouvrirLesPaires(
  page: Page,
  blancs: string,
  noirs: string,
  verifier: Verification = rienAVerifier,
): Promise<[Paire, Paire]> {
  const paires: Paire[] = [];
  for (const prenom of [blancs, noirs]) {
    await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
    await verifier(`passage-${paires.length}`);
    await prendreLeTelephone(page);
    await expect(titre(page)).toHaveText(`${prenom}, ta paire secrète`);
    await expect(page.getByRole('button', { name: 'J’ai vu ma paire' })).toBeDisabled();
    await verifier(`lecture-${paires.length}`);
    paires.push(await lireSaPaire(page));
    await toucher(page, 'J’ai vu ma paire');
  }
  await expect(page.getByRole('button', { name: 'Commencer' })).toBeVisible();
  return [paires[0], paires[1]];
}

/**
 * « J’ai pris… », puis la pièce, sur la moitié du joueur au trait. `horlogeArretee` : l'horloge de
 * la page est arrêtée, l'écran ne se dessine qu'à mesure qu'on la fait avancer.
 */
async function prendre(
  page: Page,
  camp: 'blancs' | 'noirs',
  piece: string,
  horlogeArretee = false,
): Promise<void> {
  await cote(page, camp).getByRole('button', { name: 'J’ai pris…' }).click();
  if (horlogeArretee) {
    await page.clock.runFor(UN_RIEN);
  }
  await cote(page, camp).getByRole('button', { name: piece, exact: true }).click();
  if (horlogeArretee) {
    await page.clock.runFor(UN_RIEN);
  }
}

/** « J’accuse », puis la paire, sur la moitié du joueur au trait. */
async function accuser(page: Page, camp: 'blancs' | 'noirs', paire: Paire): Promise<void> {
  await cote(page, camp)
    .getByRole('button', { name: /^J’accuse/ })
    .click();
  await cote(page, camp).getByRole('button', { name: paire, exact: true }).click();
}

async function annonce(page: Page, texte: string): Promise<void> {
  await expect(page.getByTestId('annonce-blancs')).toHaveText(texte);
  await expect(page.getByTestId('annonce-noirs')).toHaveText(texte);
}

/** Arrête l'horloge de la page : le temps n'avance plus qu'à la demande. */
async function arreterLHorloge(page: Page): Promise<void> {
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(maintenant + 1_000);
}

async function avancerJusquA(page: Page, element: Locator): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(UN_RIEN);
      return element.count();
    })
    .toBeGreaterThan(0);
}

test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

test('partie gagnée par la paire : secrets à l’appui, prises déclarées, revanche et « Rejouer »', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLeJeu(page);

  // Les règles sont repliées à l'arrivée ; dépliées, elles racontent l'exemple.
  await expect(page.getByTestId('regle').first()).toBeHidden();
  await page.getByText('Les règles du jeu').click();
  await expect(page.getByTestId('regles-but')).toHaveText(
    'Prends les deux pièces de la paire secrète de ton adversaire, ou fais-le mat.',
  );
  await expect(page.getByTestId('exemple')).toContainText(
    'Au 15ᵉ coup, Léa prend un fou : « Échec et paire : Léa gagne ».',
  );

  await reglerLExemple(page);
  await expect(page.getByRole('radio', { name: 'Sans limite de temps' })).toBeChecked();
  await lancerLaPartie(page);
  const [paireDeLea, paireDeBruno] = await decouvrirLesPaires(page, 'Léa', 'Bruno');

  // Avant « Commencer », rien à déclarer ; les paires restent secrètes.
  await expect(page.getByRole('button', { name: 'J’ai pris…' })).toHaveCount(0);
  await expect(page.getByTestId('etat-paire-blancs')).toHaveText('Paire secrète');
  await expect(page.getByTestId('etat-paire-noirs')).toHaveText('Paire secrète');
  await expect(page.getByTestId('temps-blancs')).toHaveCount(0);
  await toucher(page, 'Commencer');

  // Seule la moitié de Léa propose « J’ai pris… ».
  await expect(cote(page, 'blancs').getByRole('button', { name: 'J’ai pris…' })).toBeVisible();
  await expect(cote(page, 'noirs').getByRole('button', { name: 'J’ai pris…' })).toHaveCount(0);

  // Léa prend une pièce qui n'est pas de la paire de Bruno : « Manqué, Léa ».
  await prendre(page, 'blancs', PIECE[autreQue(paireDeBruno)]);
  await annonce(page, 'Manqué, Léa');
  // Une seule prise déclarée par tour : on ne sonde pas la paire adverse.
  await expect(cote(page, 'blancs').getByRole('button', { name: 'J’ai pris…' })).toBeDisabled();
  // Elle touche sa moitié (deux fois, par maladresse) : c'est à Bruno.
  await moitie(page, 'blancs').dblclick();
  await expect(moitie(page, 'noirs')).toHaveAttribute('data-au-trait', 'true');
  await expect(cote(page, 'noirs').getByRole('button', { name: 'J’ai pris…' })).toBeVisible();

  // Bruno prend une pièce de la paire de Léa : « Touché, Bruno : plus qu’une », sa paire est connue.
  await prendre(page, 'noirs', PIECE[paireDeLea]);
  await annonce(page, 'Touché, Bruno : plus qu’une');
  await expect(page.getByTestId('etat-paire-blancs')).toHaveText(
    `Touché : ${paireDeLea.toLowerCase()}`,
  );
  await expect(cote(page, 'noirs').getByRole('button', { name: /^J’accuse/ })).toBeDisabled();
  await moitie(page, 'noirs').click();
  // La paire de Léa est touchée : pour accuser, il faut une paire intacte.
  await expect(cote(page, 'blancs').getByRole('button', { name: 'J’accuse (1)' })).toBeDisabled();

  // Léa prend les deux pièces de la paire de Bruno : « Échec et paire : Léa gagne ».
  await prendre(page, 'blancs', PIECE[paireDeBruno]);
  await annonce(page, 'Touché, Léa : plus qu’une');
  await moitie(page, 'blancs').click();
  await moitie(page, 'noirs').click();
  await prendre(page, 'blancs', PIECE[paireDeBruno]);

  await expect(page.getByTestId('titre-fin')).toHaveText('Échec et paire : Léa gagne');
  await expect(page.getByTestId('bilan-fin')).toHaveText('Léa a pris la paire de Bruno.');
  await expect(page.getByTestId('paire-revelee')).toHaveText([paireDeLea, paireDeBruno]);
  await expect(page.locator('body')).not.toContainText(/points?\b|classement/);
  expect(await lignesDuClassement(page)).toEqual(['1Léa3points', '2Bruno0point']);

  // La revanche : couleurs inversées, nouvelles paires, Bruno découvre la sienne d'abord.
  await toucher(page, 'Revanche');
  await decouvrirLesPaires(page, 'Bruno', 'Léa');
  await expect(moitie(page, 'blancs')).toContainText('Bruno');
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Nulle');
  await expect(page.getByTestId('titre-fin')).toHaveText('Nulle');
  expect(await lignesDuClassement(page)).toEqual(['1Léa3points', '2Bruno0point']);
  await toucher(page, 'Retour à l’accueil');

  // « Rejouer » relance la revanche telle qu'elle a été retenue : Bruno a les blancs.
  await page.getByRole('link', { name: 'Rejouer à Échec et paire' }).click();
  await expect(page).toHaveTitle('Partie d’Échec et paire – La Veillée');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
});

test('accusation fausse, puis juste : les paires deviennent fragiles', async ({ page }) => {
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLeJeu(page);
  await reglerLExemple(page);
  await expect(page.getByTestId('choix-deux-accusations')).toHaveCount(0);
  await lancerLaPartie(page);
  const [paireDeLea, paireDeBruno] = await decouvrirLesPaires(page, 'Léa', 'Bruno');
  await toucher(page, 'Commencer');

  // Léa accuse faux : c'est sa paire qui devient fragile, sans être nommée.
  await accuser(page, 'blancs', autreQue(paireDeBruno));
  await annonce(page, 'Accusation fausse : la paire de Léa devient fragile');
  await expect(page.getByTestId('etat-paire-blancs')).toHaveText('Paire fragile');
  await expect(page.getByTestId('etat-paire-noirs')).toHaveText('Paire secrète');
  await expect(cote(page, 'blancs').getByRole('button', { name: 'J’accuse (0)' })).toBeDisabled();
  await moitie(page, 'blancs').click();

  // Bruno, dont la paire est intacte, accuse juste : la paire de Léa est fragile, toujours secrète.
  await accuser(page, 'noirs', paireDeLea);
  await annonce(page, 'Accusation juste : la paire de Léa est fragile');
  await expect(page.getByTestId('etat-paire-blancs')).toHaveText('Paire fragile');
  await expect(cote(page, 'noirs').getByRole('button', { name: 'J’accuse (0)' })).toBeDisabled();
  await moitie(page, 'noirs').click();
  await moitie(page, 'blancs').click();

  // Une seule prise suffit à Bruno.
  await prendre(page, 'noirs', PIECE[paireDeLea]);
  await expect(page.getByTestId('titre-fin')).toHaveText('Échec et paire : Bruno gagne');
});

test('par élimination, la paire ne fait plus de doute : on ne peut plus l’accuser', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLeJeu(page);
  await reglerLExemple(page);
  await lancerLaPartie(page);
  const [, paireDeBruno] = await decouvrirLesPaires(page, 'Léa', 'Bruno');
  await toucher(page, 'Commencer');
  const [premier, second] = (Object.keys(PIECE) as Paire[]).filter((p) => p !== paireDeBruno);
  const jAccuse = cote(page, 'blancs').getByRole('button', { name: 'J’accuse (1)' });

  await prendre(page, 'blancs', PIECE[premier]);
  await moitie(page, 'blancs').click();
  await moitie(page, 'noirs').click();
  await expect(jAccuse).toBeEnabled();
  await prendre(page, 'blancs', PIECE[second]);
  await moitie(page, 'blancs').click();
  await moitie(page, 'noirs').click();

  await expect(jAccuse).toBeDisabled();
  await expect(cote(page, 'blancs')).toContainText(
    'Paire adverse trouvée\u00a0: prends ses deux pièces.',
  );
  await prendre(page, 'blancs', PIECE[paireDeBruno]);
  await annonce(page, 'Touché, Léa : plus qu’une');
});

test('avec la pendule, reprise après un rechargement : paires, prises et temps gardés, en pause', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLeJeu(page);
  await reglerLExemple(page);
  await page.getByRole('radio', { name: 'Avec la pendule' }).check();
  await page.getByLabel('15 minutes pour les blancs', { exact: true }).check();
  await lancerLaPartie(page);
  const [, paireDeBruno] = await decouvrirLesPaires(page, 'Léa', 'Bruno');

  await arreterLHorloge(page);
  await toucher(page, 'Commencer');
  await page.clock.runFor(20_500);
  await expect(page.getByTestId('temps-blancs')).toHaveText('14:40');
  await prendre(page, 'blancs', PIECE[paireDeBruno], true);
  await annonce(page, 'Touché, Léa : plus qu’une');

  // La page est rechargée pendant le tour de Léa, 60 secondes plus tard à l'heure de l'appareil.
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(maintenant + 60_000);
  await page.reload();
  await avancerJusquA(page, page.getByTestId('consigne-pendule'));
  await expect(page.getByTestId('consigne-pendule')).toHaveText(
    'La page a été rechargée : le temps écoulé a été décompté et la partie s’est mise en pause.',
  );
  await expect(page.getByTestId('temps-blancs')).toHaveText('13:40');
  await expect(page.getByTestId('etat-paire-noirs')).toHaveText(
    `Touché : ${paireDeBruno.toLowerCase()}`,
  );

  // Reprise : Léa a déjà déclaré sa prise de ce tour, elle la garde après le rechargement.
  await toucher(page, 'Reprendre');
  await page.clock.runFor(UN_RIEN);
  await expect(cote(page, 'blancs').getByRole('button', { name: 'J’ai pris…' })).toBeDisabled();
  for (const camp of ['blancs', 'noirs'] as const) {
    await moitie(page, camp).click();
    await page.clock.runFor(UN_RIEN);
  }
  // Au tour suivant, Léa prend la deuxième pièce et gagne.
  await prendre(page, 'blancs', PIECE[paireDeBruno], true);
  await expect(page.getByTestId('titre-fin')).toHaveText('Échec et paire : Léa gagne');
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms', () => {
  interface Defauts {
    readonly motsCoupes: string[];
    readonly horsEcran: string[];
  }

  /** Un mot ne passe à la ligne qu'à une espace ou après un trait d'union, et reste à l'écran. */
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
        if (parent.closest('.visuellement-cache, dialog:not([open]), script, style') !== null) {
          continue;
        }
        const segment = /[^ \t\r\n-]+-?/g;
        for (let mot = segment.exec(texte); mot !== null; mot = segment.exec(texte)) {
          const etendue = document.createRange();
          etendue.setStart(noeud, mot.index);
          etendue.setEnd(noeud, mot.index + mot[0].length);
          const rectangles = Array.from(etendue.getClientRects()).filter((r) => r.width > 0);
          // Le texte de la moitié retournée est à l'envers : on compte ses lignes en hauteur.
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

  async function verifier(page: Page, nom: string, info: { outputPath(nom: string): string }) {
    expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
      nom,
    ).toBeLessThanOrEqual(0);
    expect(await defautsDeMiseEnPage(page), nom).toEqual({ motsCoupes: [], horsEcran: [] });
    await page.screenshot({ path: info.outputPath(`${nom}.png`) });
  }

  for (const affichage of AFFICHAGES) {
    test(`chaque écran s’ouvre en haut, sans débordement, les deux moitiés sans recouvrement, affichage ${affichage}`, async ({
      page,
    }, info) => {
      await choisirLAffichage(page, affichage);
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await page.goto('./#/echec-et-paire');
      await expect(page.getByRole('heading', { name: 'Échec et paire', level: 1 })).toBeVisible();
      await verifier(page, 'configuration', info);
      await page.getByText('Les règles du jeu').click();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      // Tout déplié : les détails et l'exemple compris.
      await page.locator('app-regles details').evaluateAll((volets) => {
        volets.forEach((volet) => ((volet as HTMLDetailsElement).open = true));
      });
      await verifier(page, 'regles', info);

      await page.getByLabel('Joueur avec les blancs').selectOption('Marie-Christine');
      await page.getByLabel('Joueur avec les noirs').selectOption('Jean-Baptiste');
      await page.getByRole('radio', { name: 'Avec la pendule' }).check();
      // Les écrans des paris, communs, se mesurent à La pendule d’échecs et à Échecs au dé.
      await sansPari(page);
      await lancerLaPartie(page);
      const [, paireDesNoirs] = await decouvrirLesPaires(
        page,
        'Marie-Christine',
        'Jean-Baptiste',
        (nom) => verifier(page, nom, info),
      );
      await verifier(page, 'pendule', info);

      await toucher(page, 'Commencer');
      await prendre(page, 'blancs', PIECE[autreQue(paireDesNoirs)]);
      await verifier(page, 'annonce', info);
      await moitie(page, 'blancs').click();
      await moitie(page, 'noirs').click();
      // On mesure une fois le tour des blancs affiché : avant, l'écran montre encore le tour des
      // noirs et l'annonce « Manqué, Marie-Christine », qui passe à la ligne en 360 px et fait
      // déborder la page d'une fraction de pixel.
      await expect(cote(page, 'blancs').getByRole('button', { name: 'J’ai pris…' })).toBeVisible();
      // Ouvrir un choix ou passer le tour ne déplace rien sous le doigt.
      const centre = () => page.getByRole('button', { name: 'Fin de partie' }).boundingBox();
      const centreAvant = await centre();
      await cote(page, 'blancs').getByRole('button', { name: 'J’ai pris…' }).click();
      await verifier(page, 'choix-de-la-prise', info);
      expect(await centre()).toEqual(centreAvant);
      await toucher(page, 'Annuler');
      await moitie(page, 'blancs').click();
      await expect(cote(page, 'noirs').getByRole('button', { name: 'J’ai pris…' })).toBeVisible();
      expect(await centre()).toEqual(centreAvant);
      await moitie(page, 'noirs').click();
      expect(await centre()).toEqual(centreAvant);

      // Les deux moitiés ne se recouvrent pas, et la moitié d'en haut est retournée avec ses
      // actions.
      const cadres = await page
        .locator('[data-testid^="moitie-"], [data-testid^="complement-"]')
        .evaluateAll((elements) =>
          elements.map((element) => {
            const { top, bottom } = element.getBoundingClientRect();
            return { haut: top, bas: bottom };
          }),
        );
      expect(cadres).toHaveLength(4);
      for (let rang = 1; rang < cadres.length; rang++) {
        expect(cadres[rang - 1].bas).toBeLessThanOrEqual(cadres[rang].haut);
      }
      for (const cadre of [cadres[1], cadres[2]]) {
        expect(cadre.bas - cadre.haut).toBeGreaterThanOrEqual(100);
      }
      await expect(moitie(page, 'noirs')).toHaveCSS('transform', /^matrix\(-1, /);
      await expect(page.getByTestId('complement-noirs')).toHaveCSS('transform', /^matrix\(-1, /);

      await accuser(page, 'blancs', paireDesNoirs);
      // Une prise ou une accusation par tour : la prise attend le tour suivant.
      await expect(cote(page, 'blancs').getByRole('button', { name: 'J’ai pris…' })).toBeDisabled();
      await moitie(page, 'blancs').click();
      await moitie(page, 'noirs').click();
      await prendre(page, 'blancs', PIECE[paireDesNoirs]);
      await expect(page.getByTestId('titre-fin')).toHaveText(
        'Échec et paire : Marie-Christine gagne',
      );
      await verifier(page, 'fin', info);
    });
  }
});

test('rechargement pendant la découverte, retour arrière, « Annuler », puis mat et nulle', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLeJeu(page);
  await reglerLExemple(page);
  await lancerLaPartie(page);

  // Léa voit sa paire ; recharger la page ne la change pas, et ne montre pas celle de Bruno.
  await prendreLeTelephone(page);
  const paireDeLea = await lireSaPaire(page);
  await page.reload();
  await expect(titre(page)).toHaveText('Léa, ta paire secrète');
  expect(await lireSaPaire(page)).toBe(paireDeLea);
  await toucher(page, 'J’ai vu ma paire');
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await prendreLeTelephone(page);
  const paireDeBruno = await lireSaPaire(page);
  await toucher(page, 'J’ai vu ma paire');
  await toucher(page, 'Commencer');

  // Léa déclare une prise ratée, puis le navigateur revient en arrière : tout est gardé.
  await prendre(page, 'blancs', PIECE[autreQue(paireDeBruno)]);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Échec et paire', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(moitie(page, 'blancs')).toHaveAttribute('data-au-trait', 'true');
  await expect(cote(page, 'blancs').getByRole('button', { name: 'J’ai pris…' })).toBeDisabled();
  await moitie(page, 'blancs').click();

  // « Fin de partie », puis « Annuler » : c'est toujours à Bruno.
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Annuler');
  await expect(moitie(page, 'noirs')).toHaveAttribute('data-au-trait', 'true');

  // Bruno fait mat : il gagne, les paires sont révélées.
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Bruno');
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne');
  await expect(page.getByTestId('bilan-fin')).toHaveText('Mat ou abandon, sur l’échiquier.');
  await expect(page.getByTestId('paire-revelee')).toHaveText([paireDeLea, paireDeBruno]);
  expect(await lignesDuClassement(page)).toEqual(['1Bruno3points', '2Léa0point']);

  // La revanche se finit en nulle : les points ne bougent pas, même après un rechargement.
  await toucher(page, 'Revanche');
  await decouvrirLesPaires(page, 'Bruno', 'Léa');
  await toucher(page, 'Commencer');
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Nulle');
  await expect(page.getByTestId('titre-fin')).toHaveText('Nulle');
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toHaveText('Nulle');
  expect(await lignesDuClassement(page)).toEqual(['1Bruno3points', '2Léa0point']);
});
