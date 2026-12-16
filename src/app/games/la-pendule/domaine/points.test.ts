import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pointsDeLaPartie, POINTS_DE_LA_VICTOIRE } from './points';

describe('points de La pendule d’échecs', () => {
  it('donne 3 points au vainqueur, rien au perdant', () => {
    assert.equal(POINTS_DE_LA_VICTOIRE, 3);
    assert.deepEqual(pointsDeLaPartie(0), [3, 0]);
    assert.deepEqual(pointsDeLaPartie(1), [0, 3]);
  });

  it('ne donne rien à personne pour une nulle', () => {
    assert.deepEqual(pointsDeLaPartie(null), [0, 0]);
  });
});
