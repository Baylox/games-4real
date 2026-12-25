import { expect, test, type Locator, type Page } from '@playwright/test';
import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';
import { parier, sansPari } from './paris';
import { laisserLireLaDeclaration } from './declaration';

/** La famille de l'exemple, et un spectateur. */
const FAMILLE = ['Bruno', 'Léa', 'Tom'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Jean-Baptiste', 'Maximilien'];

/** De quoi laisser l'écran se dessiner, l'horloge de la page étant arrêtée. */
const UN_RIEN = 100;

const titre = (page: Page) => page.getByRole('heading', { level: 1 });
const moitie = (page: Page, camp: 'blancs' | 'noirs') => page.getByTestId(`moitie-${camp}`);
const temps = (page: Page, camp: 'blancs' | 'noirs') => page.getByTestId(`temps-${camp}`);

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

async function ouvrirLaPendule(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^La pendule d’échecs/ }).click();
  await expect(page.getByRole('heading', { name: 'La pendule d’échecs', level: 1 })).toBeVisible();
}

/** Arrête l'horloge de la page : le temps n'avance plus qu'à la demande. */
async function arreterLHorloge(page: Page): Promise<void> {
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(maintenant + 1_000);
}

async function avancer(page: Page, millisecondes: number): Promise<void> {
  await page.clock.runFor(millisecondes);
}

/** Léa avec les blancs et 15 minutes, Bruno avec les noirs et `minutesDeBruno`. */
async function reglerLExemple(page: Page, minutesDeBruno: 1 | 5): Promise<void> {
  await page.getByLabel('Joueur avec les blancs').selectOption('Léa');
  await page.getByLabel('Joueur avec les noirs').selectOption('Bruno');
  await sansPari(page);
  await page.getByLabel('15 minutes pour les blancs', { exact: true }).check();
  await page
    .getByLabel(minutesDeBruno === 1 ? '1 minute pour les noirs' : '5 minutes pour les noirs', {
      exact: true,
    })
    .check();
}

/** Fait avancer l'horloge arrêtée jusqu'à ce que l'élément apparaisse : l'application démarre. */
async function avancerJusquA(page: Page, element: Locator): Promise<void> {
  await expect
    .poll(async () => {
      await avancer(page, UN_RIEN);
      return element.count();
    })
    .toBeGreaterThan(0);
}

/** `parierAvant` : ce que font ceux qui regardent avant que la pendule s'affiche. */
async function lancerLaPartie(
  page: Page,
  parierAvant: () => Promise<void> = async () => undefined,
): Promise<void> {
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await avancer(page, UN_RIEN);
  await parierAvant();
  await expect(page).toHaveTitle('Partie de La pendule d’échecs – La Veillée');
  await expect(moitie(page, 'blancs')).toBeVisible();
}

async function toucher(page: Page, libelle: string): Promise<void> {
  await page.getByRole('button', { name: libelle, exact: true }).click();
  await avancer(page, UN_RIEN);
  if (libelle === 'Fin de partie') {
    await laisserLireLaDeclaration(page);
  }
}

async function toucherLaMoitie(page: Page, camp: 'blancs' | 'noirs'): Promise<void> {
  await moitie(page, camp).click();
  await avancer(page, UN_RIEN);
}

