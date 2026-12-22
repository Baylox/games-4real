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
  it('la maison, quand aucun tableau n’a disparu', () => {
    assert.deepEqual(verdict(VOLEURS, [0, 2, 3], null), {
      vainqueur: 'maison',
      raison: 'aucun-vol',
    });
  });

  it('la bande, quand elle a tout volé', () => {
    assert.deepEqual(verdict([1, 4, 5], [5, 1, 4], null), {
      vainqueur: 'bande',
      raison: 'tout-vole',
    });
  });

  it('la maison, quand tous les accusés ont volé', () => {
    assert.deepEqual(verdict(VOLEURS, [0, 1, 2], [1]), {
      vainqueur: 'maison',
      raison: 'demasques',
    });
    assert.deepEqual(verdict(VOLEURS, [0, 1, 4], [4, 1]), {
      vainqueur: 'maison',
      raison: 'demasques',
    });
  });

  it('la bande, dès qu’un innocent est accusé', () => {
    for (const [decroche, accuses] of [
      [[0, 1, 2], [2]],
      [
        [0, 1, 4],
        [0, 1],
      ],
    ] as const) {
      assert.deepEqual(verdict(VOLEURS, decroche, accuses), {
        vainqueur: 'bande',
        raison: 'innocent-accuse',
      });
    }
  });

  it('la bande, après deux égalités', () => {
    assert.deepEqual(verdict(VOLEURS, [0, 1, 2], 'egalite'), {
      vainqueur: 'bande',
      raison: 'egalite',
    });
  });
});
