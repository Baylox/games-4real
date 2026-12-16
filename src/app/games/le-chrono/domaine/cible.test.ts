import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CIBLES_EN_SECONDES, cibleDeLaManche } from './cible';

describe('la cible de la manche', () => {
  it('vaut 10, 15 puis 20 secondes', () => {
    assert.deepEqual(CIBLES_EN_SECONDES, [10, 15, 20]);
  });

  it('change à chaque manche, puis on recommence : 10, 15, 20, 10, 15', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((manche) => cibleDeLaManche(manche)),
      [10, 15, 20, 10, 15],
    );
  });
});