test('partie au temps : le temps de Bruno tombe, Léa gagne, puis la revanche et « Rejouer »', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLaPendule(page);

  // Les règles sont repliées à l'arrivée ; dépliées, elles racontent l'exemple.
  await expect(page.getByTestId('regle').first()).toBeHidden();
  await page.getByText('Les règles du jeu').click();
  await expect(page.getByTestId('regles-but')).toHaveText(
    'Gagne ta partie d’échecs avant que ton temps tombe à zéro.',
  );
  await expect(page.getByTestId('exemple')).toContainText(
    'Le temps de Bruno tombe à zéro : Léa gagne, même si Bruno allait la mettre mat.',
  );

  await reglerLExemple(page, 1);
  await arreterLHorloge(page);
  await lancerLaPartie(page);
  await expect(moitie(page, 'blancs')).toContainText('Léa');
  await expect(temps(page, 'blancs')).toHaveText('15:00');
  await expect(moitie(page, 'noirs')).toContainText('Bruno');
  await expect(temps(page, 'noirs')).toHaveText('1:00');

  // Avant « Commencer », toucher sa moitié ne fait rien.
  await toucherLaMoitie(page, 'blancs');
  await avancer(page, 5_000);
  await expect(temps(page, 'blancs')).toHaveText('15:00');

  // La pendule se redessine au dixième : on lit les temps entre deux secondes.
  await toucher(page, 'Commencer');
  await avancer(page, 20_500 - UN_RIEN);
  await expect(temps(page, 'blancs')).toHaveText('14:40');
  // La moitié de Bruno n'est pas à lui : elle ne fait rien.
  await toucherLaMoitie(page, 'noirs');
  await expect(moitie(page, 'blancs')).toHaveAttribute('data-au-trait', 'true');

  // Léa joue, touche sa moitié (deux fois, par maladresse) : le temps de Bruno part.
  await moitie(page, 'blancs').dblclick();
  await avancer(page, 49_500);
  await expect(moitie(page, 'noirs')).toHaveAttribute('data-au-trait', 'true');
  await expect(temps(page, 'blancs')).toHaveText('14:40');
  await expect(temps(page, 'noirs')).toHaveText('0:11');
  await expect(moitie(page, 'noirs')).toHaveAttribute('data-alerte', 'false');

  // Les 10 dernières secondes : en rouge, aux dixièmes.
  await avancer(page, 1_000);
  await expect(temps(page, 'noirs')).toHaveText(/^9,[5-7]$/);
  await expect(moitie(page, 'noirs')).toHaveAttribute('data-alerte', 'true');

  await avancer(page, 10_000);
  await expect(page.getByTestId('titre-fin')).toHaveText('Léa gagne au temps');
  await expect(page.getByTestId('bilan-fin')).toHaveText('Le temps de Bruno est tombé à zéro.');
  await expect(page.locator('body')).not.toContainText(/points?\b|classement/);
  expect(await lignesDuClassement(page)).toEqual(['1Léa3points', '2Bruno0point']);

  // La revanche : couleurs inversées, chacun garde son temps.
  await toucher(page, 'Revanche');
  await expect(moitie(page, 'blancs')).toContainText('Bruno');
  await expect(temps(page, 'blancs')).toHaveText('1:00');
  await expect(temps(page, 'noirs')).toHaveText('15:00');
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Nulle');
  await toucher(page, 'Retour à l’accueil');

  // « Rejouer » relance la revanche, telle qu'elle a été retenue.
  await page.getByRole('link', { name: 'Rejouer à La pendule d’échecs' }).click();
  await avancer(page, UN_RIEN);
  await expect(page).toHaveTitle('Partie de La pendule d’échecs – La Veillée');
  await expect(moitie(page, 'blancs')).toContainText('Bruno');
  await expect(temps(page, 'noirs')).toHaveText('15:00');
});

test('mat, puis nulle : on dit au téléphone comment la partie s’est finie', async ({ page }) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLaPendule(page);
  await reglerLExemple(page, 5);
  await arreterLHorloge(page);
  await lancerLaPartie(page);

  await toucher(page, 'Commencer');
  await avancer(page, 10_000);
  await toucherLaMoitie(page, 'blancs');
  await avancer(page, 5_000);

  // « Fin de partie » arrête les temps ; « Annuler » revient à la pendule, en pause.
  await toucher(page, 'Fin de partie');
  await expect(titre(page)).toHaveText('Fin de partie');
  await expect(page.getByTestId('question-vainqueur')).toHaveText('Mat ou abandon : qui gagne ?');
  await avancer(page, 30_000);
  await toucher(page, 'Annuler');
  await expect(temps(page, 'noirs')).toHaveText('4:55');
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible();

  await toucher(page, 'Fin de partie');
  await toucher(page, 'Bruno');
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne');
  await expect(page.getByTestId('bilan-fin')).toHaveText('Mat ou abandon, sur l’échiquier.');
  await expect(page.getByTestId('resultat-joueur').nth(1)).toContainText('4:55');
  await expect(page.locator('body')).not.toContainText(/points?\b|classement/);

  // Recharger l'écran de fin ne redonne pas les points.
  const classement = await lignesDuClassement(page);
  await page.clock.resume();
  await page.reload();
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne');
  expect(await lignesDuClassement(page)).toEqual(classement);

  await page.getByRole('button', { name: 'Revanche' }).click();
  await page.getByRole('button', { name: 'Fin de partie' }).click();
  await laisserLireLaDeclaration(page);
  await page.getByRole('button', { name: 'Nulle' }).click();
  await expect(page.getByTestId('titre-fin')).toHaveText('Nulle');
  await expect(page.getByTestId('bilan-fin')).toHaveText('Personne ne gagne.');
  expect(await lignesDuClassement(page)).toEqual(classement);
});

