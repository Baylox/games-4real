import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AVEC_EMMA, AVEC_EMMA_ET_FARID, erreurDeCode } from '../domaine/aides-test';
import {
  apres,
  apresCoups,
  apresVotes,
  commencee,
  DEBUT,
  demarrer,
  enJugement,
  MINUTE,
  rolesLus,
} from './aides-test';
import {
  constaterChute,
  declarerFin,
  donnerLaParole,
  interroger,
  interrompre,
  joueurSuivant,
  mettreEnPause,
  passerAuVote,
  reprendre,
  reprendreLaPartie,
  rejouer,
  restantsA,
  reveler,
  toucher,
  voirRole,
  voter,
} from './session';
import { estSessionTaupe } from './validation';

const PHASE_INCORRECTE = erreurDeCode('PHASE_INCORRECTE');

describe('les rôles', () => {
  it('passe le téléphone aux quatre joueurs, dans l’ordre de jeu, sans les jurés', () => {
    let session = demarrer({ prenoms: AVEC_EMMA });
    assert.equal(session.taupe, 2);
    for (const joueur of [0, 1, 2, 3]) {
      assert.equal(session.etape.phase === 'roles' && session.etape.joueur, joueur);
      session = joueurSuivant(voirRole(session), DEBUT.murale + (joueur + 1) * 1_000);
    }
    assert.deepEqual(session.etape, { phase: 'pret' });
  });

  it('exige que chacun ait lu son rôle avant de passer le téléphone', () => {
    assert.throws(
      () => joueurSuivant(demarrer(), DEBUT.murale + 1_000),
      erreurDeCode('ROLE_PAS_LU'),
    );
  });

  it('ignore un double toucher sur « Joueur suivant »', () => {
    const lu = voirRole(demarrer());
    assert.equal(joueurSuivant(lu, DEBUT.murale + 100), lu);
  });

  it('relire son rôle ne change rien', () => {
    const lu = voirRole(demarrer());
    assert.equal(voirRole(lu), lu);
  });
});

