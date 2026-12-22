import { expect, type Page } from '@playwright/test';

/** Les affichages dans lesquels chaque écran doit tenir, sur un téléphone de 360 px de large. */
export const AFFICHAGES = [
  'habituel',
  'grand-texte',
  'fort-contraste',
  'lecture-facile',
  'lecture-facile-et-grand-texte',
] as const;

export type Affichage = (typeof AFFICHAGES)[number];

/** Grossit les lettres : les écrans y sont plus hauts. */
export const estAgrandi = (affichage: Affichage): boolean => affichage.endsWith('grand-texte');

const REGLAGES = [
  { nom: 'grand-texte', bascule: /^Grand texte/, attribut: 'data-grand-texte', valeur: 'oui' },
  { nom: 'fort-contraste', bascule: /^Fort contraste/, attribut: 'data-contraste', valeur: 'fort' },
  {
    nom: 'lecture-facile',
    bascule: /^Lecture facile/,
    attribut: 'data-lecture-facile',
    valeur: 'oui',
  },
] as const;

/** Règle l'affichage depuis le volet « Confort de lecture » de l'accueil, et reste sur l'accueil. */
export async function choisirLAffichage(page: Page, affichage: Affichage): Promise<void> {
  if (affichage === 'habituel') {
    return;
  }
  await page.goto('./');
  await page.getByRole('heading', { name: 'Confort de lecture' }).click();
  for (const { nom, bascule, attribut, valeur } of REGLAGES) {
    if (affichage.includes(nom)) {
      await page.getByRole('switch', { name: bascule }).check();
      await expect(page.locator('html')).toHaveAttribute(attribut, valeur);
    }
  }
}
