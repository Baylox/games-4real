import { expect, test, type Page } from '@playwright/test';

const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Les plus longs prénoms d'une tablée, pour éprouver un téléphone étroit. */
const PRENOMS_LONGS = ['Marie-Christine', 'Maximilien', 'Jean-Baptiste'];

/** Plus que le délai anti double toucher : le toucher suivant est pris en compte. */
const UN_INSTANT = 600;

/** Plus que le temps pendant lequel la papillote accrochée reste allumée. */
const APRES_ACCROCHAGE = 1_500;

type Couleur = 'rouge' | 'vert' | 'or' | 'bleu' | 'violet' | 'orange';

const NOMS: Readonly<Record<Couleur, string>> = {
  rouge: 'Papillote rouge',
  vert: 'Papillote verte',
  or: 'Papillote or',
  bleu: 'Papillote bleue',
  violet: 'Papillote violette',
  orange: 'Papillote orange',
};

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

async function ouvrirLaGuirlande(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^La guirlande/ }).click();
  await expect(page.getByRole('heading', { name: 'La guirlande', level: 1 })).toBeVisible();
}

/** Libellé complet du choix : « 1 tour de table », « 2 tours de table ». */
const tours = (nombre: 1 | 2): string => (nombre === 1 ? '1 tour de table' : '2 tours de table');