describe('la pendule des camps', () => {
  it('donne 10 minutes à chaque camp et commence par les blancs', () => {
    const session = commencee();
    assert.deepEqual(session.restants, [10 * MINUTE, 10 * MINUTE]);
    assert.deepEqual(session.etape, { phase: 'tour', coup: 0, debut: DEBUT });
  });

  it('fait jouer les quatre joueurs à tour de rôle et compte le temps de chacun', () => {
    const session = apresCoups(5);
    assert.equal(session.etape.phase === 'tour' && session.etape.coup, 5);
    assert.deepEqual(session.restants, [10 * MINUTE - 30_000, 10 * MINUTE - 20_000]);
    assert.deepEqual(session.tempsPris, [20_000, 10_000, 10_000, 10_000]);
  });

  it('ignore le camp dont ce n’est pas le tour', () => {
    const session = commencee();
    assert.equal(toucher(session, 1, apres(1_000)), session);
  });

  it('envoie le camp en jugement quand son temps tombe', () => {
    const session = commencee({ minutes: 5 });
    assert.equal(constaterChute(session, apres(5 * MINUTE - 1)), session);
    const chute = constaterChute(session, apres(5 * MINUTE));
    assert.deepEqual(chute.etape, {
      phase: 'jugement',
      issue: { comment: 'temps', battu: 0 },
      coup: 0,
      debut: DEBUT.murale + 5 * MINUTE,
    });
    assert.deepEqual(chute.tempsPris, [5 * MINUTE, 0, 0, 0]);
  });

  it('juge aussi un temps tombé quand on touche sa moitié ou « Pause » trop tard', () => {
    const session = commencee({ minutes: 5 });
    assert.equal(toucher(session, 0, apres(6 * MINUTE)).etape.phase, 'jugement');
    assert.equal(mettreEnPause(session, apres(6 * MINUTE)).etape.phase, 'jugement');
  });

  it('se met en pause et repart sans perdre de temps', () => {
    const pause = mettreEnPause(apresCoups(1), apres(15_000));
    assert.deepEqual(pause.etape, { phase: 'pause', coup: 1, apresRechargement: false });
    assert.deepEqual(pause.tempsPris, [10_000, 5_000, 0, 0]);
    const reprise = reprendre(pause, apres(60_000));
    assert.deepEqual(restantsA(reprise, apres(61_000)), [
      10 * MINUTE - 10_000,
      10 * MINUTE - 6_000,
    ]);
  });

  it('revient en pause après un rechargement, le temps écoulé décompté à l’heure murale', () => {
    const session = interrompre(commencee(), DEBUT.murale + 30_000);
    assert.deepEqual(session.etape, { phase: 'pause', coup: 0, apresRechargement: true });
    assert.deepEqual(session.restants, [10 * MINUTE - 30_000, 10 * MINUTE]);
    assert.equal(
      interrompre(commencee(), DEBUT.murale + 11 * MINUTE).etape.phase,
      'jugement',
      'temps tombé pendant l’absence',
    );
    const pret = rolesLus();
    assert.equal(interrompre(pret, DEBUT.murale + 30_000), pret);
  });

  it('après un rechargement, compte le temps écoulé au joueur au trait, pas au premier blanc', () => {
    // Un coup de 10 secondes : c'est au deuxième joueur, qui réfléchit 25 secondes.
    const session = interrompre(apresCoups(1), DEBUT.murale + 35_000);
    assert.deepEqual(session.etape, { phase: 'pause', coup: 1, apresRechargement: true });
    assert.deepEqual(session.restants, [10 * MINUTE - 10_000, 10 * MINUTE - 25_000]);
    assert.deepEqual(session.tempsPris, [10_000, 25_000, 0, 0]);
  });

  it('après un rechargement, ne compte que le temps qui restait si la pendule est tombée', () => {
    // Trois coups de 10 secondes : c'est au quatrième joueur, et la page reste fermée 20 minutes.
    const session = interrompre(apresCoups(3), DEBUT.murale + 30_000 + 20 * MINUTE);
    assert.equal(session.etape.phase, 'jugement');
    assert.deepEqual(session.restants, [10 * MINUTE - 20_000, 0]);
    assert.deepEqual(session.tempsPris, [10_000, 10_000, 10_000, 10 * MINUTE - 10_000]);
  });
});

describe('les questions des jurés', () => {
  const avecJures = () => commencee({ prenoms: AVEC_EMMA_ET_FARID });

  it('arrête la pendule, donne la parole à un juré, puis reprend au même coup', () => {
    const attente = interroger(avecJures(), apres(5_000));
    assert.deepEqual(attente.etape, { phase: 'question', coup: 0, jure: null });
    assert.deepEqual(attente.restants, [10 * MINUTE - 5_000, 10 * MINUTE]);
    const parole = donnerLaParole(attente, 5);
    assert.deepEqual(parole.etape, { phase: 'question', coup: 0, jure: 5 });
    assert.deepEqual(parole.questions, [0, 1]);
    assert.equal(reprendre(parole, apres(50_000)).etape.phase, 'tour');
  });

  it('ne coûte rien si aucun juré ne prend la parole', () => {
    const session = reprendre(interroger(avecJures(), apres(5_000)), apres(6_000));
    assert.deepEqual(session.questions, [0, 0]);
  });

  it('accorde deux questions par juré', () => {
    let session = avecJures();
    for (let question = 0; question < 2; question += 1) {
      session = reprendre(donnerLaParole(interroger(session, DEBUT), 4), DEBUT);
    }
    const troisieme = interroger(session, DEBUT);
    assert.throws(() => donnerLaParole(troisieme, 4), erreurDeCode('PLUS_DE_QUESTION'));
    assert.deepEqual(donnerLaParole(troisieme, 5).questions, [2, 1]);
  });

  it('n’est ouverte qu’aux jurés', () => {
    assert.throws(
      () => donnerLaParole(interroger(avecJures(), DEBUT), 1),
      erreurDeCode('PAS_UN_JURE'),
    );
  });

  it('constate la chute du temps plutôt que d’ouvrir la question', () => {
    assert.equal(interroger(avecJures(), apres(11 * MINUTE)).etape.phase, 'jugement');
  });
});

