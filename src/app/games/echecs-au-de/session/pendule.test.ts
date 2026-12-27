import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode } from '../domaine/aides-test';
import {
  a,
  cavalierTire,
  DEBUT,
  demarrer,
  demarrerAvecPendule,
  HASARD,
  MINUTE,
  penduleLancee,
  PLUS_TARD,
} from './aides-test';
import { resultatDeLaPartie } from './lecture';
import {
  commencer,
  constaterChute,
  coupJoue,
  declarerFin,
  interrompre,
  lancerLeDe,
  mettreEnPause,
  relancer,
  reprendre,
  restantsA,
  revanche,
} from './session';

describe('une partie d’Échecs au dé avec la pendule', () => {
  it('sans la pendule, rien ne change : pas de temps, le dé se lance aussitôt', () => {
    const session = demarrer();

    assert.equal('restants' in session, false);
    assert.equal(restantsA(session, a(10_000)), null);
    assert.equal(lancerLeDe(session, HASARD.roi, DEBUT).etape.phase, 'tour');
    const tire = cavalierTire();
    assert.equal(mettreEnPause(tire, a(10_000)), tire);
  });

  it('attend « Commencer », avec le temps de chacun ; rien ne se joue avant', () => {
    const session = demarrerAvecPendule({ minutes: [15, 5] });

    assert.deepEqual(session.etape, { phase: 'pret' });
    assert.deepEqual(session.restants, [15 * MINUTE, 5 * MINUTE]);
    assert.deepEqual(restantsA(session, a(60_000)), [15 * MINUTE, 5 * MINUTE]);
    assert.equal(lancerLeDe(session, HASARD.roi, a(0)), session);
    assert.equal(coupJoue(session, a(0)), session);
  });

  it('« Commencer » lance le temps des blancs, avant le premier lancer', () => {
    const session = penduleLancee();

    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: 0,
      piece: null,
      lanceA: null,
      debut: a(0),
    });
    assert.deepEqual(restantsA(session, a(1_000)), [5 * MINUTE - 1_000, 5 * MINUTE]);
    assert.throws(() => commencer(session, a(2_000)), erreurDeCode('PHASE_INCORRECTE'));
  });

  it('le temps s’écoule pendant le lancer et les relances : « Relancer » n’arrête rien', () => {
    const tire = lancerLeDe(penduleLancee(), HASARD.tour, a(10_000));
    const relance = relancer(tire, HASARD.tour, a(20_000));

    assert.equal((relance.etape as { piece: unknown }).piece, 'fou');
    assert.deepEqual((relance.etape as { debut: unknown }).debut, a(0));
    assert.deepEqual(relance.restants, [5 * MINUTE, 5 * MINUTE]);
    assert.deepEqual(restantsA(relance, a(30_000)), [5 * MINUTE - 30_000, 5 * MINUTE]);
  });

  it('« Coup joué » arrête le temps du joueur, ajoute l’ajout et lance celui de l’adversaire', () => {
    const tire = lancerLeDe(penduleLancee({ ajout: 2 }), HASARD.cavalier, a(1_000));
    const session = coupJoue(tire, a(31_000));

    assert.deepEqual(session.restants, [5 * MINUTE - 31_000 + 2_000, 5 * MINUTE]);
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: 1,
      piece: null,
      lanceA: null,
      coupJoueA: DEBUT + 31_000,
      debut: a(31_000),
    });
    assert.deepEqual(restantsA(session, a(41_000)), [5 * MINUTE - 29_000, 5 * MINUTE - 10_000]);
  });

  it('la pause gèle les deux temps et garde le dé du tour ; « Reprendre » relance le même temps', () => {
    const tire = lancerLeDe(penduleLancee(), HASARD.tour, a(1_000));
    const relance = relancer(tire, HASARD.tour, a(5_000));
    const pause = mettreEnPause(relance, a(10_000));

    assert.deepEqual(pause.restants, [5 * MINUTE - 10_000, 5 * MINUTE]);
    assert.deepEqual(pause.etape, {
      phase: 'pause',
      joueur: 0,
      piece: 'fou',
      lanceA: DEBUT + 5_000,
      ecartees: ['tour'],
      apresRechargement: false,
    });
    assert.deepEqual(restantsA(pause, a(100_000)), [5 * MINUTE - 10_000, 5 * MINUTE]);
    assert.equal(coupJoue(pause, a(100_000)), pause);
    assert.equal(relancer(pause, HASARD.dame, a(100_000)), pause);
    assert.equal(constaterChute(pause, a(10 * MINUTE)), pause);

    const reprise = reprendre(pause, a(100_000));
    assert.deepEqual(reprise.etape, {
      phase: 'tour',
      joueur: 0,
      piece: 'fou',
      lanceA: DEBUT + 5_000,
      ecartees: ['tour'],
      debut: a(100_000),
    });
    assert.deepEqual(restantsA(reprise, a(105_000)), [5 * MINUTE - 15_000, 5 * MINUTE]);
    assert.throws(() => reprendre(reprise, a(106_000)), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(
      () => mettreEnPause(demarrerAvecPendule(), a(0)),
      erreurDeCode('PHASE_INCORRECTE'),
    );
  });

  it('le temps tombé fait gagner l’adversaire, sans rien à déclarer : 3 points, une seule fin', () => {
    const session = penduleLancee();

    assert.equal(constaterChute(session, a(5 * MINUTE - 1)), session);
    const finie = constaterChute(session, a(5 * MINUTE));
    assert.deepEqual(finie.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: 1 } });
    assert.deepEqual(finie.restants, [0, 5 * MINUTE]);
    assert.equal(constaterChute(finie, a(6 * MINUTE)), finie);

    const resultat = resultatDeLaPartie(finie);
    assert.equal(resultat.comment, 'temps');
    assert.deepEqual(resultat.gagnant, { id: 1, prenom: 'Bruno' });
    assert.deepEqual(
      resultat.joueurs.map(({ points, restant }) => [points, restant]),
      [
        [0, 0],
        [3, 5 * MINUTE],
      ],
    );
  });

  it('un geste après la chute du temps constate la défaite, sans ajout', () => {
    const tire = lancerLeDe(penduleLancee({ ajout: 5 }), HASARD.cavalier, a(1_000));

    for (const apres of [
      coupJoue(tire, a(5 * MINUTE + 1)),
      relancer(tire, HASARD.dame, a(5 * MINUTE + 1)),
      lancerLeDe(penduleLancee(), HASARD.dame, a(5 * MINUTE)),
      mettreEnPause(tire, a(5 * MINUTE)),
    ]) {
      assert.deepEqual(apres.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: 1 } });
      assert.deepEqual(apres.restants, [0, 5 * MINUTE]);
    }
  });

  it('après un rechargement, le temps écoulé est décompté à l’heure murale, puis la partie est en pause', () => {
    const tire = lancerLeDe(penduleLancee(), HASARD.cavalier, a(1_000));
    const session = interrompre(tire, DEBUT + 60_000);

    assert.deepEqual(session.restants, [4 * MINUTE, 5 * MINUTE]);
    assert.deepEqual(session.etape, {
      phase: 'pause',
      joueur: 0,
      piece: 'cavalier',
      lanceA: DEBUT + 1_000,
      apresRechargement: true,
    });
    assert.equal(interrompre(session, DEBUT + 120_000), session);
    const sansPendule = cavalierTire();
    assert.equal(interrompre(sansPendule, DEBUT + 10 * MINUTE), sansPendule);
  });

  it('après un rechargement, un temps tombé entre-temps fait perdre, une seule fois', () => {
    const finie = interrompre(penduleLancee(), DEBUT + 6 * MINUTE);

    assert.deepEqual(finie.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: 1 } });
    assert.deepEqual(finie.restants, [0, 5 * MINUTE]);
    assert.equal(interrompre(finie, DEBUT + 7 * MINUTE), finie);
  });

  it('après un rechargement pile à la fin du temps, la partie est perdue au temps, une seule fois', () => {
    const finie = interrompre(penduleLancee(), DEBUT + 5 * MINUTE);

    assert.deepEqual(finie.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: 1 } });
    assert.deepEqual(finie.restants, [0, 5 * MINUTE]);
    assert.equal(interrompre(finie, DEBUT + 6 * MINUTE), finie);
  });

  it('après un rechargement, la pause garde les pièces déjà écartées du tour', () => {
    const relance = relancer(
      lancerLeDe(penduleLancee(), HASARD.tour, a(1_000)),
      HASARD.fou,
      a(1_000 + PLUS_TARD),
    );
    const ecartees = relance.etape.phase === 'tour' ? relance.etape.ecartees : undefined;
    const session = interrompre(relance, DEBUT + 60_000);

    assert.deepEqual(ecartees, ['tour']);
    assert.equal(session.etape.phase, 'pause');
    assert.deepEqual(
      session.etape.phase === 'pause' ? session.etape.ecartees : undefined,
      ecartees,
    );
  });

  it('« Fin de partie » arrête les temps : pendant un tour, à l’heure du geste ; en pause, tels quels', () => {
    const pendantLeTour = declarerFin(penduleLancee(), { comment: 'nulle' }, a(20_000));
    const enPause = declarerFin(mettreEnPause(penduleLancee(), a(10_000)), {
      comment: 'victoire',
      gagnant: 0,
    });

    assert.deepEqual(pendantLeTour.restants, [5 * MINUTE - 20_000, 5 * MINUTE]);
    assert.deepEqual(enPause.restants, [5 * MINUTE - 10_000, 5 * MINUTE]);
    assert.equal(resultatDeLaPartie(enPause).comment, 'victoire');
  });

  it('« Revanche » : couleurs inversées, chacun garde son temps, la pendule attend « Commencer »', () => {
    const finie = constaterChute(penduleLancee({ minutes: [15, 5], ajout: 2 }), a(15 * MINUTE));
    const session = revanche(finie);

    assert.deepEqual(session.configuration, {
      prenoms: ['Bruno', 'Léa'],
      avecPendule: true,
      minutes: [5, 15],
      ajout: 2,
    });
    assert.deepEqual(session.restants, [5 * MINUTE, 15 * MINUTE]);
    assert.deepEqual(session.etape, { phase: 'pret' });
    assert.equal(session.tours, 0);
  });

  it('une partie sans la pendule ne garde ni temps ni pause, même avec des temps prêts', () => {
    const session = demarrer({ avecPendule: false, minutes: [15, 5], ajout: 2 });
    const tire = lancerLeDe(session, HASARD.cavalier, a(0));

    assert.equal('restants' in session, false);
    assert.equal('debut' in coupJoue(tire, a(PLUS_TARD)).etape, false);
    assert.equal(constaterChute(tire, a(60 * MINUTE)), tire);
    assert.equal(interrompre(tire, DEBUT + 60 * MINUTE), tire);
  });
});
