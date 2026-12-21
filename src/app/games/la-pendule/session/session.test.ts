import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, figer } from '../domaine/aides-test';
import { apres, auTourDeBruno, commencee, DEBUT, demarrer, MINUTE } from './aides-test';
import {
  commencer,
  constaterChute,
  declarerFin,
  demarrerSession,
  interrompre,
  mettreEnPause,
  reprendre,
  restantsA,
  revanche,
  toucher,
} from './session';

const LEA = 0;
const PAPI = 1;

describe('début de partie', () => {
  it('donne à chacun son temps, et attend « Commencer »', () => {
    const session = demarrer();

    assert.deepEqual(session.restants, [15 * MINUTE, 5 * MINUTE]);
    assert.deepEqual(session.etape, { phase: 'pret' });
    assert.deepEqual(restantsA(session, apres(MINUTE)), [15 * MINUTE, 5 * MINUTE]);
  });

  it('refuse une configuration invalide, et garde sa propre copie', () => {
    assert.throws(
      () => demarrerSession(configuration({ prenoms: ['Léa'] })),
      erreurDeCode('DEUX_JOUEURS_ATTENDUS'),
    );
    const prenoms = ['Léa', 'Bruno'];
    const session = demarrerSession(configuration({ prenoms }));
    prenoms[0] = 'Tom';
    assert.deepEqual(session.configuration.prenoms, ['Léa', 'Bruno']);
  });

  it('« Commencer » : les blancs ont le trait, leur temps s’écoule', () => {
    const session = commencee();

    assert.deepEqual(session.etape, { phase: 'tour', joueur: LEA, debut: DEBUT });
    assert.deepEqual(restantsA(session, apres(3_000)), [15 * MINUTE - 3_000, 5 * MINUTE]);
    assert.throws(() => commencer(session, DEBUT), erreurDeCode('PHASE_INCORRECTE'));
  });
});

describe('le passage du tour', () => {
  it('arrête le temps de celui qui touche sa moitié et lance celui de l’autre', () => {
    const session = auTourDeBruno();

    assert.deepEqual(session.restants, [15 * MINUTE - 20_000, 5 * MINUTE]);
    assert.deepEqual(session.etape, { phase: 'tour', joueur: PAPI, debut: apres(20_000) });
    assert.deepEqual(restantsA(session, apres(30_000)), [
      15 * MINUTE - 20_000,
      5 * MINUTE - 10_000,
    ]);
  });

  it('ignore la moitié du joueur dont ce n’est pas le tour', () => {
    const session = commencee();

    assert.equal(toucher(session, PAPI, apres(5_000)), session);
  });

  it('ne rend pas le tour sur un double toucher : le second est ignoré', () => {
    const session = auTourDeBruno();

    assert.equal(toucher(session, LEA, apres(20_050)), session);
  });

  it('ignore toute moitié avant « Commencer », en pause et après la fin', () => {
    const pret = demarrer();
    const enPause = figer(mettreEnPause(commencee(), apres(1_000)));
    const finie = figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));

    for (const session of [pret, enPause, finie]) {
      assert.equal(toucher(session, LEA, apres(2_000)), session, session.etape.phase);
      assert.equal(toucher(session, PAPI, apres(2_000)), session, session.etape.phase);
    }
  });

  it('ajoute l’ajout réglé au temps de celui qui vient de jouer, au moment où il touche', () => {
    const session = auTourDeBruno({ ajout: 5 });

    assert.deepEqual(session.restants, [15 * MINUTE - 20_000 + 5_000, 5 * MINUTE]);
  });

  it('prend chaque coup en compte, même rapide', () => {
    let session = auTourDeBruno();
    session = figer(toucher(session, PAPI, apres(20_100)));
    session = figer(toucher(session, LEA, apres(20_200)));

    assert.deepEqual(session.etape, { phase: 'tour', joueur: PAPI, debut: apres(20_200) });
    assert.deepEqual(session.restants, [15 * MINUTE - 20_100, 5 * MINUTE - 100]);
  });
});

