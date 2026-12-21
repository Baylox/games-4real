import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { depouiller, peutVoterPour } from './scrutin';

describe('vote secret : dépouillement', () => {
  it('compte les voix de chaque candidat, dans l’ordre des candidats, même sans voix', () => {
    const { decompte } = depouiller([0, 1, 2, 3], [1, 2, 1, 1]);

    assert.deepEqual(decompte, [
      { joueur: 0, voix: 0 },
      { joueur: 1, voix: 3 },
      { joueur: 2, voix: 1 },
      { joueur: 3, voix: 0 },
    ]);
  });

  it('désigne le seul joueur qui a le plus de voix', () => {
    assert.deepEqual(depouiller([0, 1, 2, 3], [1, 2, 1, 1]).designes, [1]);
  });

  it('désigne tous les ex æquo en tête, dans l’ordre des candidats', () => {
    assert.deepEqual(depouiller([0, 1, 2, 3], [3, 3, 1, 1]).designes, [1, 3]);
  });

  it('désigne tout le monde quand chacun a reçu une voix', () => {
    assert.deepEqual(depouiller([0, 1, 2], [1, 2, 0]).designes, [0, 1, 2]);
  });

  it('ne compte, au revote, que les ex æquo', () => {
    const { decompte, designes } = depouiller([1, 3], [3, 3, 1, 1, 3]);

    assert.deepEqual(decompte, [
      { joueur: 1, voix: 2 },
      { joueur: 3, voix: 3 },
    ]);
    assert.deepEqual(designes, [3]);
  });
});

describe('vote secret : pour qui voter', () => {
  it('permet de voter pour un autre candidat', () => {
    assert.equal(peutVoterPour(0, 2, [0, 1, 2]), true);
  });

  it('interdit de voter pour soi, comme au Complice', () => {
    assert.equal(peutVoterPour(1, 1, [0, 1, 2]), false);
  });

  it('interdit de voter pour un joueur qui n’est pas candidat, au revote entre ex æquo', () => {
    assert.equal(peutVoterPour(0, 2, [1, 3]), false);
    assert.equal(peutVoterPour(0, 3, [1, 3]), true);
  });
});
