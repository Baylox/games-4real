import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { auTourDeBruno, cavalierTire, demarrer } from './aides-test';
import { HASARD, PLUS_TARD, DEBUT } from './aides-test';
import { declarerFin, lancerLeDe, relancer } from './session';
import { estSessionEchecsAuDe } from './validation';

const copie = (valeur: unknown): Record<string, unknown> =>
  JSON.parse(JSON.stringify(valeur)) as Record<string, unknown>;

describe('la session relue du stockage', () => {
  it('reconnaît une session à chaque étape, après un passage en JSON', () => {
    for (const session of [
      demarrer(),
      cavalierTire(),
      auTourDeBruno(),
      declarerFin(auTourDeBruno(), { comment: 'victoire', gagnant: 0 }),
      declarerFin(demarrer(), { comment: 'nulle' }),
      relancer(lancerLeDe(demarrer(), HASARD.tour, DEBUT), HASARD.tour, DEBUT + PLUS_TARD),
    ]) {
      assert.equal(estSessionEchecsAuDe(copie(session)), true);
    }
  });

  it('reprend une partie enregistrée avant les pièces écartées : aucune pièce écartée', () => {
    const ancienne = copie(cavalierTire());

    assert.equal('ecartees' in (ancienne['etape'] as object), false);
    assert.equal(estSessionEchecsAuDe(ancienne), true);
  });

  it('reprend une partie enregistrée avant l’heure de « Coup joué » : le lancer est libre', () => {
    const ancienne = copie(auTourDeBruno());
    delete (ancienne['etape'] as Record<string, unknown>)['coupJoueA'];

    assert.equal(estSessionEchecsAuDe(ancienne), true);
  });

  it('accepte une liste de pièces écartées valable', () => {
    const tiree = copie(cavalierTire());
    const etape = tiree['etape'] as Record<string, unknown>;

    for (const ecartees of [[], ['tour'], ['tour', 'fou', 'dame', 'roi', 'pion']]) {
      assert.equal(
        estSessionEchecsAuDe({ ...tiree, etape: { ...etape, ecartees } }),
        true,
        JSON.stringify(ecartees),
      );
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
      { ...tiree, etape: { ...etape, ecartees: ['reine'] } },
      { ...tiree, etape: { ...etape, ecartees: ['tour', 'reine'] } },
      { ...tiree, etape: { ...etape, ecartees: 'tour' } },
      { ...tiree, etape: { ...etape, ecartees: null } },
      { ...tiree, etape: { ...etape, ecartees: ['tour', 'tour'] } },
      { ...tiree, etape: { ...etape, ecartees: ['cavalier'] } },
      { ...tiree, etape: { ...etape, piece: null, lanceA: null, ecartees: ['tour'] } },
      { ...tiree, etape: { ...etape, piece: null, lanceA: null, coupJoueA: 'tout à l’heure' } },
      { ...tiree, etape: { ...etape, piece: null, lanceA: null, coupJoueA: null } },
      { ...tiree, etape: { ...etape, coupJoueA: DEBUT } },
      { ...tiree, etape: { phase: 'fin', issue: { comment: 'victoire', gagnant: 3 } } },
      { ...tiree, etape: { phase: 'fin', issue: { comment: 'mat', gagnant: 0 } } },
      { ...tiree, etape: { phase: 'pause' } },
    ];
    for (const valeur of abimees) {
      assert.equal(estSessionEchecsAuDe(valeur), false, JSON.stringify(valeur));
    }
  });
});
