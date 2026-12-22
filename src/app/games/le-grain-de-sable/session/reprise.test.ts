import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auDebat, demarrer, jouerJusquALaFin, lireLesRoles } from './aides-test';
import { partieAReprendre } from './reprise';

describe('partieAReprendre', () => {
  it('propose de reprendre une partie arrêtée en chemin, mais pas une partie terminée', () => {
    for (const session of [demarrer(), lireLesRoles(), auDebat()]) {
      assert.equal(partieAReprendre(JSON.parse(JSON.stringify(session))), true);
    }
    assert.equal(partieAReprendre(jouerJusquALaFin()), false);
  });

  it('ne propose rien sans partie enregistrée, ou si elle est illisible', () => {
    for (const valeur of [null, undefined, 'partie', 3, [], {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
