import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CIBLES, cibleDeLaManche } from './cible';

describe('la cible de la manche', () => {
  it('vaut 10, 15 puis 20 secondes', () => {
    assert.deepEqual(CIBLES, [10, 15, 20]);
  });

  it('change à chaque manche, puis on recommence : 10, 15, 20, 10, 15', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((manche) => cibleDeLaManche(manche, undefined)),
      [10, 15, 20, 10, 15],
    );
  });

  it('suit les mêmes cibles dans une partie enregistrée avec la série « habituelles »', () => {
    assert.deepEqual(
      [1, 2, 3].map((manche) => cibleDeLaManche(manche, 'habituelles')),
      [10, 15, 20],
    );
  });

  it('garde 6, 8, 10, 6, 8 dans une partie enregistrée avec l’ancienne série « petits »', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((manche) => cibleDeLaManche(manche, 'petits')),
      [6, 8, 10, 6, 8],
    );
  });
});
