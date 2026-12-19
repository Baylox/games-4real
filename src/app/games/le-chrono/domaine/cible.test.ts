import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CIBLES_PAR_SERIE, cibleDeLaManche } from './cible';

describe('la cible de la manche', () => {
  it('vaut 10, 15 puis 20 secondes avec les cibles habituelles', () => {
    assert.deepEqual(CIBLES_PAR_SERIE.habituelles, [10, 15, 20]);
  });

  it('vaut 6, 8 puis 10 secondes avec les cibles pour les petits', () => {
    assert.deepEqual(CIBLES_PAR_SERIE.petits, [6, 8, 10]);
  });

  it('change à chaque manche, puis on recommence : 10, 15, 20, 10, 15', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((manche) => cibleDeLaManche(manche, 'habituelles')),
      [10, 15, 20, 10, 15],
    );
  });

  it('pour les petits : 6, 8, 10, 6, 8', () => {
    assert.deepEqual(
      [1, 2, 3, 4, 5].map((manche) => cibleDeLaManche(manche, 'petits')),
      [6, 8, 10, 6, 8],
    );
  });

  it('suit les cibles habituelles quand la série n’est pas donnée (partie d’avant le choix)', () => {
    assert.deepEqual(
      [1, 2, 3].map((manche) => cibleDeLaManche(manche, undefined)),
      [10, 15, 20],
    );
  });
});
