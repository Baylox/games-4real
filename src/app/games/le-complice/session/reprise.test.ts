import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auVote, demarrer, jouerJusquALaFin, jouerLaManche, lireLesRoles } from './aides-test';
import { partieAReprendre } from './reprise';

describe('partieAReprendre', () => {
  it('propose de reprendre une partie arrêtée en chemin, quelle que soit l’étape', () => {
    const roles = demarrer();
    for (const session of [roles, lireLesRoles(roles), auVote(), jouerLaManche(roles)]) {
      assert.equal(
        partieAReprendre(JSON.parse(JSON.stringify(session))),
        true,
        session.etape.phase,
      );
    }
  });

  it('ne propose pas de reprendre une partie terminée', () => {
    assert.equal(partieAReprendre(jouerJusquALaFin()), false);
  });

  it('ne propose rien sans partie enregistrée, ou si elle est illisible', () => {
    for (const valeur of [null, undefined, 'partie', 3, [], {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
