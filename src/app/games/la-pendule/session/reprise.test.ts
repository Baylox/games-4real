import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, demarrer } from './aides-test';
import { partieAReprendre } from './reprise';
import { declarerFin, mettreEnPause } from './session';

describe('partieAReprendre', () => {
  it('propose une partie arrêtée en chemin, avant « Commencer », en cours ou en pause', () => {
    assert.equal(partieAReprendre(demarrer()), true);
    assert.equal(partieAReprendre(auTourDeBruno()), true);
    assert.equal(partieAReprendre(figer(mettreEnPause(commencee(), apres(1_000)))), true);
    assert.equal(partieAReprendre({ etape: { phase: 'tour' } }), true);
  });

  it('ne propose ni une partie finie, ni ce qui n’est pas une partie', () => {
    assert.equal(
      partieAReprendre(figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }))),
      false,
    );
    for (const valeur of [null, undefined, 'tour', {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
