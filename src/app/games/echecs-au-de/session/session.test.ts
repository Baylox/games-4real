import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode } from '../domaine/aides-test';
import { auTourDeBruno, cavalierTire, DEBUT, demarrer, HASARD, PLUS_TARD } from './aides-test';
import { resultatDeLaPartie } from './lecture';
import { coupJoue, declarerFin, demarrerSession, lancerLeDe, relancer, revanche } from './session';

describe('une partie d’Échecs au dé', () => {
  it('commence avec les blancs au trait, sans pièce tirée ni tour joué', () => {
    const session = demarrer();

    assert.equal(session.tours, 0);
    assert.deepEqual(session.etape, { phase: 'tour', joueur: 0, piece: null, lanceA: null });
  });

  it('refuse une configuration invalide', () => {
    assert.throws(() => demarrerSession({ prenoms: ['Léa', 'Léa'] }), erreurDeCode('MEME_JOUEUR'));
  });

  it('tire la pièce au lancer du dé, d’après le hasard injecté', () => {
    assert.deepEqual(cavalierTire().etape, {
      phase: 'tour',
      joueur: 0,
      piece: 'cavalier',
      lanceA: DEBUT,
    });
    assert.equal(lancerLeDe(demarrer(), HASARD.roi, DEBUT).etape.phase, 'tour');
    assert.deepEqual(
      (lancerLeDe(demarrer(), HASARD.roi, DEBUT).etape as { piece: unknown }).piece,
      'roi',
    );
  });

  it('ne relance pas le dé pendant le même tour', () => {
    const session = cavalierTire();

    assert.equal(lancerLeDe(session, HASARD.dame, DEBUT + PLUS_TARD), session);
  });

  it('« Coup joué » passe le trait à l’adversaire et compte un tour', () => {
    const session = auTourDeBruno();

    assert.equal(session.tours, 1);
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: 1,
      piece: null,
      lanceA: null,
      coupJoueA: DEBUT + PLUS_TARD,
    });
  });

  it('« Relancer » tire une autre pièce pour le même joueur, sans compter de tour', () => {
    const papi = lancerLeDe(auTourDeBruno(), HASARD.tour, DEBUT + 10_000);
    const session = relancer(papi, HASARD.tour, DEBUT + 10_000 + PLUS_TARD);

    assert.equal(session.tours, 1);
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: 1,
      piece: 'fou',
      lanceA: DEBUT + 10_000 + PLUS_TARD,
      ecartees: ['tour'],
    });
  });

  it('« Relancer » se répète autant qu’il le faut, puis « Coup joué » finit le tour', () => {
    const tour = lancerLeDe(demarrer(), HASARD.tour, DEBUT);
    const fou = relancer(tour, HASARD.fou, DEBUT + PLUS_TARD);
    const roi = relancer(fou, HASARD.roi, DEBUT + 2 * PLUS_TARD);
    const session = coupJoue(roi, DEBUT + 3 * PLUS_TARD);

    assert.equal((fou.etape as { piece: unknown }).piece, 'fou');
    assert.equal((roi.etape as { piece: unknown }).piece, 'roi');
    assert.equal(session.tours, 1);
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: 1,
      piece: null,
      lanceA: null,
      coupJoueA: DEBUT + 3 * PLUS_TARD,
    });
  });

  it('« Relancer » ne redonne jamais une pièce déjà écartée ce tour-ci, quel que soit le hasard', () => {
    const tour = lancerLeDe(demarrer(), HASARD.tour, DEBUT);
    const fou = relancer(tour, HASARD.tour, DEBUT + PLUS_TARD);

    assert.equal((fou.etape as { piece: unknown }).piece, 'fou');
    for (const valeur of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.999_999]) {
      const piece = (relancer(fou, () => valeur, DEBUT + 2 * PLUS_TARD).etape as { piece: unknown })
        .piece;
      assert.notEqual(piece, 'tour', String(valeur));
      assert.notEqual(piece, 'fou', String(valeur));
    }
  });

  it('garde les pièces écartées ce tour-ci, et les oublie à « Coup joué »', () => {
    const tour = lancerLeDe(demarrer(), HASARD.tour, DEBUT);
    const fou = relancer(tour, HASARD.tour, DEBUT + PLUS_TARD);
    const dame = relancer(fou, HASARD.tour, DEBUT + 2 * PLUS_TARD);
    const papi = coupJoue(dame, DEBUT + 3 * PLUS_TARD);

    assert.deepEqual(fou.etape, {
      phase: 'tour',
      joueur: 0,
      piece: 'fou',
      lanceA: DEBUT + PLUS_TARD,
      ecartees: ['tour'],
    });
    assert.equal((dame.etape as { piece: unknown }).piece, 'dame');
    assert.deepEqual((dame.etape as { ecartees: unknown }).ecartees, ['tour', 'fou']);
    assert.deepEqual(papi.etape, {
      phase: 'tour',
      joueur: 1,
      piece: null,
      lanceA: null,
      coupJoueA: DEBUT + 3 * PLUS_TARD,
    });
  });

  it('après « Coup joué », l’adversaire peut de nouveau tirer n’importe quelle pièce', () => {
    const tour = lancerLeDe(demarrer(), HASARD.tour, DEBUT);
    const fou = relancer(tour, HASARD.tour, DEBUT + PLUS_TARD);
    const papi = coupJoue(fou, DEBUT + 2 * PLUS_TARD);

    assert.equal(
      (lancerLeDe(papi, HASARD.tour, DEBUT + 3 * PLUS_TARD).etape as { piece: unknown }).piece,
      'tour',
    );
    assert.equal(
      (lancerLeDe(papi, HASARD.fou, DEBUT + 3 * PLUS_TARD).etape as { piece: unknown }).piece,
      'fou',
    );
    const papiTour = lancerLeDe(papi, HASARD.tour, DEBUT + 3 * PLUS_TARD);
    assert.equal(
      (relancer(papiTour, HASARD.fou, DEBUT + 4 * PLUS_TARD).etape as { piece: unknown }).piece,
      'fou',
    );
  });

  it('cinq pièces écartées : la relance donne d’office la sixième ; après elle, plus de relance', () => {
    let session = lancerLeDe(demarrer(), HASARD.pion, DEBUT);
    for (let i = 1; i <= 5; i += 1) {
      session = relancer(session, HASARD.pion, DEBUT + i * PLUS_TARD);
    }

    assert.equal((session.etape as { piece: unknown }).piece, 'roi');
    assert.equal(relancer(session, HASARD.pion, DEBUT + 6 * PLUS_TARD), session);
  });

  it('relance une partie enregistrée avant les pièces écartées, sans la liste', () => {
    const tour = lancerLeDe(demarrer(), HASARD.tour, DEBUT);
    const session = relancer(tour, HASARD.tour, DEBUT + PLUS_TARD);

    assert.equal('ecartees' in tour.etape, false);
    assert.deepEqual((session.etape as { ecartees: unknown }).ecartees, ['tour']);
  });

  it('ne relance pas sans pièce tirée, ni une fois la partie finie', () => {
    const session = demarrer();
    const finie = declarerFin(cavalierTire(), { comment: 'nulle' });

    assert.equal(relancer(session, HASARD.pion, DEBUT), session);
    assert.equal(relancer(finie, HASARD.pion, DEBUT + PLUS_TARD), finie);
  });

  it('ne laisse pas finir son tour sans avoir lancé le dé', () => {
    const session = demarrer();

    assert.equal(coupJoue(session, DEBUT), session);
    assert.equal(relancer(session, HASARD.dame, DEBUT), session);
  });

  it('ignore « Coup joué » et « Relancer » moins d’une demi-seconde après le lancer', () => {
    const session = cavalierTire();

    assert.equal(coupJoue(session, DEBUT + 499), session);
    assert.equal(relancer(session, HASARD.dame, DEBUT + 100), session);
    assert.notEqual(coupJoue(session, DEBUT + 500), session);
  });

  it('ignore « Lancer le dé » moins d’une demi-seconde après « Coup joué » : le dé de Bruno ne tombe pas tout seul', () => {
    const papi = coupJoue(cavalierTire(), DEBUT + PLUS_TARD);

    assert.equal(lancerLeDe(papi, HASARD.dame, DEBUT + PLUS_TARD + 100), papi);
    assert.equal(lancerLeDe(papi, HASARD.dame, DEBUT + PLUS_TARD + 499), papi);
    assert.deepEqual(lancerLeDe(papi, HASARD.dame, DEBUT + PLUS_TARD + 500).etape, {
      phase: 'tour',
      joueur: 1,
      piece: 'dame',
      lanceA: DEBUT + PLUS_TARD + 500,
    });
  });

  it('ne bloque pas le premier lancer de la partie, ni un lancer si l’horloge a reculé', () => {
    assert.equal(lancerLeDe(demarrer(), HASARD.roi, DEBUT).etape.phase, 'tour');
    const papi = coupJoue(cavalierTire(), DEBUT + PLUS_TARD);

    assert.notEqual(lancerLeDe(papi, HASARD.roi, DEBUT), papi);
  });

  it('ignore « Coup joué » moins d’une demi-seconde après une relance : la pièce relancée se voit', () => {
    const relancee = relancer(cavalierTire(), HASARD.dame, DEBUT + PLUS_TARD);

    assert.equal(coupJoue(relancee, DEBUT + PLUS_TARD + 200), relancee);
    assert.equal(relancer(relancee, HASARD.pion, DEBUT + PLUS_TARD + 200), relancee);
  });

  it('finit sur une victoire : 3 points au gagnant, rien au perdant', () => {
    const session = declarerFin(auTourDeBruno(), { comment: 'victoire', gagnant: 1 });
    const resultat = resultatDeLaPartie(session);

    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'victoire', gagnant: 1 } });
    assert.deepEqual(resultat.gagnant, { id: 1, prenom: 'Bruno' });
    assert.deepEqual(
      resultat.joueurs.map(({ prenom, camp, points }) => [prenom, camp, points]),
      [
        ['Léa', 'blancs', 0],
        ['Bruno', 'noirs', 3],
      ],
    );
    assert.equal(resultat.tours, 1);
  });

  it('finit sur une nulle : aucun point', () => {
    const resultat = resultatDeLaPartie(declarerFin(cavalierTire(), { comment: 'nulle' }));

    assert.equal(resultat.gagnant, null);
    assert.deepEqual(
      resultat.joueurs.map(({ points }) => points),
      [0, 0],
    );
  });

  it('ne finit pas deux fois, et plus rien ne se joue une fois la partie finie', () => {
    const finie = declarerFin(demarrer(), { comment: 'nulle' });

    assert.throws(
      () => declarerFin(finie, { comment: 'victoire', gagnant: 0 }),
      erreurDeCode('PHASE_INCORRECTE'),
    );
    assert.equal(lancerLeDe(finie, HASARD.pion, DEBUT), finie);
    assert.equal(coupJoue(finie, DEBUT + PLUS_TARD), finie);
  });

  it('« Revanche » : les mêmes joueurs, couleurs inversées, une partie neuve', () => {
    const session = revanche(declarerFin(auTourDeBruno(), { comment: 'victoire', gagnant: 1 }));

    assert.deepEqual(session.configuration.prenoms, ['Bruno', 'Léa']);
    assert.equal(session.tours, 0);
    assert.deepEqual(session.etape, { phase: 'tour', joueur: 0, piece: null, lanceA: null });
  });

  it('pas de revanche avant la fin', () => {
    assert.throws(() => revanche(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
  });
});
