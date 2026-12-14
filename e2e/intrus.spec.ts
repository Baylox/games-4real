import { expect, test, type Page } from '@playwright/test';

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

async function inscrireLesJoueurs(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of PRENOMS) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(PRENOMS.length);
}

async function ouvrirLIntrus(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Choisir un jeu' }).click();
  await page.getByRole('link', { name: /^L’intrus/ }).click();
}

async function lancerUnePartie(page: Page): Promise<void> {
  await ouvrirLIntrus(page);
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – Jeux de Noël');
}

async function prenomQuiTientLeTelephone(page: Page): Promise<string> {
  const titre = await page.getByRole('heading', { level: 1 }).textContent();
  return (titre ?? '').replace('Passe le téléphone à', '').trim();
}

/** Appui maintenu sur la papillote : le mot n'existe que pendant l'appui. */
async function lireSonMot(page: Page): Promise<string> {
  const mot = page.getByTestId('mot');
  await expect(mot).toHaveCount(0);
  await page.getByTestId('zone-mot').hover();
  await page.mouse.down();
  const texte = (await mot.textContent())?.trim() ?? '';
  await page.mouse.up();
  await expect(mot).toHaveCount(0);
  return texte;
}

/** Passe le téléphone et attend que l'écran ait changé avant de continuer. */
async function passerLeTelephone(page: Page, dernier: boolean): Promise<void> {
  const titre = page.getByRole('heading', { level: 1 });
  const avant = (await titre.textContent()) ?? '';
  await page
    .getByRole('button', { name: dernier ? 'Passer aux indices' : 'Joueur suivant' })
    .click();
  await expect(titre).not.toHaveText(avant);
}

async function distribuerLesMots(page: Page): Promise<Map<string, string>> {
  const mots = new Map<string, string>();
  for (let rang = 1; rang <= PRENOMS.length; rang++) {
    const dernier = rang === PRENOMS.length;
    const prenom = await prenomQuiTientLeTelephone(page);
    await expect(
      page.getByRole('button', { name: dernier ? 'Passer aux indices' : 'Joueur suivant' }),
    ).toBeDisabled();
    mots.set(prenom, await lireSonMot(page));
    await passerLeTelephone(page, dernier);
  }
  return mots;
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

test('partie complète à 5 joueurs, jusqu’au classement', async ({ page }) => {
  await inscrireLesJoueurs(page);
  await lancerUnePartie(page);

  const mots = await distribuerLesMots(page);
  expect([...mots.keys()].sort()).toEqual([...PRENOMS].sort());
  const { intrus, civils } = trouverLIntrus(mots);

  await expect(page.getByRole('heading', { name: 'Les indices du tour 1' })).toBeVisible();
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(5);
  await expect(page.getByTestId('ordre-joueur').first()).toContainText('commence');
  await page.getByRole('button', { name: 'Passer au vote' }).click();
  await expect(page.getByText('En cas d’égalité, revotez entre les ex æquo.')).toBeVisible();

  await eliminer(page, civils[0]);
  await expect(
    page.getByRole('heading', { name: `${civils[0]} avait le mot des civils` }),
  ).toBeVisible();
  await expect(page.getByTestId('role-revele')).toHaveText('Civil');
  await page.getByRole('button', { name: 'Commencer le tour suivant' }).click();

  await expect(page.getByRole('heading', { name: 'Les indices du tour 2' })).toBeVisible();
  await expect(page.getByTestId('ordre-joueur')).toHaveCount(4);
  await page.getByRole('button', { name: 'Passer au vote' }).click();
  await expect(page.getByTestId('choix-vote')).toHaveCount(4);

  await eliminer(page, intrus);
  await expect(
    page.getByRole('heading', { name: `${intrus} avait le mot de l’intrus` }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Voir les résultats' }).click();

  await expect(page.getByTestId('titre-fin')).toHaveText('Les civils gagnent');
  await expect(page.getByTestId('annonce-intrus')).toHaveText(`L’intrus était ${intrus}`);
  await expect(page.getByTestId('resultat-joueur').first()).toContainText(intrus);
  await expect(page.getByTestId('mot-civils')).toContainText(mots.get(civils[0]) ?? '');
  await expect(page.getByTestId('mot-intrus')).toContainText(mots.get(intrus) ?? '');

  const classement = page.getByTestId('ligne-classement');
  await expect(classement).toHaveCount(5);
  for (const civil of civils) {
    await expect(classement.filter({ hasText: civil })).toContainText('2 points');
  }
  await expect(classement.filter({ hasText: intrus })).toContainText('0 point');
  await expect(classement.last()).toContainText(intrus);

  await page.getByRole('button', { name: 'Retour à l’accueil' }).click();
  await expect(page.getByRole('heading', { name: 'Le classement de la soirée' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Reprendre la partie' })).toHaveCount(0);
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
  await page.getByLabel('Toucher pour afficher, toucher pour cacher').check();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();

  const mot = page.getByTestId('mot');
  const zone = page.getByTestId('zone-mot');
  await expect(zone).toContainText('Touche ta papillote pour lire ton mot');
  await expect(mot).toHaveCount(0);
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
  await expect(page.getByLabel('Toucher pour afficher, toucher pour cacher')).toBeChecked();
});
