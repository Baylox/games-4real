import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, mulberry32, pourChaqueGraine } from '../domaine/aides-test';
import {
  ACCUSATIONS_RACONTEES,
  accuserTous,
  ALICE,
  avecLesContrats,
  BRUNO,
  CHLOE,
  DAVID,
  demarrer,
  distribuer,
  jouerLesPlis,
  mancheRacontee,
  partieFinie,
  PLIS_RACONTES,
  toutReveler,
} from './aides-test';
import {
  accusationsPossibles,
  accuser,
  annulerDernierPli,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  contratDe,
  corrigerPli,
  mancheEnCours,
  manchesTerminees,
  noterPli,
  ordreDeJeu,
  ouvrirLesAccusations,
  rejouer,
  suite,
  verdictSuivant,
} from './session';

const alea = mulberry32(3);

describe('la donne et les contrats', () => {
  it('commence par la donne, un premier joueur tiré au hasard', () => {
    const premiers = new Set<number>();
    pourChaqueGraine((_, graine) => {
      const session = demarrer({}, graine);
      assert.deepEqual(session.etape, { phase: 'donne' });
      assert.equal(session.manches.length, 1);
      premiers.add(mancheEnCours(session).premier);
    });
    assert.deepEqual([...premiers].sort(), [0, 1, 2, 3]);
  });

  it('passe le téléphone dans l’ordre du jeu, à partir du premier joueur', () => {
    let session = avecLesContrats(demarrer(), ['double', 'genereux', 'discret', 'dernier'], CHLOE);
    assert.deepEqual(ordreDeJeu(session), [CHLOE, DAVID, ALICE, BRUNO]);
    session = commencerLaManche(session);
    const passages: number[] = [];
    while (session.etape.phase === 'choix') {
      const { joueur } = session.etape;
      passages.push(joueur);
      session = choisirContrat(session, mancheEnCours(session).offres[joueur][1]);
    }
    assert.deepEqual(passages, [CHLOE, DAVID, ALICE, BRUNO]);
    assert.deepEqual(session.etape, { phase: 'annonces' });
    assert.deepEqual(mancheEnCours(session).contrats, ['jumeau', 'jumeau', 'jumeau', 'jumeau']);
  });

  it('refuse un contrat qui n’a pas été proposé', () => {
    const session = commencerLaManche(avecLesContrats(demarrer()));
    assert.throws(() => choisirContrat(session, 'suiveur'), erreurDeCode('CHOIX_INVALIDE'));
  });

  it('laisse chacun relire son contrat une fois choisi, pas avant', () => {
    assert.equal(contratDe(commencerLaManche(avecLesContrats(demarrer())), ALICE), null);
    assert.equal(contratDe(distribuer(), ALICE), 'double');
    assert.equal(contratDe(distribuer(), DAVID), 'dernier');
  });
});

describe('les plis', () => {
  it('se notent un par un, puis le compte s’affiche au sixième', () => {
    let session = commencerLesPlis(distribuer());
    PLIS_RACONTES.forEach((gagnant, rang) => {
      assert.equal(session.etape.phase, 'plis', String(rang));
      session = noterPli(session, gagnant);
    });
    assert.deepEqual(mancheEnCours(session).plis, PLIS_RACONTES);
    assert.deepEqual(session.etape, { phase: 'compte' });
  });

  it('refuse un joueur inconnu', () => {
    const session = commencerLesPlis(distribuer());
    assert.throws(() => noterPli(session, 4), erreurDeCode('CHOIX_INVALIDE'));
  });

  it('annule le dernier pli, même après le sixième, et ne fait rien sans pli', () => {
    const debut = commencerLesPlis(distribuer());
    assert.equal(annulerDernierPli(debut), debut);
    assert.deepEqual(mancheEnCours(annulerDernierPli(noterPli(debut, BRUNO))).plis, []);

    const annule = annulerDernierPli(jouerLesPlis());
    assert.deepEqual(annule.etape, { phase: 'plis' });
    assert.deepEqual(mancheEnCours(annule).plis, PLIS_RACONTES.slice(0, 5));
  });

  it('corrige n’importe quel pli avant les accusations', () => {
    const corrige = corrigerPli(jouerLesPlis(), 2, BRUNO);
    assert.deepEqual(mancheEnCours(corrige).plis, [ALICE, ALICE, BRUNO, CHLOE, BRUNO, DAVID]);
    assert.deepEqual(corrige.etape, { phase: 'compte' });
    assert.throws(() => corrigerPli(corrige, 6, BRUNO), erreurDeCode('CHOIX_INVALIDE'));
    assert.throws(() => corrigerPli(corrige, 0, 9), erreurDeCode('CHOIX_INVALIDE'));
    assert.throws(
      () => corrigerPli(confirmerLeCompte(corrige), 0, BRUNO),
      erreurDeCode('PHASE_INCORRECTE'),
    );
  });
});

