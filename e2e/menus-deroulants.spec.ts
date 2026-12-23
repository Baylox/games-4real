import { expect, test } from '@playwright/test';

/** Les jeux où l'on choisit des joueurs dans un menu déroulant. */
const JEUX = ['la-pendule', 'echec-et-paire', 'echecs-au-de', 'la-taupe'];
const PRENOMS = ['Marie-Christine', 'Dany', 'Joris', 'Jean-Baptiste'];

for (const affichage of ['habituel', 'lecture-facile'] as const) {
  test(`affichage ${affichage} : les menus déroulants gardent la police et la taille du site`, async ({
    page,
  }) => {
    await page.goto('./');
    await page.getByRole('link', { name: 'Ajouter des joueurs' }).click();
    for (const prenom of PRENOMS) {
      await page.getByLabel('Prénom', { exact: true }).fill(prenom);
      await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    }
    await expect(page.getByTestId('joueur')).toHaveCount(PRENOMS.length);
    await page.setViewportSize({ width: 360, height: 740 });

    for (const jeu of JEUX) {
      await page.goto(`./#/${jeu}`);
      const menu = page.locator('select.saisie').first();
      await expect(menu).toBeVisible();
      if (affichage === 'lecture-facile') {
        await page.evaluate(() => document.documentElement.setAttribute('data-lecture-facile', ''));
      }
      const styles = await menu.evaluate((element) => {
        const { fontFamily, fontSize, letterSpacing } = getComputedStyle(element);
        const libelle = getComputedStyle(element.closest('label')!);
        return {
          menu: { fontFamily, fontSize, letterSpacing },
          site: {
            fontFamily: libelle.fontFamily,
            fontSize: libelle.fontSize,
            letterSpacing: libelle.letterSpacing,
          },
        };
      });
      expect(styles.menu, jeu).toEqual(styles.site);
    }
  });
}
