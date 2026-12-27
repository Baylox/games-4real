import { expect, test, type Page } from '@playwright/test';

import { fautesDeLaPolitique } from '../scripts/csp';

/**
 * Politique de sécurité du contenu, sur le build de production servi comme sur GitHub Pages :
 * la page la porte, et aucun écran ne la viole (scripts, styles, polices, voix, image de la
 * flèche des menus, service worker).
 */

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

/** Note dans la page chaque violation de la politique, dès le premier script. */
async function surveillerLaPolitique(page: Page): Promise<string[]> {
  const violations: string[] = [];
  await page.exposeFunction('noterViolation', (violation: string) => violations.push(violation));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (evenement) => {
      const noter = (window as unknown as { noterViolation: (texte: string) => void })
        .noterViolation;
      noter(`${evenement.effectiveDirective} : ${evenement.blockedURI || 'en ligne'}`);
    });
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && /Content Security Policy/i.test(message.text())) {
      violations.push(message.text());
    }
  });
  return violations;
}

test('la page du site porte une politique de sécurité du contenu stricte', async ({ request }) => {
  const reponse = await request.get('./');
  expect(reponse.ok()).toBe(true);
  expect(fautesDeLaPolitique(await reponse.text())).toEqual([]);
});

test('aucun écran ne viole la politique de sécurité du contenu', async ({ page }) => {
  const violations = await surveillerLaPolitique(page);
  await page.addInitScript(() => {
    // Un téléphone sans synthèse vocale : la voix passe par les enregistrements, lus en blob:.
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
    const joues: string[] = [];
    Object.assign(window, { joues });
    const jouer = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      joues.push(this.src);
      this.playbackRate = 8;
      return jouer.call(this);
    };
  });

  // Accueil, ses polices et son service worker.
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'La Veillée', level: 1 })).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, {
    timeout: 60_000,
  });
  const polices = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter((police) => police.status === 'loaded')
      .map((police) => police.family.replaceAll('"', ''));
  });
  expect(polices).toEqual(expect.arrayContaining(['Young Serif', 'Figtree Variable']));

  // Installation : la carte s'affiche quand le téléphone propose d'installer le site.
  await page.evaluate(() => {
    const evenement = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => undefined,
      userChoice: Promise.resolve({ outcome: 'dismissed', platform: 'web' }),
    });
    window.dispatchEvent(evenement);
  });
  await expect(page.getByTestId('carte-installation')).toBeVisible();

  // Joueurs.
  await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of PRENOMS) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(PRENOMS.length);

  // Règles écoutées : la voix enregistrée se lit par une URL blob:.
  await page.goto('./#/les-complices');
  await page.getByText('Les règles du jeu').click();
  const ecouter = page.getByTestId('ecouter-regles');
  await ecouter.click();
  await expect(ecouter).toHaveText('Arrêter');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { joues: string[] }).joues))
    .toContainEqual(expect.stringMatching(/^blob:/));
  await ecouter.click();
  await expect(ecouter).toHaveText('Écouter');

  // Menu déroulant : sa flèche est une image data:.
  await page.goto('./#/la-pendule');
  const menu = page.locator('select.saisie').first();
  await expect(menu).toBeVisible();
  expect(await menu.evaluate((element) => getComputedStyle(element).backgroundImage)).toMatch(
    /^url\("data:image\/svg\+xml/,
  );

  // Un écran de partie.
  await page.goto('./');
  await page.getByRole('link', { name: /^L’intrus/ }).click();
  await page.getByRole('button', { name: 'Lancer la partie' }).click();
  await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');
  await expect(page.getByTestId('bouton-mot')).toBeVisible();

  expect(violations, 'violations de la politique de sécurité du contenu').toEqual([]);
});