describe('les accusations', () => {
  const debut = ouvrirLesAccusations(confirmerLeCompte(jouerLesPlis()));

  it('suivent le débat, dans l’ordre du jeu', () => {
    assert.deepEqual(confirmerLeCompte(jouerLesPlis()).etape, { phase: 'debat' });
    assert.deepEqual(debut.etape, { phase: 'accusation', joueur: ALICE });
    assert.deepEqual(accuser(debut, DAVID, 'dernier').etape, {
      phase: 'accusation',
      joueur: BRUNO,
    });
  });

  it('ne visent ni soi-même, ni un contrat que les plis démentent', () => {
    assert.deepEqual(accusationsPossibles(debut, DAVID), [
      'paire',
      'gourmand',
      'dernier',
      'genereux',
      'jumeau',
    ]);
    assert.throws(() => accuser(debut, ALICE, 'double'), erreurDeCode('CHOIX_INVALIDE'));
    assert.throws(() => accuser(debut, DAVID, 'discret'), erreurDeCode('CHOIX_INVALIDE'));
    assert.throws(() => accuser(debut, 7, 'discret'), erreurDeCode('CHOIX_INVALIDE'));
  });

  it('se gardent toutes, puis les verdicts tombent un par un jusqu’au bilan', () => {
    let session = accuserTous();
    assert.deepEqual(mancheEnCours(session).accusations, ACCUSATIONS_RACONTEES);
    const reveles: number[] = [];
    while (session.etape.phase === 'revelation') {
      reveles.push(session.etape.joueur);
      session = verdictSuivant(session);
    }
    assert.deepEqual(reveles, [ALICE, BRUNO, CHLOE, DAVID]);
    assert.deepEqual(session.etape, { phase: 'bilan' });
  });
});

describe('la suite de la partie', () => {
  it('la manche ne compte comme terminée qu’au bilan', () => {
    assert.equal(manchesTerminees(accuserTous()).length, 0);
    assert.equal(manchesTerminees(toutReveler()).length, 1);
    assert.equal(manchesTerminees(suite(toutReveler(), alea)).length, 1);
  });

  it('une nouvelle manche commence par le voisin, avec de nouveaux contrats', () => {
    const session = suite(mancheRacontee(), alea);
    assert.deepEqual(session.etape, { phase: 'donne' });
    assert.equal(session.manches.length, 2);
    assert.equal(mancheEnCours(session).premier, BRUNO);
    assert.deepEqual(mancheEnCours(session).contrats, [null, null, null, null]);
    assert.deepEqual(mancheEnCours(session).plis, []);
  });

  it('continue tant que la tête est partagée, et finit quand un joueur est seul devant', () => {
    const exAequo = suite(mancheRacontee(suite(mancheRacontee(), alea)), alea);
    assert.deepEqual(exAequo.etape, { phase: 'donne' });
    assert.equal(exAequo.manches.length, 3);
    assert.deepEqual(partieFinie().etape, { phase: 'fin' });
    assert.equal(partieFinie().manches.length, 2);
  });

  it('s’arrête à la sixième manche, même à égalité', () => {
    let session = demarrer();
    for (let manche = 1; manche <= 6; manche += 1) {
      assert.equal(session.etape.phase, 'donne', String(manche));
      session = suite(mancheRacontee(session), alea);
    }
    assert.deepEqual(session.etape, { phase: 'fin' });
  });

  it('rejouer repart de zéro avec les mêmes joueurs', () => {
    const session = rejouer(partieFinie(), alea);
    assert.deepEqual(session.configuration, partieFinie().configuration);
    assert.equal(session.manches.length, 1);
    assert.deepEqual(session.etape, { phase: 'donne' });
  });
});

describe('les gestes hors de propos', () => {
  it('sont refusés', () => {
    const donne = demarrer();
    const refus = [
      () => choisirContrat(donne, 'double'),
      () => commencerLesPlis(donne),
      () => noterPli(donne, ALICE),
      () => annulerDernierPli(donne),
      () => confirmerLeCompte(donne),
      () => ouvrirLesAccusations(donne),
      () => accuser(donne, BRUNO, 'discret'),
      () => verdictSuivant(donne),
      () => suite(donne, alea),
      () => rejouer(donne, alea),
      () => commencerLaManche(distribuer()),
    ];
    for (const geste of refus) {
      assert.throws(geste, erreurDeCode('PHASE_INCORRECTE'));
    }
  });
});
