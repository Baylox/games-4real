import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demarrer, jouer, lireLesCartes, passerAuDebat, JUSTE, FAUSSE } from './aides-test';
import { partieAReprendre } from './reprise';

describe('partieAReprendre', () => {
  it('propose de reprendre une partie arrêtée en chemin, quelle que soit l’étape', () => {
    const debut = demarrer();
    for (const session of [debut, lireLesCartes(debut), passerAuDebat()]) {
      assert.equal(
        partieAReprendre(JSON.parse(JSON.stringify(session))),
        true,
        session.etape.phase,
      );
    }
  });

  it('ne propose pas de reprendre une partie terminée', () => {
    assert.equal(partieAReprendre(jouer([FAUSSE, JUSTE, JUSTE, FAUSSE, JUSTE])), false);
  });

  it('ne propose rien sans partie enregistrée, ou si elle est illisible', () => {
    for (const valeur of [null, undefined, 'partie', 3, [], {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
