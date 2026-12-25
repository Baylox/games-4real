import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 } });

const PRENOMS = ['Alice', 'Bruno', 'Chloé'];

/** Deux mots de 30 caractères, le plus long permis, puis un long mot sans espace ni trait d'union. */
const PREMIER_MOT = 'Arrière-grand-tante Marguerite';
const SECOND_MOT = 'Saint-Rémy-lès-Chevreuse plage';
const MOT_SANS_ESPACE = 'Anticonstitutionnellement';

type Confort = 'habituel' | 'grand texte' | 'fort contraste';

async function attendreAucunDebordement(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(0);
}

async function reglerLeConfort(page: Page, confort: Confort): Promise<void> {
  await page.goto('./');
  if (confort === 'habituel') {
    return;
  }
  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  const reglage = confort === 'grand texte' ? /^Grand texte/ : /^Fort contraste/;
  await page.getByRole('switch', { name: reglage }).check();
}

async function inscrireLesJoueurs(page: Page): Promise<void> {
  await page.goto('./#/joueurs');
  for (const prenom of PRENOMS) {
    await page.getByLabel('Prénom', { exact: true }).fill(prenom);
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
  }
  await expect(page.getByTestId('joueur')).toHaveCount(PRENOMS.length);
}

async function ouvrirLesMots(page: Page): Promise<void> {
  await page.getByRole('heading', { name: 'Les mots', exact: true }).click();
}

async function ajouterUnePaire(page: Page, premier: string, second: string): Promise<void> {
  await page.getByLabel('Premier mot').fill(premier);
  await page.getByLabel('Second mot').fill(second);
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
}

/**
 * Nombre de morceaux de mot coupés en plein milieu dans la liste : un morceau, entre deux espaces
 * ou deux traits d'union, doit tenir sur une seule ligne.
 */
function morceauxCoupes(page: Page): Promise<number> {
  return page.getByTestId('mot-famille').evaluateAll((mots) => {
    let coupes = 0;
    for (const mot of mots) {
      const noeud = mot.firstChild;
      const texte = noeud?.textContent ?? '';
      if (noeud === null) {
        continue;
      }
      for (const morceau of texte.matchAll(/[^\s-]+-?/g)) {
        const plage = document.createRange();
        plage.setStart(noeud, morceau.index);
        plage.setEnd(noeud, morceau.index + morceau[0].length);
        const hauts = new Set(Array.from(plage.getClientRects(), (rect) => Math.round(rect.top)));
        coupes += hauts.size > 1 ? 1 : 0;
      }
    }
    return coupes;
  });
}

for (const confort of ['habituel', 'grand texte', 'fort contraste'] as const) {
  test(`affichage ${confort} : une paire de la famille s’écrit, se coche et se joue sur un téléphone étroit`, async ({
    page,
  }) => {
    await reglerLeConfort(page, confort);
    await inscrireLesJoueurs(page);

    await page.goto('./#/intrus');
    await ouvrirLesMots(page);
    await expect(page.getByRole('checkbox', { name: 'Mots de la famille' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Mots de la famille', exact: true }).click();
    await expect(page).toHaveTitle('Mots de la famille – La Veillée');
    await expect(page.getByTestId('avertissement')).toContainText('Celui qui écrit les mots');

    await ajouterUnePaire(page, PREMIER_MOT, PREMIER_MOT.toUpperCase());
    await expect(page.getByTestId('erreur-second')).toHaveText(
      'C’est deux fois le même mot. Écris-en un proche, mais différent.',
    );
    await attendreAucunDebordement(page);

    await ajouterUnePaire(page, PREMIER_MOT, SECOND_MOT);
    await ajouterUnePaire(page, MOT_SANS_ESPACE, 'Pépé');
    await expect(page.getByTestId('paire')).toHaveCount(2);
    await expect(
      page.getByRole('button', { name: `Retirer la paire ${PREMIER_MOT} / ${SECOND_MOT}` }),
    ).toBeVisible();
    await attendreAucunDebordement(page);
    expect(await morceauxCoupes(page)).toBe(0);

    await page.getByRole('button', { name: `Retirer la paire ${MOT_SANS_ESPACE} / Pépé` }).click();
    await expect(page.getByTestId('paire')).toHaveCount(1);

    await page.getByRole('link', { name: 'Revenir à L’intrus' }).click();
    await ouvrirLesMots(page);
    const categorie = page.getByRole('checkbox', { name: 'Mots de la famille' });
    await expect(categorie).not.toBeChecked();
    await page.getByRole('button', { name: 'Tout cocher' }).click();
    await page.getByRole('button', { name: 'Tout décocher' }).click();
    // Sans cette attente, la case peut être encore cochée à l'écran et `check()` ne fait rien.
    await expect(page.getByTestId('resume-mots')).toHaveText('Aucune catégorie');
    await expect(categorie).not.toBeChecked();
    await categorie.check();
    await expect(page.getByTestId('resume-mots')).toHaveText('Mots de la famille');
    await attendreAucunDebordement(page);

    await page.getByRole('button', { name: 'Lancer la partie' }).click();
    await expect(page).toHaveTitle('Partie de L’intrus – La Veillée');
    // Appuyé dès l'arrivée de l'écran, le bouton du mot ne montrerait rien : double toucher.
    await page.waitForTimeout(600);
    await page.getByTestId('bouton-mot').hover();
    await page.mouse.down();
    await expect(page.getByTestId('mot')).toHaveText(
      new RegExp(`^(${PREMIER_MOT}|${SECOND_MOT})$`),
    );
    await attendreAucunDebordement(page);
    await page.mouse.up();
    await expect(page.getByTestId('mot')).toHaveCount(0);
  });
}
