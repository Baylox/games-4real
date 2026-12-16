import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { classerLaManche, pointsDeLaPartie, POINTS_DU_PILE, POINTS_PAR_RANG } from './points';

const points = (ecarts: readonly number[]): number[] =>
  classerLaManche(ecarts).map((place) => place.points);
const rangs = (ecarts: readonly number[]): number[] =>
  classerLaManche(ecarts).map((place) => place.rang);

describe('points du Chrono à l’aveugle', () => {
  it('donne 3, 2 et 1 points aux trois plus proches, et 3 de plus pour un « pile »', () => {
    assert.deepEqual(POINTS_PAR_RANG, [3, 2, 1]);
    assert.equal(POINTS_DU_PILE, 3);
  });

  it('classe la manche de l’exemple : Chloé, puis Alice, puis Bruno', () => {
    // Alice 9,62 s, Bruno 10,41 s, Chloé 10,08 s pour une cible de 10 secondes.
    assert.deepEqual(classerLaManche([38, 41, 8]), [
      { rang: 2, points: 2, pile: false },
      { rang: 3, points: 1, pile: false },
      { rang: 1, points: 3, pile: false },
    ]);
  });

  it('ne donne rien au-delà du troisième', () => {
    assert.deepEqual(points([10, 20, 30, 40, 50]), [3, 2, 1, 0, 0]);
  });

  it('fait marquer autant aux ex æquo, et saute le rang suivant', () => {
    assert.deepEqual(rangs([10, 10, 20, 30]), [1, 1, 3, 4]);
    assert.deepEqual(points([10, 10, 20, 30]), [3, 3, 1, 0]);
    assert.deepEqual(rangs([5, 10, 10, 30]), [1, 2, 2, 4]);
    assert.deepEqual(points([5, 10, 10, 30]), [3, 2, 2, 0]);
    assert.deepEqual(points([7, 7, 7, 7]), [3, 3, 3, 3]);
  });

  it('ajoute 3 points à chaque « pile », ex æquo compris', () => {
    assert.deepEqual(classerLaManche([0, 10]), [
      { rang: 1, points: 6, pile: true },
      { rang: 2, points: 2, pile: false },
    ]);
    assert.deepEqual(points([0, 0, 5]), [6, 6, 1]);
  });

  it('cumule les manches', () => {
    assert.deepEqual(pointsDeLaPartie(3, []), [0, 0, 0]);
    assert.deepEqual(
      pointsDeLaPartie(3, [
        [38, 41, 8],
        [0, 12, 12],
      ]),
      [2 + 6, 1 + 2, 3 + 2],
    );
  });
});
