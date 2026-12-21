import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHEMIN = fileURLToPath(new URL('./themes.json', import.meta.url));

/** Longueur au-delà de laquelle un thème ne tient plus lisiblement sur un petit téléphone. */
const LONGUEUR_MAXIMALE = 60;
/** Un mot plus long serait coupé lettre par lettre sur un écran de 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UN_MOT = 14;
const MINIMUM_DE_THEMES = 90;
/** Une famille cochée seule suffit à une partie de dix manches sans rejouer un thème. */
const MINIMUM_PAR_FAMILLE = 10;
/** Le public est adulte : ces mots trahissent un thème pensé pour des enfants. */
const MOTS_ENFANTINS =
  /(?<!\p{L})(petits|jouets?|doudous?|cartables?|goûter|bonbons?|friandises?|contes?|dessins? animés?|animal de la ferme|savane|petites? bêtes?|pond|déguisements?|école|colonie|sapin|de trois lettres)(?!\p{L})/iu;

/** Les familles proposées à cocher, dans l'ordre de l'écran de configuration. */
const FAMILLES_CONNUES: readonly (readonly [string, string])[] = [
  ['a-la-maison', 'À la maison'],
  ['nature-et-animaux', 'Nature et animaux'],
  ['a-table', 'À table'],
  ['fetes-et-noel', 'Fêtes et Noël'],
  ['loisirs-et-culture', 'Loisirs et culture'],
  ['voyages', 'Voyages'],
  ['souvenirs', 'Souvenirs'],
  ['travail-et-quotidien', 'Travail et quotidien'],
  ['jeux-de-lettres', 'Jeux de lettres'],
];

interface FamilleBrute {
  readonly id: unknown;
  readonly nom: unknown;
  readonly themes: unknown;
}

function charger(): { familles: unknown } {
  return JSON.parse(readFileSync(CHEMIN, 'utf8'));
}

function familles(): FamilleBrute[] {
  return charger().familles as FamilleBrute[];
}

function themes(): string[] {
  return familles().flatMap((famille) => famille.themes as string[]);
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
  it('est un JSON valide de la forme { familles: [{ id, nom, themes: [...] }] }', () => {
    const donnees = charger();
    assert.ok(donnees !== null && typeof donnees === 'object' && !Array.isArray(donnees));
    assert.deepEqual(Object.keys(donnees), ['familles']);
    assert.ok(Array.isArray(donnees.familles));
    for (const famille of familles()) {
      assert.deepEqual(Object.keys(famille), ['id', 'nom', 'themes']);
      assert.ok(Array.isArray(famille.themes), String(famille.id));
      assert.ok((famille.themes as unknown[]).length > 0, `${String(famille.id)} est vide`);
    }
  });

  it('range chaque thème dans une famille connue, dans l’ordre de l’écran', () => {
    assert.deepEqual(
      familles().map((famille) => [famille.id, famille.nom]),
      FAMILLES_CONNUES,
    );
  });

  it(`contient au moins ${MINIMUM_DE_THEMES} thèmes`, () => {
    assert.ok(themes().length >= MINIMUM_DE_THEMES, `${themes().length} thèmes`);
  });

  it(`a au moins ${MINIMUM_PAR_FAMILLE} thèmes dans chaque famille`, () => {
    for (const famille of familles()) {
      const nombre = (famille.themes as unknown[]).length;
      assert.ok(nombre >= MINIMUM_PAR_FAMILLE, `${String(famille.id)} : ${nombre} thèmes`);
    }
  });

  it('n’a ni famille ni thème pensés pour des enfants', () => {
    for (const famille of familles()) {
      assert.doesNotMatch(String(famille.nom), MOTS_ENFANTINS, String(famille.nom));
    }
    for (const theme of themes()) {
      assert.doesNotMatch(theme, MOTS_ENFANTINS, theme);
    }
  });

  it('n’a que des textes non vides, sans espaces superflus', () => {
    for (const theme of themes()) {
      assert.equal(typeof theme, 'string');
      assert.ok(theme.length > 0);
      assert.equal(theme, theme.trim(), theme);
      assert.doesNotMatch(theme, /\s{2,}/, theme);
    }
  });

  it('ne contient aucun doublon, même d’une famille à l’autre, ni avec une autre casse, d’autres accents ou une autre ponctuation', () => {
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
      'Une excuse pour arriver en retard',
      'Quelque chose qu’on met dans une valise',
      'Un prénom qui commence par M',
    ]) {
      assert.ok(themes().includes(exemple), exemple);
    }
  });
});
