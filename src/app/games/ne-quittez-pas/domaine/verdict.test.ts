import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { issueDuCompte, verdict } from './verdict';

const VOLEURS = [1, 4];

describe('l’aube', () => {
  it('compte un tableau par voleur qui a décroché', () => {
    assert.deepEqual(issueDuCompte(VOLEURS, [0, 1, 2]), { vols: 1, decide: false });
    assert.deepEqual(issueDuCompte(VOLEURS, [4, 1, 2]), { vols: 2, decide: false });
  });

  it('décide tout de suite si rien ou tout a disparu', () => {
    assert.deepEqual(issueDuCompte(VOLEURS, [0, 2, 3]), { vols: 0, decide: true });
    assert.deepEqual(issueDuCompte([1, 4, 5], [5, 1, 4]), { vols: 3, decide: true });
  });
});

describe('qui gagne', () => {
  it('les honnêtes, quand aucun tableau n’a disparu', () => {
    assert.deepEqual(verdict(VOLEURS, [0, 2, 3], null), {
      vainqueur: 'honnetes',
      raison: 'aucun-vol',
    });
  });

  it('les voleurs, quand ils ont tout volé', () => {
    assert.deepEqual(verdict([1, 4, 5], [5, 1, 4], null), {
      vainqueur: 'voleurs',
      raison: 'tout-vole',
    });
  });

  it('les honnêtes, quand tous les accusés ont volé', () => {
    assert.deepEqual(verdict(VOLEURS, [0, 1, 2], [1]), {
      vainqueur: 'honnetes',
      raison: 'demasques',
    });
    assert.deepEqual(verdict(VOLEURS, [0, 1, 4], [4, 1]), {
      vainqueur: 'honnetes',
      raison: 'demasques',
    });
  });

  it('les voleurs, dès qu’un honnête est accusé', () => {
    for (const [decroche, accuses] of [
      [[0, 1, 2], [2]],
      [
        [0, 1, 4],
        [0, 1],
      ],
    ] as const) {
      assert.deepEqual(verdict(VOLEURS, decroche, accuses), {
        vainqueur: 'voleurs',
        raison: 'innocent-accuse',
      });
    }
  });

  it('les voleurs, après deux égalités', () => {
    assert.deepEqual(verdict(VOLEURS, [0, 1, 2], 'egalite'), {
      vainqueur: 'voleurs',
      raison: 'egalite',
    });
  });
});
