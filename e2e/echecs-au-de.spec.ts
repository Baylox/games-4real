import { expect, test, type Locator, type Page } from '@playwright/test';
import { lignesDuClassement } from './classement';
import { AFFICHAGES, choisirLAffichage } from './confort';
import { clore, parier, sansPari } from './paris';
import { laisserLireLaDeclaration } from './declaration';

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Jean-Baptiste', 'Maximilien'];

const LARGEUR = 360;
const HAUTEUR = 740;

/**
 * « Coup joué » et « Relancer » sont ignorés moins d'une demi-seconde après le lancer, et
 * « Lancer le dé » moins d'une demi-seconde après « Coup joué » : on laisse passer ce délai.
 */
const APRES_LE_LANCER = 600;

const PIECES = ['Pion', 'Cavalier', 'Fou', 'Tour', 'Dame', 'Roi'];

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

async function toucher(page: Page, libelle: string): Promise<void> {
  await page.getByRole('button', { name: libelle, exact: true }).click();
  if (libelle === 'Fin de partie') {
    await laisserLireLaDeclaration(page);
  }
}

/** « Coup joué », puis l'adversaire prend le téléphone : son lancer n'est plus ignoré. */
async function jouerLeCoup(page: Page): Promise<void> {
  await toucher(page, 'Coup joué');
  await page.waitForTimeout(APRES_LE_LANCER);
}

/** Le joueur au trait lance le dé, voit la pièce tirée, puis la joue. */
async function jouerUnTour(page: Page): Promise<void> {
  await toucher(page, 'Lancer le dé');
  await expect(page.getByTestId('nom-piece')).toBeVisible();
  expect(PIECES).toContain((await page.getByTestId('nom-piece').textContent())?.trim());
  await page.waitForTimeout(APRES_LE_LANCER);
  await jouerLeCoup(page);
}

