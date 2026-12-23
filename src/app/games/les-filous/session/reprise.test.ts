import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { accuserTous, demarrer, distribuer, jouerLesPlis, partieFinie } from './aides-test';
import { partieAReprendre } from './reprise';

describe('partieAReprendre', () => {
  it('propose de reprendre une partie arrêtée en chemin, quelle que soit l’étape', () => {
    for (const session of [demarrer(), distribuer(), jouerLesPlis(), accuserTous()]) {
      assert.equal(
        partieAReprendre(JSON.parse(JSON.stringify(session))),
        true,
        session.etape.phase,
      );
    }
  });

  it('ne propose pas de reprendre une partie terminée', () => {
    assert.equal(partieAReprendre(partieFinie()), false);
  });

  it('ne propose pas une partie enregistrée avec les anciennes règles', () => {
    assert.equal(partieAReprendre({ ...demarrer(), version: 1 }), false);
  });

  it('ne propose rien sans partie enregistrée, ou si elle est illisible', () => {
    for (const valeur of [null, undefined, 'partie', 3, [], {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
