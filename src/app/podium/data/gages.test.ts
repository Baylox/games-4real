import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHEMIN = fileURLToPath(new URL('./gages.json', import.meta.url));

/** Au-delà, la carte du gage ne tient plus lisiblement sur un petit téléphone en grand texte. */
const LONGUEUR_MAXIMALE = 80;
/** Un mot plus long serait coupé lettre par lettre sur un écran de 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UN_MOT = 14;
const MINIMUM_DE_GAGES = 40;

/** Rien qui se boive autrement qu'à l'eau, rien qui demande du matériel, rien qui se moque. */
const MOTS_INTERDITS = [
  'alcool',
  'vin',
  'champagne',
  'biere',
  'cidre',
  'cocktail',
  'cul sec',
  'trinque',
  'trinquer',
  'telephone',
  'crayon',
  'stylo',
  'papier',
  'feuille',
  'photo',
  'moque',
  'moquer',
  'moquerie',
  'ridicule',
  'nul',
  'nulle',
  'perdant',
  'perdu',
  'honte',
];

/** On joue entre adultes : ces mots trahissent un spectacle d'école ou un livre pour enfants. */
const MOTS_ENFANTINS =
  /(?<!\p{L})(lutins?|rennes?|pingouins?|bonhommes?|robots?|statues?|grimaces?|bisous?|baisers?|coucous?|chevaliers?|animal|animaux|alphabet|comptines?|sapins?|traîneaux?|papa|père noël|chants? de noël)(?!\p{L})/iu;

function charger(): { gages: unknown } {
  return JSON.parse(readFileSync(CHEMIN, 'utf8'));
}

function gages(): string[] {
  return charger().gages as string[];
}

/** Sans casse, sans accents, sans ponctuation : deux écritures du même gage se confondent. */
const normaliser = (gage: string): string =>
  gage
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

describe('données gages.json', () => {
  it('est un JSON valide de la forme { gages: [...] }', () => {
    const donnees = charger();
    assert.ok(donnees !== null && typeof donnees === 'object' && !Array.isArray(donnees));
    assert.ok(Array.isArray(donnees.gages));
  });

  it(`contient au moins ${MINIMUM_DE_GAGES} gages`, () => {
    assert.ok(gages().length >= MINIMUM_DE_GAGES, `${gages().length} gages`);
  });

  it('n’a que des textes non vides, sans espaces superflus', () => {
    for (const gage of gages()) {
      assert.equal(typeof gage, 'string');
      assert.ok(gage.length > 0);
      assert.equal(gage, gage.trim(), gage);
      assert.doesNotMatch(gage, /\s{2,}/, gage);
    }
  });

  it('ne contient aucun doublon, même avec une casse, des accents ou une ponctuation différents', () => {
    const vus = new Map<string, string>();
    for (const gage of gages()) {
      const cle = normaliser(gage);
      assert.ok(!vus.has(cle), `« ${gage} » fait doublon avec « ${vus.get(cle)} »`);
      vus.set(cle, gage);
    }
  });

  it(`a des gages courts : ${LONGUEUR_MAXIMALE} caractères au plus`, () => {
    for (const gage of gages()) {
      assert.ok(gage.length <= LONGUEUR_MAXIMALE, `${gage.length} caractères : ${gage}`);
    }
  });

  it('n’a aucun mot trop long pour un petit écran', () => {
    for (const gage of gages()) {
      for (const mot of gage.split(/[\s-]+/)) {
        assert.ok(mot.length <= LONGUEUR_MAXIMALE_D_UN_MOT, `« ${mot} » dans « ${gage} »`);
      }
    }
  });

  it('écrit chaque gage comme une consigne : majuscule au début, pas de point à la fin', () => {
    for (const gage of gages()) {
      assert.match(gage, /^\p{Lu}/u, gage);
      assert.doesNotMatch(gage, /[.…:;,]$/, gage);
    }
  });

  it('respecte la typographie française : apostrophe courbe, guillemets français et espaces insécables', () => {
    for (const gage of gages()) {
      assert.doesNotMatch(gage, /['"]/, gage);
      assert.doesNotMatch(gage, /« /, gage);
      assert.doesNotMatch(gage, / [»:;?!]/, gage);
      assert.doesNotMatch(gage, /«[^\u00a0]|[^\u00a0]»/, gage);
    }
  });

  it('ne parle ni d’alcool, ni de matériel, ni de moquerie', () => {
    for (const gage of gages()) {
      const mots = ` ${normaliser(gage)} `;
      for (const interdit of MOTS_INTERDITS) {
        assert.ok(!mots.includes(` ${interdit} `), `« ${interdit} » dans « ${gage} »`);
      }
    }
  });

  it('n’a aucun gage enfantin : on joue entre adultes', () => {
    for (const gage of gages()) {
      assert.doesNotMatch(gage, MOTS_ENFANTINS, gage);
    }
  });
});