/** Un mot ne passe à la ligne qu'à une espace ou après un trait d'union, et reste à l'écran. */
function defautsDeMiseEnPage(page: Page): Promise<{ motsCoupes: string[]; horsEcran: string[] }> {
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
        if (new Set(rectangles.map((rectangle) => Math.round(rectangle.top))).size > 1) {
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

async function verifier(page: Page, nom: string): Promise<void> {
  expect.soft(await page.evaluate(() => window.scrollY), `haut de page : ${nom}`).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
    nom,
  ).toBeLessThanOrEqual(0);
  expect(await defautsDeMiseEnPage(page), nom).toEqual({ motsCoupes: [], horsEcran: [] });
}

test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

for (const affichage of AFFICHAGES) {
  test(`une partie à 360 × 740 avec de longs prénoms : tours, reprise après rechargement, victoire et points, affichage ${affichage}`, async ({
    page,
  }) => {
    await choisirLAffichage(page, affichage);
    await inscrireLesJoueurs(page, PRENOMS_LONGS);
    await page.getByRole('link', { name: 'Choisir un jeu' }).click();
    await page.getByRole('link', { name: /^Échecs au dé/ }).click();
    await expect(page.getByRole('heading', { name: 'Échecs au dé', level: 1 })).toBeVisible();
    await verifier(page, 'configuration');

    // Les règles sont repliées à l'arrivée ; dépliées, elles racontent l'exemple.
    await expect(page.getByTestId('regle').first()).toBeHidden();
    await page.getByText('Les règles du jeu').click();
    await expect(page.getByTestId('regle')).toHaveCount(6);
    await expect(page.getByTestId('exemple')).toContainText('puis « Bruno » : Bruno gagne.');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    // Tout déplié : les détails et l'exemple compris.
    await page.locator('app-regles details').evaluateAll((volets) => {
      volets.forEach((volet) => ((volet as HTMLDetailsElement).open = true));
    });
    await verifier(page, 'regles');

    await page.getByLabel('Joueur avec les blancs').selectOption('Jean-Baptiste');
    await page.getByLabel('Joueur avec les noirs').selectOption('Marie-Christine');
    await toucher(page, 'Inverser les couleurs');
    await expect(page.getByLabel('Joueur avec les blancs')).toHaveValue('Marie-Christine');
    await toucher(page, 'Commencer');
    await expect(page).toHaveTitle('Partie d’Échecs au dé – La Veillée');
    await parier(page, 'Maximilien', ['Jean-Baptiste', 'Jean-Baptiste (noirs)'], (ecran) =>
      verifier(page, ecran),
    );

    const trait = page.getByTestId('trait');
    await expect(trait).toHaveText('À Marie-Christine de jouer');
    await expect(page.getByTestId('camp-au-trait')).toHaveText('Blancs');
    await verifier(page, 'avant-le-lancer');

    await toucher(page, 'Lancer le dé');
    await expect(page.getByTestId('piece-tiree')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lancer le dé' })).toHaveCount(0);
    await verifier(page, 'piece-tiree');
    await page.waitForTimeout(APRES_LE_LANCER);
    await jouerLeCoup(page);

    await expect(trait).toHaveText('À Jean-Baptiste de jouer');
    await expect(page.getByTestId('camp-au-trait')).toHaveText('Noirs');

    // La pièce tirée ne peut pas bouger : « Relancer » en tire une autre, Jean-Baptiste garde le trait.
    await toucher(page, 'Lancer le dé');
    const premiere = (await page.getByTestId('nom-piece').textContent())?.trim() ?? '';
    await expect(page.getByRole('button', { name: 'Je ne peux pas la jouer' })).toHaveCount(0);
    await page.waitForTimeout(APRES_LE_LANCER);
    await toucher(page, 'Relancer');
    await expect(page.getByTestId('nom-piece')).toBeVisible();
    await expect(page.getByTestId('nom-piece')).not.toHaveText(premiere);
    expect(PIECES).toContain((await page.getByTestId('nom-piece').textContent())?.trim());
    await expect(trait).toHaveText('À Jean-Baptiste de jouer');
    await expect(page.getByTestId('tours-joues')).toHaveText('1\u00a0tour joué');
    await verifier(page, 'piece-relancee');
    await page.waitForTimeout(APRES_LE_LANCER);
    await jouerLeCoup(page);
    await expect(trait).toHaveText('À Marie-Christine de jouer');
    await expect(page.getByTestId('tours-joues')).toHaveText('2\u00a0tours joués');

    // La pièce tirée ne se retire pas en rechargeant la page.
    await toucher(page, 'Lancer le dé');
    const piece = (await page.getByTestId('nom-piece').textContent())?.trim();
    await page.reload();
    await expect(trait).toHaveText('À Marie-Christine de jouer');
    await expect(page.getByTestId('nom-piece')).toHaveText(piece ?? '');
    await expect(page.getByTestId('tours-joues')).toHaveText('2\u00a0tours joués');
    await expect(page.getByRole('button', { name: 'Lancer le dé' })).toHaveCount(0);
    // L'heure du lancer est gardée aussi : rechargée vite, la page ignore encore un double toucher.
    await page.waitForTimeout(APRES_LE_LANCER);

    await jouerLeCoup(page);
    await expect(trait).toHaveText('À Jean-Baptiste de jouer');

    // Jean-Baptiste prend le roi.
    await jouerUnTour(page);
    await toucher(page, 'Fin de partie');
    await verifier(page, 'fin-de-partie');
    await toucher(page, 'Jean-Baptiste');
    await expect(page.getByTestId('titre-fin')).toHaveText('Jean-Baptiste gagne');
    await expect(page.getByTestId('tours-fin')).toHaveText('4\u00a0tours joués');
    await verifier(page, 'fin');
    expect(await lignesDuClassement(page)).toEqual([
      '1Jean-Baptiste3points',
      '2Marie-Christine0point',
    ]);

    // Recharger l'écran de fin ne redonne pas les points.
    await page.reload();
    await expect(page.getByTestId('titre-fin')).toHaveText('Jean-Baptiste gagne');
    expect(await lignesDuClassement(page)).toEqual([
      '1Jean-Baptiste3points',
      '2Marie-Christine0point',
    ]);

    await toucher(page, 'Jean-Baptiste (noirs)');
    await expect(page.getByTestId('meilleur-flair')).toHaveText('Meilleur flair : Maximilien');
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await verifier(page, 'paris-devoiles');

    // La revanche inverse les couleurs.
    await toucher(page, 'Revanche');
    await clore(page);
    await expect(trait).toHaveText('À Jean-Baptiste de jouer');
    await expect(page.getByTestId('camp-au-trait')).toHaveText('Blancs');
  });
}

for (const affichage of AFFICHAGES) {
  test(`cinq pièces écartées : la sixième est imposée, « Relancer » laisse place à la consigne de nulle, affichage ${affichage}`, async ({
    page,
  }) => {
    await choisirLAffichage(page, affichage);
    await inscrireLesJoueurs(page, ['Léa', 'Bruno']);
    await page.getByRole('link', { name: 'Choisir un jeu' }).click();
    await page.getByRole('link', { name: /^Échecs au dé/ }).click();
    await toucher(page, 'Commencer');

    await toucher(page, 'Lancer le dé');
    for (let relance = 0; relance < PIECES.length - 1; relance += 1) {
      await page.waitForTimeout(APRES_LE_LANCER);
      await toucher(page, 'Relancer');
    }
    await expect(page.getByRole('button', { name: 'Relancer' })).toHaveCount(0);
    await expect(page.getByTestId('consigne-sans-relance')).toContainText('la partie est nulle');
    await expect(page.getByRole('button', { name: 'Coup joué' })).toBeFocused();
    await verifier(page, 'sixieme-piece');
  });
}

/** Plus que le délai anti double toucher, sur l'horloge arrêtée de la page. */
const UN_INSTANT = 600;

/** Avec l'horloge de la page arrêtée : le temps ne passe que lorsqu'on le fait avancer. */
async function arreterLHorloge(page: Page): Promise<void> {
  const maintenant = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(maintenant + 1_000);
}

async function avancerJusquA(page: Page, element: Locator): Promise<void> {
  await expect
    .poll(async () => {
      await page.clock.runFor(100);
      return element.count();
    })
    .toBeGreaterThan(0);
}

/** Touche un bouton, puis laisse passer le délai anti double toucher. */
async function puis(page: Page, libelle: string): Promise<void> {
  await toucher(page, libelle);
  await page.clock.runFor(UN_INSTANT);
}

for (const affichage of AFFICHAGES) {
  test(`avec la pendule à 360 × 740 : le temps coule pendant le lancer et la relance, ajout, rechargement en pause, fin au temps, affichage ${affichage}`, async ({
    page,
  }) => {
    await page.clock.install();
    await choisirLAffichage(page, affichage);
    await inscrireLesJoueurs(page, PRENOMS_LONGS);
    await page.getByRole('link', { name: 'Choisir un jeu' }).click();
    await page.getByRole('link', { name: /^Échecs au dé/ }).click();
    await sansPari(page);
    await page.getByLabel('Joueur avec les blancs').selectOption('Marie-Christine');
    await page.getByLabel('Joueur avec les noirs').selectOption('Jean-Baptiste');
    await page.getByRole('radio', { name: 'Avec la pendule' }).check();
    await page.getByLabel('1 minute pour les blancs', { exact: true }).check();
    await page.getByLabel('3 minutes pour les noirs', { exact: true }).check();
    await page.getByRole('radio', { name: /^2\ss$/ }).check();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await verifier(page, 'configuration-pendule');
    await toucher(page, 'Commencer');
    await expect(page).toHaveTitle('Partie d’Échecs au dé – La Veillée');

    // La pendule attend « Commencer » : aucun temps ne coule, pas encore de dé.
    await arreterLHorloge(page);
    await expect(page.getByTestId('temps-blancs')).toHaveText('1:00');
    await expect(page.getByTestId('temps-noirs')).toHaveText('3:00');
    await expect(page.getByRole('button', { name: 'Lancer le dé' })).toHaveCount(0);
    await verifier(page, 'pendule-prete');
    await page.clock.runFor(5_000);
    await expect(page.getByTestId('temps-blancs')).toHaveText('1:00');

    // Le temps de Marie-Christine coule pendant le lancer et la relance.
    await puis(page, 'Commencer');
    await puis(page, 'Lancer le dé');
    const premiere = (await page.getByTestId('nom-piece').textContent())?.trim() ?? '';
    await puis(page, 'Relancer');
    await expect(page.getByTestId('nom-piece')).not.toHaveText(premiere);
    await expect(page.getByTestId('temps-blancs')).toHaveText('0:59');
    await verifier(page, 'pendule-tour');

    // « Coup joué » : 1,8 seconde jouée, 2 secondes ajoutées ; le temps de Jean-Baptiste coule.
    await puis(page, 'Coup joué');
    await expect(page.getByTestId('trait')).toHaveText('À Jean-Baptiste de jouer');
    await expect(page.getByTestId('temps-blancs')).toHaveText('1:01');
    await puis(page, 'Lancer le dé');
    await expect(page.getByTestId('temps-noirs')).toHaveText('2:59');

    // La page est rechargée 20 secondes plus tard à l'heure de l'appareil : décompte, puis pause.
    const piece = (await page.getByTestId('nom-piece').textContent())?.trim() ?? '';
    const maintenant = await page.evaluate(() => Date.now());
    await page.clock.setSystemTime(maintenant + 20_000);
    await page.reload();
    await avancerJusquA(page, page.getByTestId('consigne-pendule'));
    await expect(page.getByTestId('consigne-pendule')).toHaveText(
      'La page a été rechargée : le temps écoulé a été décompté et la partie s’est mise en pause.',
    );
    await expect(page.getByTestId('temps-noirs')).toHaveText('2:39');
    await expect(page.getByTestId('nom-piece')).toHaveText(piece);
    await verifier(page, 'pendule-pause');

    await puis(page, 'Reprendre');
    await puis(page, 'Coup joué');
    await expect(page.getByTestId('trait')).toHaveText('À Marie-Christine de jouer');

    // Marie-Christine laisse tomber son temps : Jean-Baptiste gagne, sans rien à déclarer.
    await page.clock.runFor(62_000);
    await expect(page.getByTestId('titre-fin')).toHaveText('Jean-Baptiste gagne au temps');
    await expect(page.getByTestId('bilan-fin')).toHaveText(
      'Le temps de Marie-Christine est tombé à zéro.',
    );
    await verifier(page, 'fin-au-temps');
    expect(await lignesDuClassement(page)).toEqual([
      '1Jean-Baptiste3points',
      '2Marie-Christine0point',
    ]);

    // Recharger l'écran de fin ne redonne pas les points.
    await page.reload();
    await avancerJusquA(page, page.getByTestId('titre-fin'));
    await expect(page.getByTestId('titre-fin')).toHaveText('Jean-Baptiste gagne au temps');
    expect(await lignesDuClassement(page)).toEqual([
      '1Jean-Baptiste3points',
      '2Marie-Christine0point',
    ]);
  });
}

test('nulle, « Annuler », retour arrière du navigateur et abandon : la partie reprend au même point', async ({
  page,
}) => {
  await inscrireLesJoueurs(page, ['Léa', 'Bruno', 'Tom']);
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Échecs au dé/ }).click();
  await page.getByLabel('Joueur avec les blancs').selectOption('Léa');
  await page.getByLabel('Joueur avec les noirs').selectOption('Bruno');
  await sansPari(page);
  await toucher(page, 'Commencer');

  const trait = page.getByTestId('trait');
  await jouerUnTour(page);
  await toucher(page, 'Lancer le dé');
  const piece = (await page.getByTestId('nom-piece').textContent())?.trim() ?? '';

  // « Fin de partie », puis « Annuler » : on retrouve le dé tel quel, pièce tirée comprise.
  await toucher(page, 'Fin de partie');
  await expect(page.getByRole('heading', { name: 'Fin de partie', level: 1 })).toBeVisible();
  // Pas de mat à Échecs au dé : on gagne en prenant le roi, comme le disent les règles.
  await expect(page.getByTestId('question-vainqueur')).toHaveText(
    'Roi pris ou abandon : qui gagne ?',
  );
  await toucher(page, 'Annuler');
  await expect(trait).toHaveText('À Bruno de jouer');
  await expect(page.getByTestId('nom-piece')).toHaveText(piece);
  await expect(page.getByRole('button', { name: 'Fin de partie' })).toBeFocused();

  // Le retour arrière du navigateur ramène à la configuration, qui propose de reprendre.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Échecs au dé', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(trait).toHaveText('À Bruno de jouer');
  await expect(page.getByTestId('nom-piece')).toHaveText(piece);
  await expect(page.getByTestId('tours-joues')).toHaveText('1\u00a0tour joué');

  // Une nulle d'un commun accord : personne ne marque.
  await page.waitForTimeout(APRES_LE_LANCER);
  await jouerLeCoup(page);
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Nulle');
  await expect(page.getByTestId('titre-fin')).toHaveText('Nulle');
  await expect(page.getByTestId('bilan-fin')).toHaveText('Personne ne gagne.');
  await expect(page.getByTestId('tours-fin')).toHaveText('2\u00a0tours joués');
  // Les deux joueurs entrent au classement, sans point.
  expect(await lignesDuClassement(page)).toEqual(['1Bruno0point', '1Léa0point']);

  // Une partie finie ne se reprend pas depuis l'accueil.
  await toucher(page, 'Retour à l’accueil');
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await expect(page.getByText(/est en cours/)).toHaveCount(0);

  // « Rejouer » relance Léa contre Bruno ; Léa abandonne avant d'avoir lancé le dé.
  await page.getByRole('link', { name: 'Rejouer à Échecs au dé' }).click();
  await expect(trait).toHaveText('À Léa de jouer');
  await expect(page.getByTestId('tours-joues')).toHaveText('0\u00a0tour joué');
  await toucher(page, 'Fin de partie');
  await toucher(page, 'Bruno');
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne');
  await expect(page.getByTestId('tours-fin')).toHaveText('0\u00a0tour joué');
  expect(await lignesDuClassement(page)).toEqual(['1Bruno3points', '2Léa0point']);

  // Retour arrière puis avant depuis l'écran de fin : ni nouvelle partie, ni points redonnés.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne');
  expect(await lignesDuClassement(page)).toEqual(['1Bruno3points', '2Léa0point']);
});

