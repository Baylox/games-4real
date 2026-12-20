import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auTourDePapi, cavalierTire, demarrer } from './aides-test';
import { declarerFin } from './session';
import { estSessionEchecsAuDe } from './validation';

const copie = (valeur: unknown): Record<string, unknown> =>
  JSON.parse(JSON.stringify(valeur)) as Record<string, unknown>;

describe('la session relue du stockage', () => {
  it('reconnaît une session à chaque étape, après un passage en JSON', () => {
    for (const session of [
      demarrer(),
      cavalierTire(),
      auTourDePapi(),
      declarerFin(auTourDePapi(), { comment: 'victoire', gagnant: 0 }),
      declarerFin(demarrer(), { comment: 'nulle' }),
    ]) {
      assert.equal(estSessionEchecsAuDe(copie(session)), true);
    }
  });

  it('écarte une session abîmée', () => {
    const tiree = copie(cavalierTire());
    const etape = tiree['etape'] as Record<string, unknown>;
    const abimees: unknown[] = [
      null,
      'session',
      [],
      { ...tiree, version: 2 },
      { ...tiree, tours: -1 },
      { ...tiree, tours: 1.5 },
      { ...tiree, configuration: { prenoms: ['Léa'] } },
      { ...tiree, configuration: { prenoms: ['Léa', 'léa'] } },
      { ...tiree, etape: { ...etape, joueur: 2 } },
      { ...tiree, etape: { ...etape, piece: 'reine' } },
      { ...tiree, etape: { ...etape, lanceA: null } },
      { ...tiree, etape: { ...etape, piece: null } },
      { ...tiree, etape: { phase: 'fin', issue: { comment: 'victoire', gagnant: 3 } } },
      { ...tiree, etape: { phase: 'fin', issue: { comment: 'mat', gagnant: 0 } } },
      { ...tiree, etape: { phase: 'pause' } },
    ];
    for (const valeur of abimees) {
      assert.equal(estSessionEchecsAuDe(valeur), false, JSON.stringify(valeur));
    }
  });
});
