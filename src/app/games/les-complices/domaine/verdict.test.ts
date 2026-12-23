import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { plusBeauxPieges, verdict } from './verdict';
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

describe('les plus beaux pièges', () => {
  it('reviennent à l’innocent qu’un complice a pris pour l’autre', () => {
    // 2 trompe le complice 1 ; 3 n'est soupçonné que par des innocents.
    const votes: Paire[] = [[1, 3], [1, 2], [0, 3], [0, 1], JUSTE];
    assert.deepEqual(plusBeauxPieges(COMPLICES, votes), [{ joueur: 2, trompes: [1] }]);
  });

  it('reviennent à celui qui a trompé les deux complices, sinon à tous les ex æquo', () => {
    const F: Paire = [2, 3];
    assert.deepEqual(plusBeauxPieges(COMPLICES, [F, [1, 2], F, F, [2, 3]]), [
      { joueur: 2, trompes: [1, 4] },
    ]);
    assert.deepEqual(plusBeauxPieges(COMPLICES, [F, [1, 2], F, F, [0, 4]]), [
      { joueur: 0, trompes: [4] },
      { joueur: 2, trompes: [1] },
    ]);
  });

  it('n’existent pas si aucun complice ne s’est trompé', () => {
    assert.deepEqual(plusBeauxPieges(COMPLICES, [[0, 3], JUSTE, [0, 3], [0, 2], JUSTE]), []);
  });
});