describe('la chute du temps', () => {
  it('fait perdre celui dont le temps tombe à zéro, comme Bruno dans l’exemple', () => {
    const session = auTourDeBruno();

    assert.equal(constaterChute(session, apres(20_000 + 5 * MINUTE - 1)), session);
    assert.deepEqual(constaterChute(session, apres(20_000 + 5 * MINUTE)), {
      ...session,
      restants: [15 * MINUTE - 20_000, 0],
      etape: { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } },
    });
  });

  it('ne laisse pas jouer un coup après la chute : toucher sa moitié trop tard fait perdre', () => {
    const session = figer(toucher(auTourDeBruno({ ajout: 5 }), PAPI, apres(20_000 + 6 * MINUTE)));

    assert.deepEqual(session.restants, [15 * MINUTE - 15_000, 0]);
    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } });
  });

  it('ne change rien hors du tour d’un joueur', () => {
    const pret = demarrer();
    assert.equal(constaterChute(pret, apres(60 * MINUTE)), pret);
  });
});

describe('la veille du téléphone', () => {
  // Téléphone en veille : l'horloge monotone s'arrête, l'heure murale continue.
  const enVeille = (millisecondes: number) => ({
    murale: DEBUT.murale + 20_000 + millisecondes,
    monotone: DEBUT.monotone + 20_000,
  });

  it('décompte le temps passé en veille, à l’heure murale', () => {
    const session = auTourDeBruno();

    assert.deepEqual(restantsA(session, enVeille(4 * MINUTE)), [15 * MINUTE - 20_000, 1 * MINUTE]);
  });

  it('constate la chute survenue pendant la veille', () => {
    const session = figer(constaterChute(auTourDeBruno(), enVeille(6 * MINUTE)));

    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } });
  });

  it('garde l’horloge monotone quand l’heure murale recule', () => {
    const recul = { murale: DEBUT.murale, monotone: DEBUT.monotone + 30_000 };

    assert.deepEqual(restantsA(auTourDeBruno(), recul), [
      15 * MINUTE - 20_000,
      5 * MINUTE - 10_000,
    ]);
  });
});

describe('la pause', () => {
  it('arrête les deux temps, puis repart du joueur au trait', () => {
    const enPause = figer(mettreEnPause(auTourDeBruno(), apres(30_000)));

    assert.deepEqual(enPause.restants, [15 * MINUTE - 20_000, 5 * MINUTE - 10_000]);
    assert.deepEqual(enPause.etape, { phase: 'pause', joueur: PAPI, apresRechargement: false });
    assert.deepEqual(restantsA(enPause, apres(10 * MINUTE)), enPause.restants);

    const reprise = figer(reprendre(enPause, apres(10 * MINUTE)));
    assert.deepEqual(reprise.etape, { phase: 'tour', joueur: PAPI, debut: apres(10 * MINUTE) });
    assert.deepEqual(restantsA(reprise, apres(10 * MINUTE + 1_000)), [
      15 * MINUTE - 20_000,
      5 * MINUTE - 11_000,
    ]);
  });

  it('constate la chute si le temps était déjà tombé', () => {
    const session = figer(mettreEnPause(auTourDeBruno(), apres(10 * MINUTE)));

    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } });
  });

  it('ne se met et ne se reprend qu’à son moment', () => {
    assert.throws(() => mettreEnPause(demarrer(), DEBUT), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => reprendre(commencee(), DEBUT), erreurDeCode('PHASE_INCORRECTE'));
  });
});

