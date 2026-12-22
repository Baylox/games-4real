import { expect, test, type Page } from '@playwright/test';

// WCAG 2.2 — 2.4.11 Focus non masqué (minimum) : au clavier, l’élément qui reçoit le focus
// ne doit pas disparaître sous la barre d’actions collée en bas de l’écran (`.zone-pouce`).
test.use({ viewport: { width: 390, height: 740 } });

const PRENOMS = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

/** Assez d’appuis sur Tab pour parcourir tout l’écran, sans boucler sans fin. */
const ARRETS_MAX = 80;

async function inscrire(page: Page): Promise<void> {
  await page.goto('./#/joueurs');
  const champ = page.getByLabel('Prénom', { exact: true });
  for (const prenom of PRENOMS) {
    await champ.fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(PRENOMS.length);
}

async function passerEnGrandTexte(page: Page): Promise<void> {
  await page.goto('./');
  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  await page.getByRole('switch', { name: /^Grand texte/ }).check();
}

interface Arret {
  /** Nom de l’élément qui a le focus, pour lire le rapport d’échec. */
  readonly nom: string;
  /** L’élément fait lui-même partie de la barre du bas : il ne peut pas être sous elle. */
  readonly dansLaBarre: boolean;
  /** Points de l’élément (haut, centre, bas) recouverts par la barre du bas. */
  readonly pointsRecouverts: string[];
}

/** Décrit l’élément qui a le focus et dit quels points en sont cachés par la barre du bas. */
function lireArret(page: Page): Promise<Arret | null> {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!(element instanceof HTMLElement) || element === document.body) {
      return null;
    }
    const etiquette = element instanceof HTMLInputElement ? element.labels?.[0] : undefined;
    const texte = (etiquette ?? element).textContent?.replace(/\s+/g, ' ').trim().slice(0, 40);
    const nom = element.getAttribute('aria-label') ?? (texte || element.tagName);
    const dansLaBarre = element.closest('.zone-pouce') !== null;
    const cadre = element.getBoundingClientRect();
    const x = cadre.left + cadre.width / 2;
    const points: [string, number][] = [
      ['haut', cadre.top + 1],
      ['centre', cadre.top + cadre.height / 2],
      ['bas', cadre.bottom - 1],
    ];
    const pointsRecouverts = points
      .filter(([, y]) => {
        const dessus = document.elementFromPoint(x, y);
        return dessus !== null && dessus.closest('.zone-pouce') !== null;
      })
      .map(([point]) => point);
    return { nom, dansLaBarre, pointsRecouverts };
  });
}

/** Tabule sur tout l’écran et rend les arrêts où le focus passe sous la barre du bas. */
async function arretsMasques(page: Page): Promise<string[]> {
  const masques: string[] = [];
  let barreAtteinte = false;
  for (let i = 0; i < ARRETS_MAX; i++) {
    await page.keyboard.press('Tab');
    const arret = await lireArret(page);
    if (arret === null) {
      continue;
    }
    if (arret.dansLaBarre) {
      // La barre vient en dernier : une fois atteinte, tout l’écran a été parcouru.
      barreAtteinte = true;
      break;
    }
    if (arret.pointsRecouverts.length > 0) {
      masques.push(`${arret.nom} (${arret.pointsRecouverts.join(', ')})`);
    }
  }
  expect(barreAtteinte, 'la tabulation atteint la barre du bas').toBe(true);
  return masques;
}

test('écran Joueurs : l’élément qui a le focus reste au-dessus de la barre du bas', async ({
  page,
}) => {
  await inscrire(page);
  await page.getByLabel('Prénom', { exact: true }).focus();

  expect(await arretsMasques(page)).toEqual([]);
});

test('écran Joueurs en grand texte : le focus reste au-dessus de la barre du bas', async ({
  page,
}) => {
  await passerEnGrandTexte(page);
  await inscrire(page);
  await page.getByLabel('Prénom', { exact: true }).focus();

  expect(await arretsMasques(page)).toEqual([]);
});

test('configuration de L’intrus, volets ouverts : le focus reste au-dessus de la barre du bas', async ({
  page,
}) => {
  await inscrire(page);
  await page.goto('./#/intrus');
  const volets = page.locator('details:not([open]) > summary');
  while ((await volets.count()) > 0) {
    await volets.first().click();
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('summary').first().focus();

  expect(await arretsMasques(page)).toEqual([]);
});