async function lancerUnePartie(page: Page, nombreDeTours: 1 | 2): Promise<void> {
  await page.getByLabel(tours(nombreDeTours), { exact: true }).check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de La guirlande – La Veillée');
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
 * Le tour d'un joueur : on lui passe le téléphone, il touche « C’est moi », puis chaque papillote.
 * Chacune s'illumine en grand. La dernière est accrochée au bout de la guirlande, sauf si
 * `seTrompe` : elle est alors fausse.
 */
async function jouerUnTour(
  page: Page,
  prenom: string,
  couleurs: readonly Couleur[],
  verifier: Verification = rienAVerifier,
  seTrompe = false,
): Promise<void> {
  await expect(titre(page)).toHaveText(`Passe le téléphone à ${prenom}`);
  await expect(page.getByTestId('papillote-a-toucher')).toHaveCount(0);
  await verifier(`passage-${prenom}`);
  await toucher(page, 'C’est moi');
  await expect(titre(page)).toHaveText(`À toi, ${prenom} !`);
  await expect(page.getByTestId('eclat')).toHaveCount(0);
  await verifier(`jeu-${prenom}`);
  await page.clock.fastForward(UN_INSTANT);
  for (const [rang, couleur] of couleurs.entries()) {
    await page.getByRole('button', { name: NOMS[couleur], exact: true }).click();
    if (seTrompe && rang === couleurs.length - 1) {
      return;
    }
    await expect(page.getByTestId('eclat')).toHaveAttribute('data-couleur', couleur);
    if (rang === 0) {
      await verifier(`eclat-${prenom}`);
    }
  }
  // La papillote accrochée reste allumée un instant, puis le téléphone passe.
  await page.clock.fastForward(APRES_ACCROCHAGE);
}

/** Le joueur rejoue les premières papillotes, puis touche la dernière, fausse. */
async function seTromper(page: Page, prenom: string, couleurs: readonly Couleur[]): Promise<void> {
  await jouerUnTour(page, prenom, couleurs, rienAVerifier, true);
}

/**
 * Le joueur se trompe : il quitte la manche. Le téléphone ne montre que la papillote qu'il
 * fallait toucher et celle qui a été touchée, jamais toute la guirlande : le joueur suivant
 * n'a pas d'antisèche.
 */
async function constaterLErreur(
  page: Page,
  prenom: string,
  [attendue, touchee]: readonly [Couleur, Couleur],
  texte: string,
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await expect(titre(page)).toHaveText(`Raté, ${prenom} !`);
  await expect(page.getByTestId('texte-erreur')).toHaveText(texte);
  await expect(page.getByTestId('papillote-attendue')).toHaveAttribute('data-couleur', attendue);
  await expect(page.getByTestId('papillote-touchee')).toHaveAttribute('data-couleur', touchee);
  await expect(page.getByTestId('papillote-guirlande')).toHaveCount(0);
  await verifier(`erreur-${prenom}`);
}

async function lignesDuClassement(page: Page): Promise<string[]> {
  return page
    .getByTestId('ligne-classement')
    .evaluateAll((lignes) => lignes.map((ligne) => (ligne.textContent ?? '').replace(/\s+/g, '')));
}

/** La manche de l'exemple des règles, jusqu'au bilan : Bruno reste le dernier en lice. */
async function jouerLaMancheDeLExemple(
  page: Page,
  [alice, bruno, chloe]: readonly string[],
  verifier: Verification = rienAVerifier,
): Promise<void> {
  await jouerUnTour(page, alice, ['rouge'], verifier);
  await jouerUnTour(page, bruno, ['rouge', 'vert'], verifier);
  await jouerUnTour(page, chloe, ['rouge', 'vert', 'or'], verifier);
  await seTromper(page, alice, ['rouge', 'or']);
  await constaterLErreur(
    page,
    alice,
    ['vert', 'or'],
    `La 2e papillote était verte, pas or. ${alice} quitte la manche.`,
    verifier,
  );
  await expect(page.getByTestId('suite-erreur')).toHaveText(`${bruno} reprend la même guirlande.`);
  await toucher(page, 'Joueur suivant');
  await jouerUnTour(page, bruno, ['rouge', 'vert', 'or', 'bleu']);
  await seTromper(page, chloe, ['rouge', 'vert', 'bleu']);
  await constaterLErreur(
    page,
    chloe,
    ['or', 'bleu'],
    `La 3e papillote était or, pas bleue. ${chloe} quitte la manche.`,
  );
  await toucher(page, 'Fin de la manche');
  await expect(titre(page)).toHaveText(`${bruno} remporte la manche`);
  await verifier('bilan');
}

test('partie complète de 3 manches à 3 joueurs : éliminations, dernier en lice, fin', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await expect(page.getByTestId('regles')).toContainText(
    'Chacun rejoue de mémoire la guirlande de papillotes, puis en ajoute une',
  );
  await expect(page.getByTestId('exemple')).toContainText('Alice est éliminée de la manche.');
  await expect(page.getByLabel(tours(1), { exact: true })).toBeChecked();
  await expect(page.getByTestId('description-tours')).toHaveText(
    '3 manches : chacun ouvre une manche.',
  );
  await lancerUnePartie(page, 1);

  // Manche 1, ouverte par Alice : l'exemple des règles.
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  await jouerLaMancheDeLExemple(page, PRENOMS);
  const lignes = page.getByTestId('points-joueur');
  await expect(lignes.nth(0)).toContainText('+1 point');
  await expect(lignes.nth(1)).toContainText('+7 points');
  await expect(lignes.nth(2)).toContainText('+4 points');
  await expect(page.getByTestId('suite-bilan')).toHaveText('Bruno ouvre la manche suivante.');
  await toucher(page, 'Manche suivante');

  // Manche 2, ouverte par Bruno : Alice puis Chloé se trompent.
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  await jouerUnTour(page, 'Bruno', ['violet']);
  await jouerUnTour(page, 'Chloé', ['violet', 'orange']);
  await seTromper(page, 'Alice', ['rouge']);
  await constaterLErreur(
    page,
    'Alice',
    ['violet', 'rouge'],
    'La 1re papillote était violette, pas rouge. Alice quitte la manche.',
  );
  await toucher(page, 'Joueur suivant');
  await jouerUnTour(page, 'Bruno', ['violet', 'orange', 'or']);
  await seTromper(page, 'Chloé', ['orange']);
  await constaterLErreur(
    page,
    'Chloé',
    ['violet', 'orange'],
    'La 1re papillote était violette, pas orange. Chloé quitte la manche.',
  );
  await toucher(page, 'Fin de la manche');
  await expect(titre(page)).toHaveText('Bruno remporte la manche');
  await toucher(page, 'Manche suivante');

  // Manche 3, ouverte par Chloé : les deux autres se trompent d'emblée.
  await expect(page.getByTestId('manche')).toHaveText('Manche 3 sur 3');
  await jouerUnTour(page, 'Chloé', ['vert']);
  await seTromper(page, 'Alice', ['bleu']);
  await toucher(page, 'Joueur suivant');
  await seTromper(page, 'Bruno', ['or']);
  await toucher(page, 'Fin de la manche');
  await expect(titre(page)).toHaveText('Chloé remporte la manche');
  await expect(page.getByTestId('suite-bilan')).toHaveText('C’était la dernière manche.');
  await toucher(page, 'Voir les résultats');

  // Alice 1, Bruno 7 + 5, Chloé 4 + 1 + 3.
  await expect(page.getByTestId('titre-fin')).toHaveText('Bruno gagne la partie');
  const resultats = page.getByTestId('resultat-joueur');
  await expect(resultats.nth(0)).toContainText('Bruno');
  await expect(resultats.nth(0)).toContainText('+12 points');
  await expect(resultats.nth(1)).toContainText('Chloé');
  await expect(resultats.nth(1)).toContainText('+8 points');
  await expect(resultats.nth(2)).toContainText('Alice');
  await expect(resultats.nth(2)).toContainText('+1 point');
  const classement = await lignesDuClassement(page);
  expect(classement).toHaveLength(3);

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
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  expect(await lignesDuClassement(page)).toEqual(classement);
});

