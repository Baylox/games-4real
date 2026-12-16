import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

const NOEL = new Date('2026-12-24T20:00:00+01:00');
const UN_JOUR_EN_MS = 24 * 60 * 60 * 1000;
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

type Confort = 'habituel' | 'grand texte' | 'fort contraste';
const CONFORTS: readonly Confort[] = ['habituel', 'grand texte', 'fort contraste'];

const carte = (page: Page) => page.getByTestId('carte-installation');

/**
 * Simule l'événement `beforeinstallprompt` de Chrome sur Android : l'invite ouverte est notée
 * dans la page, et le joueur l'accepte.
 */
async function signalerInstallable(page: Page): Promise<void> {
  await page.evaluate(() => {
    const evenement = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => {
        sessionStorage.setItem('invite-ouverte', 'oui');
      },
      userChoice: Promise.resolve({ outcome: 'accepted', platform: 'web' }),
    });
    window.dispatchEvent(evenement);
  });
}

const inviteOuverte = (page: Page): Promise<string | null> =>
  page.evaluate(() => sessionStorage.getItem('invite-ouverte'));

async function reglerLeConfort(page: Page, confort: Confort): Promise<void> {
  await page.goto('./');
  if (confort === 'habituel') {
    return;
  }
  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  const reglage = confort === 'grand texte' ? /^Grand texte/ : /^Fort contraste/;
  await page.getByRole('switch', { name: reglage }).check();
  await page.reload();
}

/** La carte et chacun de ses boutons tiennent dans la largeur de l'écran, sans débordement. */
async function laCarteTientALEcran(page: Page): Promise<void> {
  await expect(carte(page)).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
  const elements = carte(page).locator(':scope, button, li, h2, p');
  for (const element of await elements.all()) {
    const boite = await element.boundingBox();
    expect(boite, 'élément de la carte affiché').not.toBeNull();
    expect(boite!.x).toBeGreaterThanOrEqual(0);
    expect(boite!.x + boite!.width).toBeLessThanOrEqual(360);
    const debordeEnDedans = await element.evaluate(
      (noeud) => noeud.scrollWidth > noeud.clientWidth + 1,
    );
    expect(debordeEnDedans, 'texte coupé dans la carte').toBe(false);
  }
}

test.describe('sur un téléphone Android', () => {
  test('rien ne s’affiche tant que le navigateur ne propose pas l’installation', async ({
    page,
  }) => {
    await page.goto('./');

    await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
    await expect(carte(page)).toHaveCount(0);
  });

  test('« Installer » ouvre l’invite du navigateur, puis la carte disparaît', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();

    await signalerInstallable(page);
    await expect(carte(page)).toContainText('Installer Papillotes sur ton téléphone');
    await carte(page).getByRole('button', { name: 'Installer' }).click();

    await expect.poll(() => inviteOuverte(page)).toBe('oui');
    await expect(carte(page)).toHaveCount(0);
  });

  test('« Plus tard » la range pour 30 jours, même après un rechargement', async ({ page }) => {
    await page.clock.setFixedTime(NOEL);
    await page.goto('./');
    await signalerInstallable(page);
    await carte(page).getByRole('button', { name: 'Plus tard' }).click();
    await expect(carte(page)).toHaveCount(0);

    await page.clock.setFixedTime(new Date(NOEL.getTime() + 29 * UN_JOUR_EN_MS));
    await page.reload();
    await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
    await signalerInstallable(page);
    await expect(carte(page)).toHaveCount(0);

    await page.clock.setFixedTime(new Date(NOEL.getTime() + 31 * UN_JOUR_EN_MS));
    await page.reload();
    await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
    await signalerInstallable(page);
    await expect(carte(page).getByRole('button', { name: 'Installer' })).toBeVisible();
  });

  test('rien ne s’affiche quand l’appli est déjà ouverte depuis l’écran d’accueil', async ({
    page,
  }) => {
    // Playwright ne sait pas simuler l'affichage autonome : la requête média répond « oui ».
    await page.addInitScript(() => {
      const origine = window.matchMedia.bind(window);
      window.matchMedia = (requete: string) => {
        const reponse = origine(requete);
        if (requete === '(display-mode: standalone)') {
          Object.defineProperty(reponse, 'matches', { value: true });
        }
        return reponse;
      };
    });
    await page.goto('./');
    await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();

    await signalerInstallable(page);

    await expect(carte(page)).toHaveCount(0);
  });

  for (const confort of CONFORTS) {
    test(`la carte tient à 360 × 740, affichage ${confort}`, async ({ page }) => {
      await reglerLeConfort(page, confort);
      await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();

      await signalerInstallable(page);

      await laCarteTientALEcran(page);
    });
  }
});

test.describe('sur un iPhone, avec Safari', () => {
  test.use({ userAgent: IPHONE_SAFARI });

  test('la carte explique le bouton Partager en deux étapes, et « Plus tard » la range', async ({
    page,
  }) => {
    await page.goto('./');

    await expect(carte(page)).toContainText('Installer Papillotes sur ton téléphone');
    const etapes = carte(page).getByRole('listitem');
    await expect(etapes).toHaveCount(2);
    await expect(etapes.first()).toContainText('Touche le bouton Partager');
    await expect(etapes.last()).toContainText('Sur l’écran d’accueil');
    await expect(carte(page).getByRole('button', { name: 'Installer' })).toHaveCount(0);

    await carte(page).getByRole('button', { name: 'Plus tard' }).click();
    await expect(carte(page)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
    await expect(carte(page)).toHaveCount(0);
  });

  test('rien ne s’affiche quand l’appli est déjà ouverte depuis l’écran d’accueil', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'standalone', {
        configurable: true,
        get: () => true,
      });
    });
    await page.goto('./');

    await expect(page.getByRole('link', { name: /L’intrus/ }).first()).toBeVisible();
    await expect(carte(page)).toHaveCount(0);
  });

  for (const confort of CONFORTS) {
    test(`la carte tient à 360 × 740, affichage ${confort}`, async ({ page }) => {
      await reglerLeConfort(page, confort);

      await laCarteTientALEcran(page);
    });
  }
});
