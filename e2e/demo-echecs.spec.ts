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
  { adresse: './#/la-pendule', jeu: 'La pendule d’échecs', etapes: 8, fin: 'Bruno gagne' },
] as const;
const PENDULE = DEMOS[3];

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
  test(`les quatre démos tiennent à ${LARGEUR} px, d’un bout à l’autre, affichage ${affichage}`, async ({
    page,
  }, info) => {
    // Trente-quatre étapes mesurées.
    test.slow();
    await choisirLAffichage(page, affichage);
    // Assez de joueurs pour les quatre jeux : la barre « Lancer la partie » est là.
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

test('la démo de La pendule montre le temps de chacun près de son prénom, celui qui s’écoule et l’alerte', async ({
  page,
}) => {
  const temps = (camp: 'blancs' | 'noirs') => page.getByTestId(`demo-temps-${camp}`);
  /** L'allure d'un temps : son cadre, son fond et la couleur de ses chiffres. */
  const allure = (camp: 'blancs' | 'noirs') =>
    temps(camp).evaluate((cadre) => {
      const chiffres = cadre.querySelector('[data-testid="demo-chiffres"]')!;
      return [
        getComputedStyle(cadre).borderTopColor,
        getComputedStyle(cadre).backgroundColor,
        getComputedStyle(chiffres).color,
      ];
    });
  /** Une étape à la fois : on attend chacune, pour ne jamais toucher « Suivant » deux fois. */
  let ici = 1;
  const aller = async (etape: number): Promise<void> => {
    while (ici < etape) {
      await suivant(page).click();
      ici += 1;
      await expect(page.getByTestId('demo-etape')).toContainText(`Étape ${ici} sur`);
    }
  };

  await ouvrir(page, PENDULE);
  // Avant « Commencer » : les deux temps de l'exemple des règles, aucun ne s'écoule.
  await expect(temps('blancs')).toHaveText('15:00');
  await expect(temps('noirs')).toHaveText('5:00');
  expect(await allure('blancs')).toEqual(await allure('noirs'));
  // Chaque temps est sur la ligne de son prénom : les noirs au-dessus de l'échiquier, les blancs dessous.
  const echiquier = (await page.locator('svg.echiquier').boundingBox())!;
  for (const [camp, prenom] of [
    ['noirs', 'Bruno'],
    ['blancs', 'Léa'],
  ] as const) {
    const nom = (await page.getByTestId(`demo-${camp}`).getByText(prenom).boundingBox())!;
    const cadre = (await temps(camp).boundingBox())!;
    const milieu = cadre.y + cadre.height / 2;
    expect(Math.abs(milieu - (nom.y + nom.height / 2)), camp).toBeLessThan(3);
    expect(cadre.x, camp).toBeGreaterThan(nom.x + nom.width);
    expect(
      camp === 'noirs' ? milieu < echiquier.y : milieu > echiquier.y + echiquier.height,
      camp,
    ).toBe(true);
  }

  // « Commencer » : le temps des blancs s'écoule, il est mis en avant et le dit.
  await aller(2);
  await expect(temps('blancs')).toHaveText('14:57 s’écoule');
  await expect(temps('noirs')).toHaveText('5:00');
  const [cadre, fond] = await allure('blancs');
  const [cadreArrete, fondArrete, chiffresArretes] = await allure('noirs');
  expect(cadre).not.toBe(cadreArrete);
  expect(fond).not.toBe(fondArrete);

  // Léa touche sa moitié : son temps s'arrête, celui de Bruno part.
  await aller(3);
  await expect(temps('blancs')).toHaveText('14:48');
  await expect(temps('noirs')).toHaveText('4:59 s’écoule');

  // Sous 10 secondes : en rouge, avec un signe qui se voit sans la couleur.
  await aller(6);
  await expect(temps('noirs')).toHaveText('! 9,0 s’écoule');
  await expect(temps('noirs').getByText('!', { exact: true })).toBeVisible();
  const [, , chiffresEnAlerte] = await allure('noirs');
  expect(chiffresEnAlerte).not.toBe(chiffresArretes);
  expect(chiffresEnAlerte).not.toBe((await allure('blancs'))[2]);
  await expect(page.getByTestId('demo-texte')).toContainText('son temps passe en rouge');

  // Le temps tombe à zéro : plus rien ne s'écoule.
  await aller(7);
  await expect(temps('noirs')).toHaveText('0,0');
  await expect(page.getByTestId('demo-telephone')).toContainText('Léa gagne au temps');
  // À qui ne voit pas l'écran, les temps se disent dans le texte annoncé.
  await expect(page.getByTestId('demo-temps')).toContainText('Temps des noirs');
  await expect(page.getByTestId('demo-texte')).toHaveAttribute('aria-live', 'polite');
});