test('la partie reprend à la même papillote après un rechargement, et depuis l’accueil', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await lancerUnePartie(page, 1);
  await jouerUnTour(page, 'Alice', ['rouge']);
  await jouerUnTour(page, 'Bruno', ['rouge', 'vert']);
  await expect(titre(page)).toHaveText('Passe le téléphone à Chloé');
  await toucher(page, 'C’est moi');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Papillote rouge', exact: true }).click();
  await expect(page.getByTestId('consigne-jeu')).toHaveText(
    'Rejoue la guirlande de mémoire, papillote 2 sur 2.',
  );

  await page.reload();
  await expect(titre(page)).toHaveText('À toi, Chloé !');
  await expect(page.getByTestId('consigne-jeu')).toHaveText(
    'Rejoue la guirlande de mémoire, papillote 2 sur 2.',
  );

  await page.goto('./');
  await expect(page.getByText('Une partie de La guirlande est en cours.')).toBeVisible();
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText('À toi, Chloé !');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Papillote verte', exact: true }).click();
  await page.getByRole('button', { name: 'Papillote bleue', exact: true }).click();
  await page.clock.fastForward(APRES_ACCROCHAGE);
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await jouerUnTour(page, 'Alice', ['rouge', 'vert', 'bleu', 'or']);
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
});

/**
 * Une manche éclair : celui qui ouvre accroche une papillote, puis chacun des autres, dans l'ordre
 * de la tablée, se trompe dès la première. L'ouvreur reste seul en lice et marque 3 points.
 */
async function jouerUneMancheEclair(page: Page, tablee: readonly string[]): Promise<void> {
  const [ouvreur, ...autres] = tablee;
  await jouerUnTour(page, ouvreur, ['rouge']);
  for (const [rang, prenom] of autres.entries()) {
    await seTromper(page, prenom, ['vert']);
    await toucher(page, rang === autres.length - 1 ? 'Fin de la manche' : 'Joueur suivant');
  }
  await expect(titre(page)).toHaveText(`${ouvreur} remporte la manche`);
}

/** La tablée vue depuis le joueur qui ouvre la manche `manche`. */
function tableeDeLaManche(manche: number): string[] {
  const ouvreur = (manche - 1) % PRENOMS.length;
  return [...PRENOMS.slice(ouvreur), ...PRENOMS.slice(0, ouvreur)];
}

async function abandonnerLaPartie(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
}

