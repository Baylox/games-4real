import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  pointsDeLaManche,
  pointsDeLaPartie,
  POINTS_DU_DERNIER_EN_LICE,
  POINTS_PAR_PAPILLOTE_JUSTE,
} from './points';

describe('points de La guirlande', () => {
  it('donne 1 point par papillote rejouée juste, et 3 de plus au dernier en lice', () => {
    assert.equal(POINTS_PAR_PAPILLOTE_JUSTE, 1);
    assert.equal(POINTS_DU_DERNIER_EN_LICE, 3);
  });

  it('compte les points de la manche de l’exemple', () => {
    // Alice : 1 papillote juste ; Bruno, dernier en lice : 4 ; Chloé : 4.
    assert.deepEqual(pointsDeLaManche({ justes: [1, 4, 4], dernier: 1 }), [1, 7, 4]);
  });

  it('cumule les manches', () => {
    assert.deepEqual(pointsDeLaPartie(3, []), [0, 0, 0]);
    assert.deepEqual(
      pointsDeLaPartie(3, [
        { justes: [1, 4, 4], dernier: 1 },
        { justes: [0, 2, 5], dernier: 2 },
      ]),
      [1, 9, 12],
    );
  });
});