describe('la fin de la partie d’échecs', () => {
  it('envoie le camp battu en jugement, où que soit la taupe', () => {
    for (const taupe of [0, 1, 2, 3]) {
      const session = enJugement(1, {}, taupe);
      assert.deepEqual(session.etape, {
        phase: 'jugement',
        issue: { comment: 'mat', battu: 0 },
        coup: 0,
        debut: DEBUT.murale + 60_000,
      });
    }
  });

  it('permet de reprendre une partie déclarée finie par erreur, mais pas un temps tombé', () => {
    assert.deepEqual(reprendreLaPartie(enJugement()).etape, {
      phase: 'pause',
      coup: 0,
      apresRechargement: false,
    });
    const nulle = declarerFin(commencee(), DEBUT, { comment: 'nulle' });
    assert.equal(reprendreLaPartie(nulle).etape.phase, 'pause');
    const chute = constaterChute(commencee(), apres(10 * MINUTE));
    assert.throws(() => reprendreLaPartie(chute), PHASE_INCORRECTE);
    assert.throws(() => reprendreLaPartie(apresVotes(enJugement(), [0, 0])), PHASE_INCORRECTE);
  });

  it('déclarée en cours de partie, garde le coup et le joueur au trait', () => {
    // Trois coups de 10 secondes : c'est au quatrième joueur, qui réfléchit 15 secondes.
    const enCours = apresCoups(3);
    const mat = declarerFin(enCours, apres(45_000), { comment: 'mat', gagnant: 0 });
    assert.deepEqual(mat.etape, {
      phase: 'jugement',
      issue: { comment: 'mat', battu: 1 },
      coup: 3,
      debut: DEBUT.murale + 45_000,
    });
    const nulle = declarerFin(enCours, apres(45_000), { comment: 'nulle' });
    assert.deepEqual(nulle.etape, {
      phase: 'depouillement',
      issue: { comment: 'nulle' },
      coup: 3,
      votes: [],
      arrivee: DEBUT.murale + 45_000,
    });
    for (const fin of [mat, nulle]) {
      assert.deepEqual(fin.tempsPris, [10_000, 10_000, 10_000, 15_000]);
      assert.deepEqual(fin.restants, [10 * MINUTE - 20_000, 10 * MINUTE - 25_000]);
      assert.deepEqual(reprendreLaPartie(fin).etape, {
        phase: 'pause',
        coup: 3,
        apresRechargement: false,
      });
    }
  });

  it('ne vote pas sur une nulle : il ne reste qu’à révéler', () => {
    const nulle = declarerFin(commencee(), apres(9_000), { comment: 'nulle' });
    assert.deepEqual(nulle.etape, {
      phase: 'depouillement',
      issue: { comment: 'nulle' },
      coup: 0,
      votes: [],
      arrivee: DEBUT.murale + 9_000,
    });
  });

  it('refuse de finir une partie pas commencée ou déjà jugée', () => {
    for (const session of [demarrer(), enJugement()]) {
      assert.throws(() => declarerFin(session, DEBUT, { comment: 'nulle' }), PHASE_INCORRECTE);
    }
  });
});

describe('le vote', () => {
  it('fait voter les vainqueurs puis les jurés, et attend « Révéler »', () => {
    const session = enJugement(1, { prenoms: AVEC_EMMA });
    const vote = passerAuVote(session, DEBUT.murale + 200_000);
    assert.equal(vote.etape.phase, 'vote');
    const fini = apresVotes(session, [2, 0, 0]);
    assert.equal(fini.etape.phase, 'depouillement');
    const fin = reveler(fini, DEBUT.murale + 300_000);
    assert.deepEqual(fin.etape, {
      phase: 'fin',
      issue: { comment: 'mat', battu: 0 },
      votes: [2, 0, 0],
      arrivee: DEBUT.murale + 300_000,
    });
  });

  it('n’accepte de voix que contre un des deux battus', () => {
    const vote = passerAuVote(enJugement(), DEBUT.murale + 200_000);
    assert.throws(() => voter(vote, 1, DEBUT.murale + 201_000), erreurDeCode('SUSPECT_INVALIDE'));
  });

  it('ignore les doubles touchers, du débat à la révélation', () => {
    const debat = enJugement();
    assert.equal(passerAuVote(debat, DEBUT.murale + 60_100), debat);
    const vote = passerAuVote(debat, DEBUT.murale + 200_000);
    assert.equal(voter(vote, 0, DEBUT.murale + 200_100), vote);
    const depouillement = apresVotes(debat, [0, 0]);
    assert.equal(reveler(depouillement, DEBUT.murale + 202_100), depouillement);
  });
});

