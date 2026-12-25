import { expect, test, type Page } from '@playwright/test';
import { AFFICHAGES, choisirLAffichage, estAgrandi } from './confort';

const DEMOS = [
  {
    adresse: './#/echec-et-paire',
    jeu: 'Échec et paire',
    etapes: 10,
    fin: 'Échec et paire : Léa gagne',
  },
  { adresse: './#/echecs-au-de', jeu: 'Échecs au dé', etapes: 8, fin: 'Bruno gagne' },
  { adresse: './#/la-taupe', jeu: 'La taupe', etapes: 8, fin: 'La taupe était Tom' },
] as const;

const LARGEUR = 360;
const HAUTEUR = 740;
test.use({ viewport: { width: LARGEUR, height: HAUTEUR } });

const suivant = (page: Page) => page.getByTestId('demo-suivant');

/** Ce qui dépasse de l'écran, ou passe sous la barre collante « Lancer la partie ». */
async function horsDeVue(page: Page, reperes: readonly string[]): Promise<string[]> {
  return page.evaluate((cibles) => {
    const barre = document.querySelector('.zone-pouce')!.getBoundingClientRect().top;
    return cibles.filter((cible) => {
      const { top, bottom } = document.querySelector(cible)!.getBoundingClientRect();
      // Du texte, on demande le début : deux lignes.
      return top < -0.5 || (cible.includes('demo-texte') ? top + 54 : bottom) > barre + 0.5;
    });
  }, reperes);
}

const ESSENTIEL = [
  'svg.echiquier',
  '[data-testid="demo-precedent"]',
  '[data-testid="demo-suivant"]',
] as const;

async function ouvrir(page: Page, { adresse, jeu }: (typeof DEMOS)[number]): Promise<void> {
  await page.goto(adresse);
  await expect(page.getByRole('heading', { name: jeu, level: 1 })).toBeVisible();
  await page.getByText('Voir une démo').click();
  await expect(page.getByTestId('demo-etape')).toContainText('Étape 1 sur');
}

for (const affichage of AFFICHAGES) {
  test(`les trois démos tiennent à ${LARGEUR} px, d’un bout à l’autre, affichage ${affichage}`, async ({
    page,
  }, info) => {
    // Vingt-six étapes mesurées.
    test.slow();
    await choisirLAffichage(page, affichage);
    // Assez de joueurs pour les trois jeux : la barre « Lancer la partie » est là.
    await page.goto('./#/joueurs');
    for (const prenom of ['Léa', 'Bruno', 'Tom', 'Chloé']) {
      await page.getByLabel('Prénom', { exact: true }).fill(prenom);
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    }
    for (const demo of DEMOS) {
      const { adresse, etapes, fin } = demo;
      await ouvrir(page, demo);
      const aVoir = estAgrandi(affichage)
        ? ESSENTIEL
        : ['[data-testid="demo-noirs"]', ...ESSENTIEL, '[data-testid="demo-texte"]'];
      const place = await suivant(page).evaluate((bouton) => (bouton as HTMLElement).offsetTop);
      for (let etape = 1; etape <= etapes; etape += 1) {
        await expect(page.getByTestId('demo-etape')).toHaveText(`Étape ${etape} sur ${etapes}`);
        const debords = await page.evaluate((largeur) => {
          const volet = document.querySelector('[data-testid="demo"]')!;
          return {
            page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            elements: Array.from(
              volet.querySelectorAll(
                'p:not(.visuellement-cache), span:not(.visuellement-cache), button, svg',
              ),
            )
              .filter((element) => {
                const { left, right } = element.getBoundingClientRect();
                return left < -0.5 || right > largeur + 0.5;
              })
              .map((element) => element.textContent),
          };
        }, LARGEUR);
        expect(debords, `${adresse}, étape ${etape}`).toEqual({ page: 0, elements: [] });
        // Le pouce reste posé : le bouton ne bouge pas d'une étape à l'autre.
        expect(
          await suivant(page).evaluate((bouton) => (bouton as HTMLElement).offsetTop),
          `${adresse}, étape ${etape}`,
        ).toBe(place);
        // Plateau, boutons et début du texte se voient ensemble, sans défiler, à chaque étape.
        expect(await horsDeVue(page, aVoir), `${adresse}, étape ${etape}`).toEqual([]);
        if (etape < etapes) {
          await suivant(page).click();
        }
      }
      await expect(page.getByTestId('demo-telephone')).toContainText(fin);
      await expect(suivant(page)).toHaveText('Revoir');
      await page.screenshot({
        path: info.outputPath(`${adresse.replace('./#/', '')}.png`),
        animations: 'disabled',
      });
    }
  });
}

test('la démo se parcourt au clavier, sans avancer toute seule', async ({ page }) => {
  await ouvrir(page, DEMOS[0]);
  await suivant(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('demo-etape')).toHaveText('Étape 2 sur 10');
  await expect(suivant(page)).toBeFocused();
  await expect(
    page.getByRole('img', {
      name: 'Échiquier. Le cavalier blanc va de d5 à f6 et prend le cavalier noir.',
    }),
  ).toBeVisible();
  await page.waitForTimeout(1_500);
  await expect(page.getByTestId('demo-etape')).toHaveText('Étape 2 sur 10');
  await page.getByTestId('demo-precedent').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('demo-etape')).toHaveText('Étape 1 sur 10');
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  test(`la pièce ${reducedMotion === 'reduce' ? 'ne glisse pas' : 'glisse'}, mouvement « ${reducedMotion} »`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await ouvrir(page, DEMOS[1]);
    await suivant(page).click();
    const animation = await page
      .locator('.piece--glisse')
      .evaluate((piece) => getComputedStyle(piece).animationName);
    expect(animation === 'none').toBe(reducedMotion === 'reduce');
  });
}