test('égalité parfaite : chacun remporte sa manche, puis revanche et podium partagé', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await lancerUnePartie(page, 1);

  for (const manche of [1, 2, 3]) {
    await expect(page.getByTestId('manche')).toHaveText(`Manche ${manche} sur 3`);
    await jouerUneMancheEclair(page, tableeDeLaManche(manche));
    const lignes = page.getByTestId('points-joueur');
    await expect(lignes).toHaveCount(3);
    for (const [id, prenom] of PRENOMS.entries()) {
      const ouvreur = tableeDeLaManche(manche)[0] === prenom;
      await expect(lignes.nth(id)).toContainText(ouvreur ? '+3 points' : '0 point');
    }
    await toucher(page, manche === 3 ? 'Voir les résultats' : 'Manche suivante');
  }

  // Chacun a remporté une manche sans rejouer une seule papillote : 3 points partout.
  await expect(page.getByTestId('titre-fin')).toHaveText('Égalité parfaite');
  await expect(page.getByTestId('resultat-prenom')).toHaveText(PRENOMS);
  await expect(page.getByTestId('resultat-points')).toHaveText([
    '+3 points',
    '+3 points',
    '+3 points',
  ]);
  await expect(page.getByTestId('resultat-joueur').first()).toContainText('1 manche remportée');
  expect(await lignesDuClassement(page)).toHaveLength(3);

  // La revanche repart avec les mêmes joueurs, Alice ouvre de nouveau. Alice remporte tout.
  await toucher(page, 'Rejouer');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
  await jouerUneMancheEclair(page, PRENOMS);
  await toucher(page, 'Manche suivante');
  // Manche 2 : Bruno ouvre, mais se fait éliminer par Alice qui rejoue juste et reste seule.
  await jouerUnTour(page, 'Bruno', ['or']);
  await seTromper(page, 'Chloé', ['bleu']);
  await toucher(page, 'Joueur suivant');
  await jouerUnTour(page, 'Alice', ['or', 'bleu']);
  await seTromper(page, 'Bruno', ['rouge']);
  await toucher(page, 'Fin de la manche');
  await expect(titre(page)).toHaveText('Alice remporte la manche');
  await toucher(page, 'Manche suivante');
  await jouerUneMancheEclair(page, tableeDeLaManche(3));
  await toucher(page, 'Voir les résultats');

  // Alice 3 + (1 + 3), Chloé 3, Bruno 0 : Alice gagne la revanche.
  await expect(page.getByTestId('titre-fin')).toHaveText('Alice gagne la partie');
  await expect(page.getByTestId('resultat-prenom')).toHaveText(['Alice', 'Chloé', 'Bruno']);
  await expect(page.getByTestId('resultat-points')).toHaveText([
    '+7 points',
    '+3 points',
    '0 point',
  ]);

  // Au classement de la soirée, les deux parties s'additionnent : 10, 6 et 3.
  await toucher(page, 'Retour à l’accueil');
  await page.getByRole('link', { name: 'Terminer la soirée' }).click();
  await expect(page.getByRole('heading', { name: 'Le podium', level: 1 })).toBeVisible();
  await expect(page.getByTestId('prenom-podium')).toHaveText(['Alice', 'Chloé', 'Bruno']);
});