test('le dé roule et fait vibrer le téléphone au lancer ; sans animation pour qui en demande moins', async ({
  page,
}) => {
  // Les vibrations demandées au téléphone sont notées au lieu d'être jouées.
  await page.addInitScript(() => {
    const notees: unknown[] = [];
    Object.defineProperty(window, 'vibrationsNotees', { value: notees });
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: (motif: unknown) => notees.push(motif) > 0,
    });
  });
  const vibrations = (): Promise<number> =>
    page.evaluate(
      () => (window as unknown as { vibrationsNotees: unknown[] }).vibrationsNotees.length,
    );

  await inscrireLesJoueurs(page, ['Léa', 'Bruno']);
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^Échecs au dé/ }).click();
  await expect(page.getByTestId('reglage-sons')).toContainText('Le bruit du dé qui roule');
  await expect(page.getByTestId('reglage-vibrations')).toContainText('vibre à chaque lancer');
  await toucher(page, 'Commencer');

  // Le dé roule un instant, puis la pièce apparaît.
  await toucher(page, 'Lancer le dé');
  await expect(page.getByTestId('de-qui-roule')).toBeVisible();
  await expect(page.getByTestId('piece-tiree')).toBeVisible();
  await expect(page.getByTestId('de-qui-roule')).toHaveCount(0);
  expect(await vibrations()).toBe(1);
  await page.waitForTimeout(APRES_LE_LANCER);
  await toucher(page, 'Relancer');
  await expect(page.getByTestId('de-qui-roule')).toBeVisible();
  await expect(page.getByTestId('piece-tiree')).toBeVisible();
  expect(await vibrations()).toBe(2);
  await page.waitForTimeout(APRES_LE_LANCER);
  await jouerLeCoup(page);

  // Moins d'animations : la pièce s'affiche aussitôt, le téléphone vibre quand même.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.getByTestId('trait')).toHaveText('À Bruno de jouer');
  await toucher(page, 'Lancer le dé');
  await expect(page.getByTestId('piece-tiree')).toBeVisible({ timeout: 200 });
  await expect(page.getByTestId('de-qui-roule')).toHaveCount(0);
  expect(await vibrations()).toBe(1);
});