describe('après un rechargement de la page', () => {
  it('décompte le temps écoulé depuis le début du tour, à l’heure murale, et revient en pause', () => {
    // La page rechargée a une horloge monotone neuve : seule l'heure murale fait foi.
    const session = figer(interrompre(auTourDeBruno(), DEBUT.murale + 20_000 + 30_000));

    assert.deepEqual(session.restants, [15 * MINUTE - 20_000, 5 * MINUTE - 30_000]);
    assert.deepEqual(session.etape, { phase: 'pause', joueur: PAPI, apresRechargement: true });
  });

  it('fait perdre au temps si le temps est tombé pendant ce temps-là', () => {
    const session = figer(interrompre(auTourDeBruno(), DEBUT.murale + 20_000 + 5 * MINUTE));

    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } });
    assert.deepEqual(session.restants, [15 * MINUTE - 20_000, 0]);
  });

  it('ne décompte rien si l’heure de l’appareil a reculé', () => {
    const session = figer(interrompre(auTourDeBruno(), DEBUT.murale));

    assert.deepEqual(session.restants, [15 * MINUTE - 20_000, 5 * MINUTE]);
  });

  it('ne change rien hors du tour d’un joueur', () => {
    const pret = demarrer();
    const enPause = figer(mettreEnPause(commencee(), apres(1_000)));
    for (const session of [pret, enPause]) {
      assert.equal(interrompre(session, DEBUT.murale + MINUTE), session);
    }
  });
});

describe('la fin de partie déclarée', () => {
  it('mat ou abandon : le vainqueur est celui que l’on désigne, les temps sont arrêtés', () => {
    const session = figer(
      declarerFin(auTourDeBruno(), apres(25_000), { comment: 'mat', gagnant: PAPI }),
    );

    assert.deepEqual(session.restants, [15 * MINUTE - 20_000, 5 * MINUTE - 5_000]);
    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'mat', gagnant: PAPI } });
  });

  it('nulle : personne ne gagne, même depuis la pause ou avant « Commencer »', () => {
    const enPause = figer(mettreEnPause(commencee(), apres(1_000)));
    for (const session of [enPause, demarrer()]) {
      assert.deepEqual(declarerFin(session, apres(2_000), { comment: 'nulle' }).etape, {
        phase: 'fin',
        issue: { comment: 'nulle' },
      });
    }
  });

  it('ne se déclare pas deux fois', () => {
    const finie = figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));
    assert.throws(
      () => declarerFin(finie, apres(2_000), { comment: 'mat', gagnant: LEA }),
      erreurDeCode('PHASE_INCORRECTE'),
    );
  });
});

describe('la revanche', () => {
  it('inverse les couleurs, chacun garde son temps, et attend « Commencer »', () => {
    const finie = figer(declarerFin(auTourDeBruno(), apres(25_000), { comment: 'nulle' }));
    const session = figer(revanche(finie));

    assert.deepEqual(session, demarrer({ prenoms: ['Bruno', 'Léa'], minutes: [5, 15] }));
  });

  it('sans « Armageddon », chacun garde son temps après une nulle', () => {
    const debut = demarrer({ minutes: [10, 5], armageddon: false });
    const finie = figer(declarerFin(commencer(debut, DEBUT), apres(1_000), { comment: 'nulle' }));
    const session = revanche(finie);

    assert.deepEqual(session.configuration.prenoms, ['Bruno', 'Léa']);
    assert.deepEqual(session.configuration.minutes, [5, 10]);
    assert.deepEqual(session.restants, [5 * MINUTE, 10 * MINUTE]);
  });

  it('avec « Armageddon », les temps restent aux couleurs : les blancs gardent le plus long', () => {
    const debut = demarrer({ minutes: [10, 5], armageddon: true });
    const finie = figer(declarerFin(commencer(debut, DEBUT), apres(1_000), { comment: 'nulle' }));
    const session = figer(revanche(finie));

    assert.deepEqual(
      session,
      demarrer({ prenoms: ['Bruno', 'Léa'], minutes: [10, 5], armageddon: true }),
    );
    assert.deepEqual(session.restants, [10 * MINUTE, 5 * MINUTE]);
  });

  it('ne se joue qu’après la fin', () => {
    assert.throws(() => revanche(commencee()), erreurDeCode('PHASE_INCORRECTE'));
  });
});