test('pause, puis reprise après un rechargement : le temps écoulé est décompté, en pause', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLaPendule(page);
  await reglerLExemple(page, 5);
  await arreterLHorloge(page);
  await lancerLaPartie(page);
  await toucher(page, 'Commencer');
  await avancer(page, 3_000 - UN_RIEN);

  // La pause arrête les deux temps.
  await toucher(page, 'Pause');
  await expect(page.getByTestId('consigne-pendule')).toHaveText(
    'Pause : les deux temps sont arrêtés.',
  );
  await avancer(page, 60_000);
  await expect(temps(page, 'blancs')).toHaveText('14:57');
  await toucher(page, 'Reprendre');
  await avancer(page, 7_500 - UN_RIEN);
  await expect(temps(page, 'blancs')).toHaveText('14:50');

  // Il reste 14:49,5 à Léa. La page est rechargée pendant son tour, 60,5 secondes plus tard à
  // l'heure de l'appareil, horloge toujours arrêtée : il doit lui rester exactement 13:49.
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(maintenant + 60_500);
  await page.reload();
  // L'horloge arrêtée, l'application ne démarre qu'à mesure qu'on la fait avancer.
  await avancerJusquA(page, page.getByTestId('consigne-pendule'));
  await expect(page.getByTestId('consigne-pendule')).toHaveText(
    'La page a été rechargée : le temps écoulé a été décompté et la partie s’est mise en pause.',
  );
  await expect(temps(page, 'blancs')).toHaveText('13:49');
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible();

  // Depuis l'accueil, la partie se reprend, toujours en pause.
  await page.goto('./');
  await avancerJusquA(page, page.getByRole('link', { name: 'Reprendre la partie' }));
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await avancerJusquA(page, page.getByRole('button', { name: 'Reprendre' }));
  await avancer(page, 30_000);
  await expect(temps(page, 'blancs')).toHaveText('13:49');
  await toucher(page, 'Reprendre');
  await toucherLaMoitie(page, 'blancs');
  await expect(moitie(page, 'noirs')).toHaveAttribute('data-au-trait', 'true');
});

test.describe('sur un téléphone de 360 × 740, avec de longs prénoms', () => {
  const LARGEUR = 360;
  const HAUTEUR = 740;
  test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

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
    test(`la pendule tient dans l’écran, les deux moitiés bien grandes, et chaque écran s’ouvre en haut, affichage ${affichage}`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await choisirLAffichage(page, affichage);
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await page.goto('./#/la-pendule');
      await expect(
        page.getByRole('heading', { name: 'La pendule d’échecs', level: 1 }),
      ).toBeVisible();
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
      await arreterLHorloge(page);
      await lancerLaPartie(page, () =>
        parier(
          page,
          'Maximilien',
          ['Marie-Christine', 'Marie-Christine (blancs)', 'Mat ou abandon'],
          async (ecran) => {
            await avancer(page, UN_RIEN);
            await verifier(page, ecran, info);
          },
        ),
      );
      await verifier(page, 'pendule', info);

      await toucher(page, 'Commencer');
      await avancer(page, 2_000);
      await verifier(page, 'tour', info);

      // Les deux moitiés tiennent dans l'écran, sans se recouvrir, et se touchent sans viser.
      const cadres = await page.locator('[data-testid^="moitie-"]').evaluateAll((moities) =>
        moities.map((element) => {
          const { top, bottom } = element.getBoundingClientRect();
          return { haut: top, bas: bottom };
        }),
      );
      expect(cadres).toHaveLength(2);
      const [noirs, blancs] = cadres;
      expect(noirs.haut).toBeGreaterThanOrEqual(0);
      expect(blancs.bas).toBeLessThanOrEqual(HAUTEUR);
      expect(noirs.bas).toBeLessThanOrEqual(blancs.haut);
      for (const cadre of cadres) {
        expect(cadre.bas - cadre.haut).toBeGreaterThanOrEqual(150);
      }
      await expect(moitie(page, 'noirs')).toHaveCSS('transform', /^matrix\(-1, /);

      await toucher(page, 'Fin de partie');
      await verifier(page, 'declaration', info);
      await toucher(page, 'Marie-Christine');
      await expect(page.getByTestId('titre-fin')).toHaveText('Marie-Christine gagne');
      await verifier(page, 'fin', info);

      await toucher(page, 'Marie-Christine (blancs)');
      await expect(page.getByTestId('meilleur-flair')).toContainText('Maximilien');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await verifier(page, 'paris-devoiles', info);
    });
  }
});

