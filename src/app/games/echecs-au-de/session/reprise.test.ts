import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cavalierTire, demarrer } from './aides-test';
import { partieAReprendre } from './reprise';
import { declarerFin } from './session';

describe('reprise d’une partie d’Échecs au dé depuis l’accueil', () => {
  it('propose une partie en cours, pas une partie finie', () => {
    assert.equal(partieAReprendre(demarrer()), true);
    assert.equal(partieAReprendre(cavalierTire()), true);
    assert.equal(partieAReprendre(declarerFin(demarrer(), { comment: 'nulle' })), false);
  });

  it('ignore ce qui n’est pas une partie', () => {
    for (const valeur of [null, undefined, 'tour', {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false);
    }
  });
});
