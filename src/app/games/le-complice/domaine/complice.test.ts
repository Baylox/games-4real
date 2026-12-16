import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pourChaqueGraine } from './aides-test';
import { tirerComplice } from './complice';

describe('tirage du complice', () => {
  it('désigne un joueur de la table, quelle que soit la graine', () => {
    pourChaqueGraine((alea, graine) => {
      for (let nombre = 4; nombre <= 10; nombre++) {
        const complice = tirerComplice(nombre, alea);
        assert.ok(Number.isInteger(complice), `graine ${graine}`);
        assert.ok(complice >= 0 && complice < nombre, `graine ${graine} : ${complice}`);
      }
    });
  });

  it('peut tomber sur chacun des joueurs', () => {
    const tires = new Set<number>();
    pourChaqueGraine((alea) => tires.add(tirerComplice(10, alea)));
    assert.equal(tires.size, 10);
  });

  it('va aux deux bouts de la table aux extrêmes du hasard', () => {
    assert.equal(
      tirerComplice(4, () => 0),
      0,
    );
    assert.equal(
      tirerComplice(4, () => 0.999_999),
      3,
    );
  });
});
