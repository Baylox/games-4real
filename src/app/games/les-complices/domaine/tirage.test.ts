import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, pourChaqueGraine } from './aides-test';
import { distribuerAlibis, tirerComplices, tirerNouveaux } from './tirage';

const LIEUX = Array.from({ length: 12 }, (_, i) => `lieu ${i}`);

describe('le tirage des complices', () => {
  it('en désigne deux, différents, dans l’ordre de la tablée', () => {
    pourChaqueGraine((alea) => {
      const [un, deux] = tirerComplices(5, alea);
      assert.ok(un >= 0 && un < deux && deux < 5);
    });
  });

  it('peut tomber sur n’importe quelle paire', () => {
    const paires = new Set<string>();
    pourChaqueGraine((alea) => paires.add(tirerComplices(4, alea).join('-')));
    assert.equal(paires.size, 6);
  });
});

describe('les alibis', () => {
  it('donnent le même lieu aux deux complices, et un lieu à lui à chaque innocent', () => {
    pourChaqueGraine((alea) => {
      const complices = tirerComplices(6, alea);
      const alibis = distribuerAlibis(LIEUX, [], complices, 6, alea);
      assert.equal(alibis.length, 6);
      assert.equal(alibis[complices[0]], alibis[complices[1]]);
      assert.equal(new Set(alibis).size, 5);
    });
  });

  it('évitent les lieux déjà vus sur l’appareil', () => {
    const vus = LIEUX.slice(0, 7);
    pourChaqueGraine((alea) => {
      const alibis = distribuerAlibis(LIEUX, vus, [0, 1], 6, alea);
      assert.ok(alibis.every((lieu) => !vus.includes(lieu)));
    });
  });
});

describe('tirer d’abord ce que la table n’a pas encore vu', () => {
  const premier = (): number => 0;

  it('ne répète rien', () => {
    assert.equal(new Set(tirerNouveaux(LIEUX, [], 9, Math.random)).size, 9);
  });

  it('complète avec les anciens quand il ne reste plus assez de nouveaux', () => {
    const tires = tirerNouveaux(['A', 'B', 'C'], ['A', 'B'], 2, premier);
    assert.equal(tires[0], 'C');
    assert.equal(tires.length, 2);
  });

  it('refuse un tirage plus long que la liste', () => {
    assert.throws(() => tirerNouveaux(['A'], [], 2, premier), erreurDeCode('LISTE_TROP_COURTE'));
  });
});