test('le pari de la table à cinq : secrets, repris après un rechargement, dévoilés à la fin', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, ['Bruno', 'Léa', 'Tom', 'Emma', 'Paul']);
  await ouvrirLaPendule(page);
  await expect(page.getByTestId('option-paris').getByRole('checkbox')).toBeChecked();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();

  await parier(page, 'Tom', ['Léa', 'Léa (noirs)', 'Au temps']);
  // Rechargée au milieu des paris, la page revient au suivant, sans rien montrer.
  await expect(titre(page)).toHaveText('Passe le téléphone à Emma');
  await page.reload();
  await parier(page, 'Emma', ['Bruno', 'Bruno (blancs)', 'Mat ou abandon']);
  await parier(page, 'Paul', ['Bruno', 'Léa (noirs)', 'Mat ou abandon']);

  await page.getByRole('button', { name: 'Commencer' }).click();
  await page.getByRole('button', { name: 'Fin de partie' }).click();
  await laisserLireLaDeclaration(page);
  await page.getByRole('button', { name: 'Bruno' }).click();
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne');
  await expect(page.getByTestId('parieur')).toHaveCount(0);
  await page.getByRole('button', { name: 'Léa (noirs)' }).click();
  await expect(page.getByTestId('meilleur-flair')).toHaveText('Meilleur flair : Paul');
  await expect(page.getByTestId('meilleur-flair')).toBeFocused();
  await expect(page.getByTestId('defi')).toHaveText('Paul peut défier Bruno.');
  await expect(page.getByTestId('parieur')).toHaveCount(3);
  // Les paris ne donnent rien au classement.
  expect(await lignesDuClassement(page)).toEqual(['1Bruno3points', '2Léa0point']);

  // « Revanche », puis « Rejouer » : on parie de nouveau, ou on clôt les paris.
  await page.getByRole('button', { name: 'Revanche' }).click();
  await expect(titre(page)).toHaveText('Passe le téléphone à Tom');
  await page.getByRole('button', { name: 'Clore les paris et jouer' }).click();
  await page.getByRole('button', { name: 'Fin de partie' }).click();
  await laisserLireLaDeclaration(page);
  await page.getByRole('button', { name: 'Nulle' }).click();
  await expect(page.getByTestId('titre-fin')).toHaveText('Nulle');
  await expect(page.getByTestId('question-dame')).toHaveCount(0);
  await page.getByRole('button', { name: 'Retour à l’accueil' }).click();
  await page.getByRole('link', { name: 'Rejouer à La pendule d’échecs' }).click();
  await expect(titre(page)).toHaveText('Passe le téléphone à Tom');
});

test('Armageddon : la nulle fait gagner les noirs ; « Fin de partie » avant « Commencer »', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLaPendule(page);
  await reglerLExemple(page, 5);
  await page.getByTestId('option-armageddon').getByRole('checkbox').check();
  await arreterLHorloge(page);
  await lancerLaPartie(page);

  // Avant « Commencer », on peut déjà annuler ou finir : le temps ne bouge pas.
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Annuler');
  await expect(temps(page, 'blancs')).toHaveText('15:00');
  await expect(page.getByRole('button', { name: 'Commencer' })).toBeVisible();

  await toucher(page, 'Commencer');
  await avancer(page, 4_000);
  await toucherLaMoitie(page, 'blancs');
  await avancer(page, 2_000);
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Nulle');
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne');
  await expect(page.getByTestId('bilan-fin')).toHaveText(
    'Nulle avec l’option « Armageddon » : les noirs gagnent.',
  );
  await expect(page.locator('body')).not.toContainText(/points?\b|classement/);
  expect(await lignesDuClassement(page)).toEqual(['1Bruno3points', '2Léa0point']);
});

test('retour arrière en plein tour, puis temps tombé page fermée : la défaite au temps est constatée', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, FAMILLE);
  await ouvrirLaPendule(page);
  await reglerLExemple(page, 1);
  await arreterLHorloge(page);
  await lancerLaPartie(page);
  await toucher(page, 'Commencer');
  await toucherLaMoitie(page, 'blancs');
  await avancer(page, 10_000 - UN_RIEN);

  // Le retour arrière du navigateur en plein tour met la partie en pause.
  await page.goBack();
  await avancer(page, UN_RIEN);
  await expect(page.getByRole('heading', { name: 'La pendule d’échecs', level: 1 })).toBeVisible();
  await avancer(page, 30_000);
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await avancer(page, UN_RIEN);
  await expect(temps(page, 'noirs')).toHaveText('0:50');
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible();
  await toucher(page, 'Reprendre');
  await avancer(page, 5_000);

  // La page est fermée pendant le tour de Bruno, et rouverte 2 minutes plus tard : son temps est
  // tombé entre-temps, Léa gagne au temps, une seule fois.
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(maintenant + 120_000);
  await page.reload();
  await avancerJusquA(page, page.getByTestId('titre-fin'));
  await expect(page.getByTestId('titre-fin')).toHaveText('Léa gagne au temps');
  await expect(temps(page, 'noirs')).toHaveCount(0);
  expect(await lignesDuClassement(page)).toEqual(['1Léa3points', '2Bruno0point']);
  await page.reload();
  await avancerJusquA(page, page.getByTestId('titre-fin'));
  expect(await lignesDuClassement(page)).toEqual(['1Léa3points', '2Bruno0point']);
});