test('abandon en pleine manche : « Continuer » ne change rien, « Abandonner » ne compte aucun point', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await lancerUnePartie(page, 1);
  await jouerUneMancheEclair(page, PRENOMS);
  await toucher(page, 'Manche suivante');
  await jouerUnTour(page, 'Bruno', ['bleu']);
  await toucher(page, 'C’est moi');

  await page.getByRole('button', { name: 'Abandonner la partie' }).click();
  await expect(page.getByRole('dialog')).toContainText('personne ne marque de points');
  await page.getByRole('dialog').getByRole('button', { name: 'Continuer la partie' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(titre(page)).toHaveText('À toi, Chloé !');
  await expect(page.getByTestId('consigne-jeu')).toHaveText(
    'Rejoue la guirlande de mémoire, papillote 1 sur 1.',
  );

  // La manche remportée par Alice n'est pas comptée : la partie n'est pas allée au bout.
  await abandonnerLaPartie(page);
  await expect(page.getByText('Une partie de La guirlande est en cours.')).toHaveCount(0);
  expect(await lignesDuClassement(page)).toEqual([]);
  await page.goto('./#/la-guirlande/partie');
  await expect(page.getByRole('heading', { name: 'La guirlande', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);
});

test('retour arrière du navigateur en plein tour, puis pendant l’accrochage : la partie reprend au même point', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await lancerUnePartie(page, 1);
  await jouerUnTour(page, 'Alice', ['rouge']);
  await jouerUnTour(page, 'Bruno', ['rouge', 'vert']);
  await toucher(page, 'C’est moi');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Papillote rouge', exact: true }).click();

  await page.goBack();
  await expect(page.getByRole('heading', { name: 'La guirlande', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toContainText('Une partie est déjà en cours.');
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(titre(page)).toHaveText('À toi, Chloé !');
  await expect(page.getByTestId('consigne-jeu')).toHaveText(
    'Rejoue la guirlande de mémoire, papillote 2 sur 2.',
  );

  // Chloé accroche sa papillote et quitte l'écran pendant qu'elle reste allumée.
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Papillote verte', exact: true }).click();
  await page.getByRole('button', { name: 'Papillote or', exact: true }).click();
  await page.goBack();
  await expect(page.getByTestId('partie-en-cours')).toBeVisible();
  await page.goForward();
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await jouerUnTour(page, 'Alice', ['rouge', 'vert', 'or', 'bleu']);
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
});

test('rechargements pendant l’accrochage, sur l’erreur et sur le bilan : rien ne change, les points comptent une fois', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await lancerUnePartie(page, 1);

  // Rechargé pendant que la papillote accrochée reste allumée : le téléphone passe à Bruno.
  await expect(titre(page)).toHaveText('Passe le téléphone à Alice');
  await toucher(page, 'C’est moi');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: 'Papillote rouge', exact: true }).click();
  await expect(page.getByTestId('eclat')).toHaveAttribute('data-couleur', 'rouge');
  await page.reload();
  await expect(titre(page)).toHaveText('Passe le téléphone à Bruno');
  await expect(
    page.getByText('Bruno, touche « C’est moi » quand tu tiens le téléphone'),
  ).toContainText('rejoue la papillote de la guirlande');

  // Rechargé sur l'erreur : même écran, Bruno reste éliminé, Chloé reprend.
  await seTromper(page, 'Bruno', ['vert']);
  await constaterLErreur(
    page,
    'Bruno',
    ['rouge', 'vert'],
    'La 1re papillote était rouge, pas verte. Bruno quitte la manche.',
  );
  await page.reload();
  await constaterLErreur(
    page,
    'Bruno',
    ['rouge', 'vert'],
    'La 1re papillote était rouge, pas verte. Bruno quitte la manche.',
  );
  await toucher(page, 'Joueur suivant');
  await jouerUnTour(page, 'Chloé', ['rouge', 'bleu']);
  await seTromper(page, 'Alice', ['bleu']);
  await toucher(page, 'Fin de la manche');

  // Rechargé sur le bilan : la manche n'est pas comptée deux fois.
  await expect(titre(page)).toHaveText('Chloé remporte la manche');
  await page.reload();
  await expect(titre(page)).toHaveText('Chloé remporte la manche');
  await expect(page.getByTestId('points-joueur')).toHaveText([
    /aucune papillote juste\s*0 point/,
    /aucune papillote juste\s*0 point/,
    /1 papillote juste, \+3 pour la manche remportée\s*\+4 points/,
  ]);
  await toucher(page, 'Manche suivante');
  await expect(page.getByTestId('manche')).toHaveText('Manche 2 sur 3');
  await jouerUneMancheEclair(page, tableeDeLaManche(2));
  await toucher(page, 'Manche suivante');
  await jouerUneMancheEclair(page, tableeDeLaManche(3));
  await page.reload();
  // Attendre l'écran rechargé : un toucher trop tôt après son arrivée serait ignoré.
  await expect(titre(page)).toHaveText('Chloé remporte la manche');
  await toucher(page, 'Voir les résultats');

  // Chloé 4 + 3, Bruno 3, Alice 0.
  await expect(page.getByTestId('resultat-points')).toHaveText([
    '+7 points',
    '+3 points',
    '0 point',
  ]);
  const classement = await lignesDuClassement(page);
  expect(classement).toEqual(['1Chloé7points', '2Bruno3points', '3Alice0point']);

  // Retour arrière depuis l'écran de fin, puis en avant : ni nouvelle partie, ni points redonnés.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'La guirlande', level: 1 })).toBeVisible();
  await expect(page.getByTestId('partie-en-cours')).toHaveCount(0);
  await page.goForward();
  await expect(page.getByTestId('titre-fin')).toHaveText('Chloé gagne la partie');
  expect(await lignesDuClassement(page)).toEqual(classement);
  await page.goto('./');
  await expect(page.getByText('Une partie de La guirlande est en cours.')).toHaveCount(0);
});

test('« Deux papillotes à la fois » et « À rebours » : rechargé entre les deux papillotes, erreur comptée à rebours', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  await ouvrirLaGuirlande(page);
  await page.getByRole('switch', { name: /^Deux papillotes à la fois/ }).check();
  await page.getByRole('switch', { name: /^À rebours/ }).check();
  await lancerUnePartie(page, 1);

  // Alice ouvre et accroche deux papillotes ; on recharge entre les deux.
  await expect(
    page.getByText(
      'Alice, tu ouvres la manche : touche « C’est moi », puis accroche les deux premières papillotes.',
    ),
  ).toBeVisible();
  await toucher(page, 'C’est moi');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: NOMS.rouge, exact: true }).click();
  await expect(page.getByTestId('consigne-jeu')).toHaveText('Ajoute encore une papillote.');
  await page.reload();
  await expect(titre(page)).toHaveText('À toi, Alice !');
  await expect(page.getByTestId('consigne-jeu')).toHaveText('Ajoute encore une papillote.');
  await page.clock.fastForward(UN_INSTANT);
  await page.getByRole('button', { name: NOMS.vert, exact: true }).click();
  await page.clock.fastForward(APRES_ACCROCHAGE);

  // Bruno rejoue « rouge, vert » à rebours, puis en accroche deux.
  await expect(
    page.getByText(
      'Bruno, touche « C’est moi » quand tu tiens le téléphone : rejoue les 2 papillotes de la guirlande à rebours, de la dernière à la première, puis ajoutes-en deux.',
    ),
  ).toBeVisible();
  await jouerUnTour(page, 'Bruno', ['vert', 'rouge', 'or', 'bleu']);

  // Chloé doit toucher « bleu, or, vert, rouge » et se trompe à la troisième.
  await seTromper(page, 'Chloé', ['bleu', 'or', 'rouge']);
  await constaterLErreur(
    page,
    'Chloé',
    ['vert', 'rouge'],
    'En partant de la fin, la 3e papillote était verte, pas rouge. Chloé quitte la manche.',
  );
  await expect(page.getByRole('heading', { name: /La bonne guirlande/ })).toHaveCount(0);
  await toucher(page, 'Joueur suivant');
  await seTromper(page, 'Alice', ['rouge']);
  await toucher(page, 'Fin de la manche');

  // Les points ne changent pas : Bruno 2 justes + 3, Chloé 2 justes, Alice rien.
  await expect(titre(page)).toHaveText('Bruno remporte la manche');
  await expect(page.getByTestId('texte-bilan')).toHaveText('La guirlande comptait 4 papillotes.');
  await expect(page.getByTestId('points-joueur')).toHaveText([
    /aucune papillote juste\s*0 point/,
    /2 papillotes justes, \+3 pour la manche remportée\s*\+5 points/,
    /2 papillotes justes\s*\+2 points/,
  ]);
});

