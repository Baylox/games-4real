import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { meilleursBluffs, verdict } from './verdict';
import type { Paire } from './types';

/** Cinq joueurs, les complices sont 1 et 4. */
const COMPLICES: Paire = [1, 4];
const JUSTE: Paire = [1, 4];

describe('le verdict', () => {
  it('compte, dans chaque camp, ceux qui ont trouvé la bonne paire', () => {
    assert.deepEqual(verdict(COMPLICES, [JUSTE, JUSTE, [0, 1], [2, 4], [4, 1]]), {
      vainqueur: 'complices',
      trouveurs: [1, 4],
      temoins: [0],
    });
  });

  it('les complices gagnent s’ils sont plus nombreux que les innocents à avoir trouvé', () => {
    const F: Paire = [2, 3];
    for (const [votes, vainqueur] of [
      [[F, JUSTE, F, F, JUSTE], 'complices'],
      [[JUSTE, JUSTE, F, F, JUSTE], 'complices'],
      [[F, JUSTE, F, F, F], 'complices'],
      // À égalité, les innocents l'emportent.
      [[JUSTE, JUSTE, JUSTE, F, JUSTE], 'innocents'],
      [[JUSTE, JUSTE, F, F, F], 'innocents'],
      [[F, F, F, F, F], 'innocents'],
      [[JUSTE, JUSTE, JUSTE, JUSTE, JUSTE], 'innocents'],
    ] as const) {
      assert.equal(verdict(COMPLICES, votes).vainqueur, vainqueur, JSON.stringify(votes));
    }
  });

  it('un complice doit toucher son propre prénom et celui de l’autre, pas deux suspects', () => {
    assert.deepEqual(verdict(COMPLICES, [[2, 3], [4, 2], [0, 3], [0, 1], JUSTE]).trouveurs, [4]);
  });
});

describe('les meilleurs bluffs', () => {
  it('un innocent pris pour un complice par un complice passe avant tout', () => {
    // 2 trompe le complice 1 ; 3 est soupçonné par deux innocents.
    const votes: Paire[] = [[1, 3], [1, 2], [0, 3], [0, 1], JUSTE];
    assert.deepEqual(meilleursBluffs(COMPLICES, votes), [{ joueur: 2, trompes: [1], soupcons: 0 }]);
  });

  it('sinon, l’innocent le plus soupçonné, ex æquo compris', () => {
    assert.deepEqual(meilleursBluffs(COMPLICES, [[1, 3], JUSTE, [0, 3], [0, 2], JUSTE]), [
      { joueur: 0, trompes: [], soupcons: 2 },
      { joueur: 3, trompes: [], soupcons: 2 },
    ]);
  });

  it('ne compte pas un innocent qui touche son propre prénom', () => {
    assert.deepEqual(meilleursBluffs(COMPLICES, [[0, 1], JUSTE, JUSTE, JUSTE, JUSTE]), []);
  });
});
