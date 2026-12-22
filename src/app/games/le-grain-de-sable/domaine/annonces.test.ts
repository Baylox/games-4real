import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { comparer, listeDesEcarts } from './annonces';

describe('la liste des écarts', () => {
  it('va du plus petit au plus grand, sans dire à qui ils sont', () => {
    assert.deepEqual(listeDesEcarts([1, 1, 6, 2, 2]), [
      { ecart: 1, nombre: 2 },
      { ecart: 2, nombre: 2 },
      { ecart: 6, nombre: 1 },
    ]);
  });

  it('est la même quel que soit l’ordre de la tablée', () => {
    assert.deepEqual(listeDesEcarts([6, 2, 1, 2, 1]), listeDesEcarts([1, 1, 6, 2, 2]));
  });
});

describe('la comparaison des annonces à la liste', () => {
  it('range sous chaque écart ceux qui le réclament', () => {
    // Le joueur 2 a fait 3 s et annonce 0,5 s.
    assert.deepEqual(comparer([1, 1, 6, 2, 2], [1, 1, 1, 2, 2]), [
      { ecart: 1, nombre: 2, joueurs: [0, 1, 2] },
      { ecart: 2, nombre: 2, joueurs: [3, 4] },
      { ecart: 6, nombre: 1, joueurs: [] },
    ]);
  });
});
