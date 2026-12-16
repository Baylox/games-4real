import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { capitaineDeLaManche } from './capitaine';

describe('capitaine de la manche', () => {
  it('est le premier joueur de la tablée à la première manche', () => {
    assert.equal(capitaineDeLaManche(1, 4), 0);
  });

  it('passe au voisin à chaque manche, dans l’ordre de la tablée', () => {
    assert.deepEqual(
      [1, 2, 3, 4].map((manche) => capitaineDeLaManche(manche, 4)),
      [0, 1, 2, 3],
    );
  });

  it('revient au premier joueur quand toute la table a été capitaine', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((manche) => capitaineDeLaManche(manche, 3)),
      [0, 1, 2, 0, 1],
    );
  });
});
