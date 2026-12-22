import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { pourChaqueGraine } from './aides-test';
import {
  CONTRAINTES,
  CONTRAINTES_RETIREES,
  estContrainte,
  tirerContrainte,
  type IdContrainte,
} from './contraintes';

describe('contraintes du tour', () => {
  it('en propose assez pour une longue partie, sans doublon', () => {
    assert.ok(CONTRAINTES.length >= 8, `seulement ${CONTRAINTES.length} contraintes`);
    assert.equal(new Set(CONTRAINTES).size, CONTRAINTES.length);
  });

  it('reconnaît ses identifiants et refuse le reste', () => {
    for (const id of CONTRAINTES) {
      assert.equal(estContrainte(id), true, id);
    }
    // Une partie enregistrée avant leur retrait doit encore se relire.
    for (const id of CONTRAINTES_RETIREES) {
      assert.equal(estContrainte(id), true, id);
    }
    assert.equal(estContrainte('inconnue'), false);
    assert.equal(estContrainte(3), false);
    assert.equal(estContrainte(undefined), false);
  });

  it('tire toujours une contrainte connue', () => {
    pourChaqueGraine((alea) => {
      assert.ok(CONTRAINTES.includes(tirerContrainte([], alea)));
    });
  });

  it('ne tire pas toujours la même au premier tour', () => {
    const premieres = new Set<IdContrainte>();
    pourChaqueGraine((alea) => premieres.add(tirerContrainte([], alea)));
    assert.equal(premieres.size, CONTRAINTES.length);
  });

  it('ne redonne aucune contrainte tant qu’il en reste de nouvelles', () => {
    pourChaqueGraine((alea, graine) => {
      const tirees: IdContrainte[] = [];
      for (let tour = 0; tour < CONTRAINTES.length; tour++) {
        tirees.push(tirerContrainte(tirees, alea));
      }
      assert.equal(new Set(tirees).size, CONTRAINTES.length, `graine ${graine}`);
    });
  });

  it('une fois toutes jouées, en redonne une autre que celle du tour précédent', () => {
    pourChaqueGraine((alea, graine) => {
      const suivante = tirerContrainte(CONTRAINTES, alea);
      assert.ok(CONTRAINTES.includes(suivante));
      assert.notEqual(suivante, CONTRAINTES.at(-1), `graine ${graine}`);
    });
  });

  it('ne tire plus les contraintes d’orthographe', () => {
    pourChaqueGraine((alea) => {
      const tiree: string = tirerContrainte(['court'], alea);
      assert.ok(!(CONTRAINTES_RETIREES as readonly string[]).includes(tiree), tiree);
    });
  });
});