test('2 tours de table à 2 joueurs : 4 manches, chacun en ouvre deux, à tour de rôle', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, ['Alice', 'Bruno']);
  await ouvrirLaGuirlande(page);
  await expect(page.getByTestId('regles')).toContainText(
    '1 ou 2 tours de table (1 par défaut) : autant de manches que de joueurs, ou deux fois plus.',
  );
  await expect(page.getByTestId('description-tours')).toHaveText(
    '2 manches : chacun ouvre une manche.',
  );
  await page.getByLabel(tours(2), { exact: true }).check();
  await expect(page.getByTestId('description-tours')).toHaveText(
    '4 manches : chacun ouvre deux manches.',
  );
  await lancerUnePartie(page, 2);

  const ouvreurs = ['Alice', 'Bruno', 'Alice', 'Bruno'];
  for (const [rang, ouvreur] of ouvreurs.entries()) {
    await expect(page.getByTestId('manche')).toHaveText(`Manche ${rang + 1} sur 4`);
    await jouerUneMancheEclair(page, ouvreur === 'Alice' ? ['Alice', 'Bruno'] : ['Bruno', 'Alice']);
    await toucher(page, rang === 3 ? 'Voir les résultats' : 'Manche suivante');
  }
  await expect(page.getByText('4 manches jouées.')).toBeVisible();
  await expect(page.getByTestId('titre-fin')).toHaveText('Égalité parfaite');

  // Les tours sont retenus pour la partie suivante.
  await toucher(page, 'Retour à l’accueil');
  await page.getByRole('link', { name: /^La guirlande/ }).click();
  await expect(page.getByLabel(tours(2), { exact: true })).toBeChecked();
});

