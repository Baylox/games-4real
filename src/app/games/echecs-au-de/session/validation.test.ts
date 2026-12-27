import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  a,
  auTourDeBruno,
  cavalierTire,
  demarrer,
  demarrerAvecPendule,
  MINUTE,
  penduleLancee,
} from './aides-test';
import { HASARD, PLUS_TARD, DEBUT } from './aides-test';
import {
  constaterChute,
  coupJoue,
  declarerFin,
  interrompre,
  lancerLeDe,
  mettreEnPause,
  relancer,
} from './session';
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

  describe('avec la pendule', () => {
    const tireeAvecPendule = (): Record<string, unknown> =>
      copie(relancer(lancerLeDe(penduleLancee(), HASARD.tour, a(1_000)), HASARD.tour, a(5_000)));

    it('reconnaît une partie avec la pendule à chaque étape, après un passage en JSON', () => {
      const tiree = lancerLeDe(penduleLancee(), HASARD.cavalier, a(1_000));
      for (const session of [
        demarrerAvecPendule(),
        penduleLancee(),
        tiree,
        coupJoue(tiree, a(10_000)),
        mettreEnPause(tiree, a(10_000)),
        interrompre(tiree, DEBUT + MINUTE),
        constaterChute(penduleLancee(), a(5 * MINUTE)),
        declarerFin(penduleLancee(), { comment: 'nulle' }, a(1_000)),
        demarrer({ avecPendule: false, minutes: [15, 5], ajout: 2 }),
      ]) {
        assert.equal(estSessionEchecsAuDe(copie(session)), true, JSON.stringify(session));
      }
    });

    it('écarte des temps incohérents', () => {
      const tiree = tireeAvecPendule();
      const configuration = tiree['configuration'] as Record<string, unknown>;
      const etape = tiree['etape'] as Record<string, unknown>;
      const sansRestants = Object.fromEntries(
        Object.entries(tiree).filter(([cle]) => cle !== 'restants'),
      );
      const abimees: unknown[] = [
        { ...tiree, restants: [-1, 5 * MINUTE] },
        { ...tiree, restants: [5 * MINUTE] },
        { ...tiree, restants: [5 * MINUTE, '5'] },
        { ...tiree, restants: [5 * MINUTE, Number.NaN] },
        sansRestants,
        { ...tiree, configuration: { ...configuration, minutes: [4, 5] } },
        { ...tiree, configuration: { ...configuration, minutes: [5] } },
        { ...tiree, configuration: { ...configuration, ajout: 3 } },
        { ...tiree, configuration: { ...configuration, ajout: undefined } },
        { ...tiree, configuration: { ...configuration, avecPendule: 'oui' } },
        { ...tiree, etape: { ...etape, debut: undefined } },
        { ...tiree, etape: { ...etape, debut: { murale: DEBUT } } },
        { ...tiree, etape: { ...etape, debut: DEBUT } },
        { ...tiree, etape: { ...etape, phase: 'pause', debut: undefined } },
        {
          ...tiree,
          etape: { ...etape, phase: 'pause', debut: undefined, apresRechargement: 'oui' },
        },
        {
          ...tiree,
          etape: { ...etape, phase: 'pause', debut: undefined, apresRechargement: true, joueur: 2 },
        },
      ];
      for (const valeur of abimees) {
        assert.equal(estSessionEchecsAuDe(valeur), false, JSON.stringify(valeur));
      }
    });

    it('écarte des temps restants qui ne sont pas deux durées finies', () => {
      const tiree = tireeAvecPendule();

      for (const restants of [
        [5 * MINUTE, 5 * MINUTE, 5 * MINUTE],
        [5 * MINUTE, null],
        [null, 5 * MINUTE],
        ['5', 5 * MINUTE],
        [5 * MINUTE, Number.POSITIVE_INFINITY],
        [Number.NEGATIVE_INFINITY, 5 * MINUTE],
        [],
      ]) {
        assert.equal(estSessionEchecsAuDe({ ...tiree, restants }), false, String(restants));
      }
    });

    it('écarte un début de tour sans heure murale valable, celle du décompte après un rechargement', () => {
      const tiree = tireeAvecPendule();
      const etape = tiree['etape'] as Record<string, unknown>;
      const monotone = 3_000;

      for (const murale of [undefined, null, '1700000000000', Number.POSITIVE_INFINITY]) {
        assert.equal(
          estSessionEchecsAuDe({ ...tiree, etape: { ...etape, debut: { murale, monotone } } }),
          false,
          String(murale),
        );
      }
    });

    it('écarte une pause qui garde l’heure de « Coup joué » : elle ne vaut que sans dé lancé', () => {
      const tiree = tireeAvecPendule();
      const etape = tiree['etape'] as Record<string, unknown>;
      const enPause = { ...etape, phase: 'pause', debut: undefined, apresRechargement: true };

      assert.equal(estSessionEchecsAuDe({ ...tiree, etape: enPause }), true);
      assert.equal(
        estSessionEchecsAuDe({ ...tiree, etape: { ...enPause, coupJoueA: DEBUT } }),
        false,
      );
    });

    it('écarte une fin au temps sans gagnant valable', () => {
      const tiree = tireeAvecPendule();

      assert.equal(
        estSessionEchecsAuDe({
          ...tiree,
          etape: { phase: 'fin', issue: { comment: 'temps', gagnant: 1 } },
        }),
        true,
      );
      for (const issue of [
        { comment: 'temps' },
        { comment: 'temps', gagnant: 3 },
        { comment: 'temps', gagnant: null },
        { comment: 'temps', gagnant: '1' },
      ]) {
        assert.equal(
          estSessionEchecsAuDe({ ...tiree, etape: { phase: 'fin', issue } }),
          false,
          JSON.stringify(issue),
        );
      }
    });

    it('écarte une pendule dans une partie sans la pendule', () => {
      const sans = copie(cavalierTire());
      const etape = sans['etape'] as Record<string, unknown>;
      const abimees: unknown[] = [
        { ...sans, restants: [5 * MINUTE, 5 * MINUTE] },
        { ...sans, etape: { phase: 'pret' } },
        { ...sans, etape: { ...etape, debut: a(0) } },
        { ...sans, etape: { ...etape, phase: 'pause', apresRechargement: false } },
        { ...sans, etape: { phase: 'fin', issue: { comment: 'temps', gagnant: 1 } } },
      ];
      for (const valeur of abimees) {
        assert.equal(estSessionEchecsAuDe(valeur), false, JSON.stringify(valeur));
      }
    });
  });
});
