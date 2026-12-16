import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHEMIN = fileURLToPath(new URL('./themes.json', import.meta.url));

/** Longueur au-delà de laquelle un thème ne tient plus lisiblement sur un petit téléphone. */
const LONGUEUR_MAXIMALE = 60;
/** Un mot plus long serait coupé lettre par lettre sur un écran de 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UN_MOT = 14;
const MINIMUM_DE_THEMES = 60;

function charger(): { themes: unknown } {
  return JSON.parse(readFileSync(CHEMIN, 'utf8'));
}

function themes(): string[] {
  return charger().themes as string[];
}

/** Sans casse, sans accents, sans ponctuation : deux écritures du même thème se confondent. */
const normaliser = (theme: string): string =>
  theme
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

describe('données themes.json', () => {
  it('est un JSON valide de la forme { themes: [...] }', () => {
    const donnees = charger();
    assert.ok(donnees !== null && typeof donnees === 'object' && !Array.isArray(donnees));
    assert.ok(Array.isArray(donnees.themes));
  });

  it(`contient au moins ${MINIMUM_DE_THEMES} thèmes`, () => {
    assert.ok(themes().length >= MINIMUM_DE_THEMES, `${themes().length} thèmes`);
  });

  it('n’a que des textes non vides, sans espaces superflus', () => {
    for (const theme of themes()) {
      assert.equal(typeof theme, 'string');
      assert.ok(theme.length > 0);
      assert.equal(theme, theme.trim(), theme);
      assert.doesNotMatch(theme, /\s{2,}/, theme);
    }
  });

  it('ne contient aucun doublon, même avec une casse, des accents ou une ponctuation différents', () => {
    const vus = new Map<string, string>();
    for (const theme of themes()) {
      const cle = normaliser(theme);
      assert.ok(!vus.has(cle), `« ${theme} » fait doublon avec « ${vus.get(cle)} »`);
      vus.set(cle, theme);
    }
  });

  it(`a des thèmes courts : ${LONGUEUR_MAXIMALE} caractères au plus`, () => {
    for (const theme of themes()) {
      assert.ok(theme.length <= LONGUEUR_MAXIMALE, `${theme.length} caractères : ${theme}`);
    }
  });

  it('n’a aucun mot trop long pour un petit écran', () => {
    for (const theme of themes()) {
      for (const mot of theme.split(/[\s-]+/)) {
        assert.ok(mot.length <= LONGUEUR_MAXIMALE_D_UN_MOT, `« ${mot} » dans « ${theme} »`);
      }
    }
  });

  it('écrit chaque thème comme une étiquette : majuscule au début, pas de point à la fin', () => {
    for (const theme of themes()) {
      assert.match(theme, /^\p{Lu}/u, theme);
      assert.doesNotMatch(theme, /[.!?…:;,]$/, theme);
    }
  });

  it('respecte la typographie française : apostrophe courbe, guillemets français', () => {
    for (const theme of themes()) {
      assert.doesNotMatch(theme, /['"]/, theme);
    }
  });

  it('reprend les exemples des règles du jeu', () => {
    for (const exemple of [
      'Un animal de la ferme',
      'Quelque chose qu’on met dans une valise',
      'Un prénom qui commence par M',
    ]) {
      assert.ok(themes().includes(exemple), exemple);
    }
  });
});