describe('rejouer', () => {
  it('garde les places et tire une nouvelle taupe', () => {
    const fin = reveler(apresVotes(enJugement(), [0, 0]), DEBUT.murale + 300_000);
    assert.equal(
      rejouer(fin, () => 0, DEBUT.murale + 300_100),
      fin,
      'double toucher',
    );
    const suite = rejouer(fin, () => 0, DEBUT.murale + 301_000);
    assert.deepEqual(suite.configuration, fin.configuration);
    assert.equal(suite.taupe, 0);
    assert.equal(suite.etape.phase, 'roles');
  });
});

describe('la validation d’une session relue', () => {
  const parole = donnerLaParole(interroger(commencee({ prenoms: AVEC_EMMA }), DEBUT), 4);
  const etapes = {
    roles: demarrer(),
    pret: rolesLus(),
    tour: apresCoups(3),
    pause: mettreEnPause(commencee(), DEBUT),
    interrogation: interroger(commencee({ prenoms: AVEC_EMMA }), DEBUT),
    question: parole,
    jugement: enJugement(),
    vote: passerAuVote(enJugement(), DEBUT.murale + 200_000),
    depouillement: apresVotes(enJugement(), [0, 0]),
    nulle: declarerFin(commencee(), DEBUT, { comment: 'nulle' }),
    fin: reveler(apresVotes(enJugement(), [0, 0]), DEBUT.murale + 300_000),
  };

  it('relit chaque étape telle quelle', () => {
    for (const [nom, session] of Object.entries(etapes)) {
      assert.equal(estSessionTaupe(JSON.parse(JSON.stringify(session))), true, nom);
    }
  });

  it('écarte une session abîmée', () => {
    const abimees: unknown[] = [
      null,
      'texte',
      { ...etapes.pret, version: 0 },
      { ...etapes.pret, taupe: 4 },
      { ...etapes.pret, taupe: 1.5 },
      { ...etapes.pret, restants: [1] },
      { ...etapes.pret, restants: [1, -1] },
      { ...etapes.pret, tempsPris: [0, 0] },
      { ...etapes.pret, questions: [0] },
      { ...etapes.question, questions: [3] },
      { ...etapes.pret, configuration: { prenoms: ['Léa'], minutes: 10 } },
      { ...etapes.pret, etape: { phase: 'inconnue' } },
      { ...etapes.tour, etape: { ...etapes.tour.etape, coup: -1 } },
      { ...etapes.tour, etape: { ...etapes.tour.etape, debut: null } },
      { ...etapes.question, etape: { phase: 'question', coup: 0, jure: 2 } },
      { ...etapes.jugement, etape: { ...etapes.jugement.etape, issue: { comment: 'nulle' } } },
      { ...etapes.vote, etape: { ...etapes.vote.etape, votes: [1] } },
      { ...etapes.vote, etape: { ...etapes.vote.etape, votes: [0, 0] } },
      { ...etapes.fin, etape: { ...etapes.fin.etape, votes: [0] } },
      { ...etapes.roles, etape: { ...etapes.roles.etape, vu: 'oui' } },
      { ...etapes.roles, etape: { ...etapes.roles.etape, arrivee: null } },
      { ...etapes.pause, etape: { ...etapes.pause.etape, apresRechargement: 'non' } },
      { ...etapes.jugement, etape: { ...etapes.jugement.etape, debut: null } },
      { ...etapes.depouillement, etape: { ...etapes.depouillement.etape, coup: -1 } },
      { ...etapes.nulle, etape: { ...etapes.nulle.etape, votes: [0] } },
    ];
    for (const [rang, abimee] of abimees.entries()) {
      assert.equal(estSessionTaupe(abimee), false, `cas ${rang}`);
    }
  });
});
