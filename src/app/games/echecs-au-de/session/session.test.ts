import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode } from '../domaine/aides-test';
import { auTourDePapi, cavalierTire, DEBUT, demarrer, HASARD, PLUS_TARD } from './aides-test';
import { resultatDeLaPartie } from './lecture';
import {
  coupJoue,
  declarerFin,
  demarrerSession,
  lancerLeDe,
  pasJouable,
  revanche,
} from './session';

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
    const session = auTourDePapi();

    assert.equal(session.tours, 1);
    assert.deepEqual(session.etape, { phase: 'tour', joueur: 1, piece: null, lanceA: null });
  });

  it('« Je ne peux pas la jouer » passe aussi le trait à l’adversaire et compte un tour', () => {
    const papi = lancerLeDe(auTourDePapi(), HASARD.tour, DEBUT + 10_000);
    const session = pasJouable(papi, DEBUT + 10_000 + PLUS_TARD);

    assert.equal(session.tours, 2);
    assert.deepEqual(session.etape, { phase: 'tour', joueur: 0, piece: null, lanceA: null });
  });

  it('ne laisse pas finir son tour sans avoir lancé le dé', () => {
    const session = demarrer();

    assert.equal(coupJoue(session, DEBUT), session);
    assert.equal(pasJouable(session, DEBUT), session);
  });

  it('ignore « Coup joué » et « Je ne peux pas la jouer » moins d’une demi-seconde après le lancer', () => {
    const session = cavalierTire();

    assert.equal(coupJoue(session, DEBUT + 499), session);
    assert.equal(pasJouable(session, DEBUT + 100), session);
    assert.notEqual(coupJoue(session, DEBUT + 500), session);
  });

  it('finit sur une victoire : 3 points au gagnant, rien au perdant', () => {
    const session = declarerFin(auTourDePapi(), { comment: 'victoire', gagnant: 1 });
    const resultat = resultatDeLaPartie(session);

    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'victoire', gagnant: 1 } });
    assert.deepEqual(resultat.gagnant, { id: 1, prenom: 'Papi' });
    assert.deepEqual(
      resultat.joueurs.map(({ prenom, camp, points }) => [prenom, camp, points]),
      [
        ['Léa', 'blancs', 0],
        ['Papi', 'noirs', 3],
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
    const session = revanche(declarerFin(auTourDePapi(), { comment: 'victoire', gagnant: 1 }));

    assert.deepEqual(session.configuration.prenoms, ['Papi', 'Léa']);
    assert.equal(session.tours, 0);
    assert.deepEqual(session.etape, { phase: 'tour', joueur: 0, piece: null, lanceA: null });
  });

  it('pas de revanche avant la fin', () => {
    assert.throws(() => revanche(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
  });
});