test('une partie enregistrée avant les tours de table, en 5 manches, reprend et se termine', async ({
  page,
}) => {
  await page.clock.install();
  await inscrireLesJoueurs(page, PRENOMS);
  // Telle qu'enregistrée avant les tours de table : manche 4 sur 5, Alice ouvre.
  await page.evaluate((prenoms) => {
    const bilan = (dernier: number) => ({ justes: [0, 0, 0], dernier });
    localStorage.setItem(
      'games-4real:v1:la-guirlande:session',
      JSON.stringify({
        version: 1,
        configuration: { prenoms, manches: 5 },
        manche: 4,
        guirlande: [],
        enLice: [true, true, true],
        joueur: 0,
        rejouees: 0,
        justes: [0, 0, 0],
        manchesJouees: [bilan(0), bilan(1), bilan(2)],
        etape: { phase: 'passage' },
      }),
    );
  }, PRENOMS);
  await page.goto('./');
  await page.getByRole('link', { name: 'Reprendre la partie' }).click();
  await expect(page.getByTestId('manche')).toHaveText('Manche 4 sur 5');
  await jouerUneMancheEclair(page, tableeDeLaManche(4));
  await toucher(page, 'Manche suivante');
  await expect(page.getByTestId('manche')).toHaveText('Manche 5 sur 5');
  await jouerUneMancheEclair(page, tableeDeLaManche(5));
  await toucher(page, 'Voir les résultats');
  await expect(page.getByText('5 manches jouées.')).toBeVisible();

  // La revanche se joue en tours de table : 3 joueurs, 3 manches.
  await toucher(page, 'Rejouer');
  await expect(page.getByTestId('manche')).toHaveText('Manche 1 sur 3');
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
    await expect(page.locator('html')).toHaveAttribute(
      mode === 'grand-texte' ? 'data-grand-texte' : 'data-contraste',
      mode === 'grand-texte' ? 'oui' : 'fort',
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

  interface Papillote {
    readonly haut: number;
    readonly bas: number;
    readonly gauche: number;
    readonly droite: number;
    readonly symbole: string;
    readonly nom: string;
    readonly contraste: number;
  }

  /** Les six papillotes à toucher : place, symbole, nom écrit, et contraste du nom sur son fond. */
  function papillotesATouchers(page: Page): Promise<Papillote[]> {
    return page.getByTestId('papillote-a-toucher').evaluateAll((boutons) => {
      const canaux = (couleur: string): number[] =>
        (couleur.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const luminance = (couleur: string): number => {
        const [r, v, b] = canaux(couleur).map((canal) => {
          const c = canal / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * v + 0.0722 * b;
      };
      return boutons.map((bouton) => {
        const cadre = bouton.getBoundingClientRect();
        const nom = bouton.querySelector('.jeu__nom') ?? bouton;
        const texte = luminance(getComputedStyle(nom).color);
        const fond = luminance(getComputedStyle(bouton).backgroundColor);
        return {
          haut: cadre.top,
          bas: cadre.bottom,
          gauche: cadre.left,
          droite: cadre.right,
          symbole: bouton.querySelector('svg')?.getAttribute('data-symbole') ?? '',
          nom: (nom.textContent ?? '').trim(),
          contraste: (Math.max(texte, fond) + 0.05) / (Math.min(texte, fond) + 0.05),
        };
      });
    });
  }

  for (const mode of ['habituel', 'grand-texte', 'fort-contraste'] as const) {
    test(`affichage ${mode} : la grille des papillotes tient à l’écran, rien ne dépasse`, async ({
      page,
    }, info) => {
      await page.clock.install();
      await inscrireLesJoueurs(page, PRENOMS_LONGS);
      await choisirLeMode(page, mode);
      await page.goto('./#/la-guirlande');
      await expect(page.getByRole('heading', { name: 'La guirlande', level: 1 })).toBeVisible();

      let hautsDeLaGrille: number[] = [];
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
        if (nom.startsWith('jeu-') || nom.startsWith('eclat-')) {
          const papillotes = await papillotesATouchers(page);
          expect(papillotes).toHaveLength(6);
          // L'éclat de la papillote touchée ne fait pas bouger la grille sous le doigt.
          const hauts = papillotes.map((papillote) => papillote.haut);
          if (nom.startsWith('eclat-')) {
            expect(hauts, nom).toEqual(hautsDeLaGrille);
          }
          hautsDeLaGrille = hauts;
          // Toute la grille est à l'écran sans défilement : en haut de page, rien ne sort.
          for (const papillote of papillotes) {
            expect(papillote.haut, `${nom} ${papillote.nom}`).toBeGreaterThanOrEqual(0);
            expect(papillote.bas, `${nom} ${papillote.nom}`).toBeLessThanOrEqual(HAUTEUR);
            expect(papillote.gauche).toBeGreaterThanOrEqual(0);
            expect(papillote.droite).toBeLessThanOrEqual(LARGEUR);
            // De grandes cibles pour le doigt.
            expect(papillote.bas - papillote.haut).toBeGreaterThanOrEqual(64);
            expect(papillote.droite - papillote.gauche).toBeGreaterThanOrEqual(80);
          }
          // Bien espacées : aucune ne touche sa voisine.
          for (const [rang, papillote] of papillotes.entries()) {
            for (const autre of papillotes.slice(rang + 1)) {
              const ecartX = Math.max(
                autre.gauche - papillote.droite,
                papillote.gauche - autre.droite,
              );
              const ecartY = Math.max(autre.haut - papillote.bas, papillote.haut - autre.bas);
              expect(Math.max(ecartX, ecartY)).toBeGreaterThanOrEqual(8);
            }
          }
          // Reconnaissables sans la couleur : six symboles et six noms différents.
          expect(new Set(papillotes.map((p) => p.symbole)).size).toBe(6);
          expect(new Set(papillotes.map((p) => p.nom)).size).toBe(6);
          for (const papillote of papillotes) {
            expect(papillote.contraste, papillote.nom).toBeGreaterThanOrEqual(
              mode === 'fort-contraste' ? 7 : 4.5,
            );
          }
        }
        await page.screenshot({ path: info.outputPath(`${mode}-${nom}.png`) });
        // Puis on quitte l'écran depuis tout en bas : le suivant doit repartir du haut. Le tour
        // d'un joueur reste en haut : on y touche encore des papillotes.
        if (!nom.startsWith('jeu-')) {
          await page.evaluate(() =>
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
          );
        }
      };

      await verifier('configuration');
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await lancerUnePartie(page, 1);
      await jouerLaMancheDeLExemple(page, PRENOMS_LONGS, verifier);
      await toucher(page, 'Manche suivante');
      for (const [rang, manche] of [2, 3].entries()) {
        await jouerUnTour(page, PRENOMS_LONGS[rang + 1], ['rouge']);
        await seTromper(page, PRENOMS_LONGS[(rang + 2) % 3], ['vert']);
        await toucher(page, 'Joueur suivant');
        await seTromper(page, PRENOMS_LONGS[(rang + 3) % 3], ['vert']);
        await toucher(page, 'Fin de la manche');
        await toucher(page, manche === 3 ? 'Voir les résultats' : 'Manche suivante');
      }
      await expect(page.getByTestId('titre-fin')).toBeVisible();
      await verifier('fin');
    });
  }
});
