import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { partieAReprendre } from './reprise';

describe('partieAReprendre', () => {
  it('propose de reprendre une partie arrêtée en chemin, quelle que soit la phase', () => {
    for (const phase of ['distribution', 'indices', 'vote', 'revelation', 'devinette']) {
      assert.equal(partieAReprendre({ etape: { phase } }), true, phase);
    }
  });

  it('ne propose pas de reprendre une partie terminée', () => {
    assert.equal(partieAReprendre({ etape: { phase: 'fin' } }), false);
  });

  it('ne propose rien sans partie enregistrée, ou si elle est illisible', () => {
    for (const valeur of [null, undefined, 'partie', 3, [], {}, { etape: null }, { etape: {} }]) {
      assert.equal(partieAReprendre(valeur), false, JSON.stringify(valeur));
    }
  });
});
