import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aleaDesPaires, configuration, erreurDeCode, figer } from '../domaine/aides-test';
import {
  apres,
  auTourDeBruno,
  commencee,
  DEBUT,
  demarrer,
  LEA,
  MINUTE,
  PAPI,
  prete,
} from './aides-test';
import {
  accuser,
  commencer,
  constaterChute,
  declarerFin,
  declarerPrise,
  demarrerSession,
  interrompre,
  mettreEnPause,
  paireVue,
  prendreEnMain,
  reprendre,
  restantsA,
  revanche,
  toucher,
} from './session';

const AVEC_PENDULE = { avecPendule: true, minutes: [15, 5], ajout: 0 } as const;

describe('début de partie', () => {
  it('tire la paire de chacun, sans prise ni annonce, et passe le téléphone aux blancs', () => {
    const session = demarrer();

    assert.deepEqual(session.duel.paires, ['tour', 'fou']);
    assert.deepEqual(session.duel.accusations, [1, 1]);
    assert.equal(session.annonce, null);
    assert.deepEqual(session.etape, { phase: 'decouverte', joueur: LEA, enMain: false });
  });

  it('donne à chacun son temps, avec la pendule', () => {
    assert.deepEqual(demarrer(AVEC_PENDULE).restants, [15 * MINUTE, 5 * MINUTE]);
  });

  it('refuse une configuration invalide, et garde sa propre copie', () => {
    assert.throws(
      () => demarrerSession(configuration({ prenoms: ['Léa'] }), aleaDesPaires('tour', 'fou')),
      erreurDeCode('DEUX_JOUEURS_ATTENDUS'),
    );
    const prenoms = ['Léa', 'Bruno'];
    const session = demarrerSession(configuration({ prenoms }), aleaDesPaires('tour', 'fou'));
    prenoms[0] = 'Tom';
    assert.deepEqual(session.configuration.prenoms, ['Léa', 'Bruno']);
  });
});

describe('la découverte des paires', () => {
  it('« C’est moi », puis la paire vue : le téléphone passe à Bruno, puis attend « Commencer »', () => {
    let session = figer(prendreEnMain(demarrer()));
    assert.deepEqual(session.etape, { phase: 'decouverte', joueur: LEA, enMain: true });

    session = figer(paireVue(session));
    assert.deepEqual(session.etape, { phase: 'decouverte', joueur: PAPI, enMain: false });

    session = figer(paireVue(figer(prendreEnMain(session))));
    assert.deepEqual(session.etape, { phase: 'pret' });
  });

  it('ne se saute pas : on ne voit sa paire qu’après « C’est moi », et on ne commence qu’après', () => {
    assert.throws(() => paireVue(demarrer()), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => prendreEnMain(figer(prendreEnMain(demarrer()))));
    assert.throws(() => commencer(demarrer(), DEBUT), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => prendreEnMain(prete()), erreurDeCode('PHASE_INCORRECTE'));
  });
});

describe('le passage du tour, sans limite de temps', () => {
  it('« Commencer » : les blancs ont le trait ; chacun touche sa moitié pour finir son tour', () => {
    const session = commencee();
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: LEA,
      debut: DEBUT,
      priseDeclaree: false,
      accusationFaite: false,
    });

    const suite = figer(toucher(session, LEA, apres(20_000)));
    assert.deepEqual(suite.etape, {
      phase: 'tour',
      joueur: PAPI,
      debut: apres(20_000),
      priseDeclaree: false,
      accusationFaite: false,
    });
  });

  it('ne compte aucun temps, et ne fait jamais perdre au temps', () => {
    const session = auTourDeBruno();

    assert.deepEqual(restantsA(session, apres(60 * MINUTE)), [5 * MINUTE, 5 * MINUTE]);
    assert.equal(constaterChute(session, apres(60 * MINUTE)), session);
  });

  it('ignore la moitié de celui dont ce n’est pas le tour, et un double toucher', () => {
    const session = auTourDeBruno();

    assert.equal(toucher(session, LEA, apres(20_050)), session);
  });
});

describe('les prises déclarées', () => {
  it('« Manqué » : Léa prend un cavalier, Bruno a les fous', () => {
    const session = figer(declarerPrise(commencee(), LEA, 'cavalier', apres(5_000)));

    assert.deepEqual(session.annonce, { effet: 'rate', joueur: LEA });
    assert.deepEqual(session.duel.prises[LEA], { tour: 0, fou: 0, cavalier: 1 });
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: LEA,
      debut: DEBUT,
      priseDeclaree: true,
      accusationFaite: false,
    });
  });

  it('« Touché : plus qu’une » à la première pièce de la paire', () => {
    const session = figer(declarerPrise(auTourDeBruno(), PAPI, 'tour', apres(25_000)));

    assert.deepEqual(session.annonce, { effet: 'touche', joueur: PAPI });
  });

  it('la deuxième pièce de la paire : « Échec et paire », le preneur gagne', () => {
    let session = figer(declarerPrise(commencee(), LEA, 'fou', apres(1_000)));
    session = figer(toucher(session, LEA, apres(2_000)));
    session = figer(toucher(session, PAPI, apres(3_000)));
    session = figer(declarerPrise(session, LEA, 'fou', apres(4_000)));

    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'paire', gagnant: LEA } });
  });

  it('refuse une prise hors de son tour, ou quand la partie n’est pas en cours', () => {
    assert.throws(
      () => declarerPrise(commencee(), PAPI, 'tour', apres(1_000)),
      erreurDeCode('HORS_DE_SON_TOUR'),
    );
    assert.throws(
      () => declarerPrise(prete(), LEA, 'fou', DEBUT),
      erreurDeCode('PHASE_INCORRECTE'),
    );
    const enPause = figer(mettreEnPause(commencee(AVEC_PENDULE), apres(1_000)));
    assert.throws(
      () => declarerPrise(enPause, LEA, 'fou', apres(2_000)),
      erreurDeCode('PHASE_INCORRECTE'),
    );
  });

  it('refuse une troisième prise du même type, sur trois tours différents', () => {
    let session = figer(declarerPrise(commencee(), LEA, 'cavalier', apres(1_000)));
    session = figer(toucher(session, LEA, apres(2_000)));
    session = figer(toucher(session, PAPI, apres(3_000)));
    session = figer(declarerPrise(session, LEA, 'cavalier', apres(4_000)));
    session = figer(toucher(session, LEA, apres(5_000)));
    session = figer(toucher(session, PAPI, apres(6_000)));

    assert.throws(
      () => declarerPrise(session, LEA, 'cavalier', apres(7_000)),
      erreurDeCode('DEUX_PRISES_AU_PLUS'),
    );
  });

  it('n’accepte qu’une prise déclarée par tour : on ne sonde pas la paire adverse', () => {
    const session = figer(declarerPrise(commencee(), LEA, 'cavalier', apres(1_000)));

    assert.throws(
      () => declarerPrise(session, LEA, 'tour', apres(2_000)),
      erreurDeCode('PRISE_DEJA_DECLAREE'),
    );
    // Ni accuser dans le même tour, et le tour suivant repart sans prise déclarée.
    assert.throws(
      () => accuser(session, LEA, 'fou', apres(2_000)),
      erreurDeCode('UNE_ACTION_PAR_TOUR'),
    );
    const suite = figer(toucher(session, LEA, apres(3_000)));
    assert.deepEqual(suite.etape, {
      phase: 'tour',
      joueur: PAPI,
      debut: apres(3_000),
      priseDeclaree: false,
      accusationFaite: false,
    });
    assert.doesNotThrow(() => declarerPrise(suite, PAPI, 'cavalier', apres(4_000)));
  });

  it('ne gagne pas sur deux pièces déclarées d’un coup', () => {
    const session = figer(declarerPrise(commencee(), LEA, 'fou', apres(1_000)));

    assert.throws(
      () => declarerPrise(session, LEA, 'fou', apres(2_000)),
      erreurDeCode('PRISE_DEJA_DECLAREE'),
    );
  });

  it('garde la prise déclarée à travers la pause et un rechargement', () => {
    const declaree = figer(declarerPrise(commencee(AVEC_PENDULE), LEA, 'cavalier', apres(1_000)));
    const enPause = figer(mettreEnPause(declaree, apres(2_000)));
    const reprise = figer(reprendre(enPause, apres(3_000)));
    const rechargee = figer(
      reprendre(figer(interrompre(declaree, DEBUT.murale + 5_000)), apres(9_000)),
    );

    for (const session of [reprise, rechargee]) {
      assert.throws(
        () => declarerPrise(session, LEA, 'tour', apres(10_000)),
        erreurDeCode('PRISE_DEJA_DECLAREE'),
      );
    }
  });

  it('garde l’annonce pendant le tour de l’autre, et l’efface quand le trait revient', () => {
    let session = figer(declarerPrise(commencee(), LEA, 'cavalier', apres(1_000)));
    session = figer(toucher(session, LEA, apres(2_000)));
    assert.deepEqual(session.annonce, { effet: 'rate', joueur: LEA });

    session = figer(toucher(session, PAPI, apres(3_000)));
    assert.equal(session.annonce, null);
  });
});

describe('les accusations', () => {
  it('juste : « Accusation juste », la paire de Bruno est fragile, une seule prise suffit', () => {
    let session = figer(accuser(commencee(), LEA, 'fou', apres(1_000)));
    assert.deepEqual(session.annonce, { effet: 'bien-vu', joueur: LEA });
    assert.deepEqual(session.duel.fragiles, [false, true]);
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: LEA,
      debut: DEBUT,
      priseDeclaree: false,
      accusationFaite: true,
    });

    session = figer(toucher(figer(toucher(session, LEA, apres(2_000))), PAPI, apres(3_000)));
    session = figer(declarerPrise(session, LEA, 'fou', apres(4_000)));
    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'paire', gagnant: LEA } });
  });

  it('fausse : « Accusation fausse : la paire de Léa devient fragile »', () => {
    const session = figer(accuser(commencee(), LEA, 'cavalier', apres(1_000)));

    assert.deepEqual(session.annonce, { effet: 'fausse-accusation', joueur: LEA });
    assert.deepEqual(session.duel.fragiles, [true, false]);
    assert.deepEqual(session.duel.accusations, [0, 1]);
  });

  it('ne se font qu’à son tour, et pas au-delà de ses accusations', () => {
    assert.throws(
      () => accuser(commencee(), PAPI, 'tour', apres(1_000)),
      erreurDeCode('HORS_DE_SON_TOUR'),
    );
    const session = figer(accuser(commencee(), LEA, 'cavalier', apres(1_000)));
    assert.throws(
      () => accuser(session, LEA, 'fou', apres(2_000)),
      erreurDeCode('PLUS_D_ACCUSATION'),
    );
  });
});

describe('une prise ou une accusation par tour, pas les deux', () => {
  it('refuse d’accuser après une prise déclarée dans le même tour', () => {
    // Léa prend un fou : « Touché ». Accuser ensuite les fous reste refusé, quel que soit l’ordre.
    const session = figer(declarerPrise(commencee(), LEA, 'fou', apres(1_000)));

    assert.throws(
      () => accuser(session, LEA, 'fou', apres(2_000)),
      erreurDeCode('UNE_ACTION_PAR_TOUR'),
    );
  });

  it('refuse de déclarer une prise après une accusation dans le même tour', () => {
    // L’exemple de l’issue : Léa accuse les fous (« Accusation juste »), puis déclare un fou pris.
    const session = figer(accuser(commencee(), LEA, 'fou', apres(1_000)));
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: LEA,
      debut: DEBUT,
      priseDeclaree: false,
      accusationFaite: true,
    });

    assert.throws(
      () => declarerPrise(session, LEA, 'fou', apres(2_000)),
      erreurDeCode('UNE_ACTION_PAR_TOUR'),
    );
  });

  it('rend les deux possibles au tour suivant', () => {
    let session = figer(accuser(commencee(), LEA, 'cavalier', apres(1_000)));
    session = figer(toucher(session, LEA, apres(2_000)));
    assert.deepEqual(session.etape, {
      phase: 'tour',
      joueur: PAPI,
      debut: apres(2_000),
      priseDeclaree: false,
      accusationFaite: false,
    });
    session = figer(declarerPrise(session, PAPI, 'cavalier', apres(3_000)));
    session = figer(toucher(session, PAPI, apres(4_000)));

    assert.doesNotThrow(() => declarerPrise(session, LEA, 'cavalier', apres(5_000)));
    assert.doesNotThrow(() => accuser(auTourDeBruno(), PAPI, 'tour', apres(25_000)));
  });

  it('garde l’accusation du tour à travers la pause et un rechargement', () => {
    const accusee = figer(accuser(commencee(AVEC_PENDULE), LEA, 'cavalier', apres(1_000)));
    const enPause = figer(mettreEnPause(accusee, apres(2_000)));
    assert.deepEqual(enPause.etape, {
      phase: 'pause',
      joueur: LEA,
      apresRechargement: false,
      priseDeclaree: false,
      accusationFaite: true,
    });
    const reprise = figer(reprendre(enPause, apres(3_000)));
    const rechargee = figer(
      reprendre(figer(interrompre(accusee, DEBUT.murale + 5_000)), apres(9_000)),
    );

    for (const session of [reprise, rechargee]) {
      assert.throws(
        () => declarerPrise(session, LEA, 'tour', apres(10_000)),
        erreurDeCode('UNE_ACTION_PAR_TOUR'),
      );
    }
  });
});

describe('l’exemple des règles, du début à la fin', () => {
  it('Léa prend un cavalier, accuse les fous, perd une tour, puis prend un fou et gagne', () => {
    let instant = 0;
    const plusTard = () => apres((instant += 1_000));
    const passer = (session: ReturnType<typeof commencee>, joueur: 0 | 1) =>
      figer(toucher(session, joueur, plusTard()));

    let session = commencee();
    // Au 4ᵉ coup, Léa prend un cavalier : « Manqué ».
    session = figer(declarerPrise(session, LEA, 'cavalier', plusTard()));
    assert.equal(session.annonce?.effet, 'rate');
    session = passer(session, LEA);
    session = passer(session, PAPI);
    // Au 9ᵉ coup, Léa accuse les fous : « Accusation juste ».
    session = figer(accuser(session, LEA, 'fou', plusTard()));
    assert.equal(session.annonce?.effet, 'bien-vu');
    session = passer(session, LEA);
    // Au 12ᵉ coup, Bruno prend une tour à Léa : « Touché : plus qu’une ».
    session = figer(declarerPrise(session, PAPI, 'tour', plusTard()));
    assert.equal(session.annonce?.effet, 'touche');
    session = passer(session, PAPI);
    // Au 15ᵉ coup, Léa prend un fou : « Échec et paire : Léa gagne ».
    session = figer(declarerPrise(session, LEA, 'fou', plusTard()));
    assert.deepEqual(session.etape, { phase: 'fin', issue: { comment: 'paire', gagnant: LEA } });
  });
});

describe('avec la pendule', () => {
  it('décompte le temps du joueur au trait, et ajoute l’ajout au passage du tour', () => {
    const session = auTourDeBruno({ ...AVEC_PENDULE, ajout: 5 });

    assert.deepEqual(session.restants, [15 * MINUTE - 15_000, 5 * MINUTE]);
    assert.deepEqual(restantsA(session, apres(30_000)), [
      15 * MINUTE - 15_000,
      5 * MINUTE - 10_000,
    ]);
  });

  it('fait perdre celui dont le temps tombe, même s’il déclare une prise trop tard', () => {
    const session = auTourDeBruno(AVEC_PENDULE);

    assert.deepEqual(constaterChute(session, apres(20_000 + 5 * MINUTE)).etape, {
      phase: 'fin',
      issue: { comment: 'temps', gagnant: LEA },
    });
    assert.deepEqual(declarerPrise(session, PAPI, 'tour', apres(20_000 + 6 * MINUTE)).etape, {
      phase: 'fin',
      issue: { comment: 'temps', gagnant: LEA },
    });
  });

  it('fait perdre celui qui touche sa moitié après la chute, sans lui rendre l’ajout', () => {
    const session = auTourDeBruno({ ...AVEC_PENDULE, ajout: 5 });

    const finie = toucher(session, PAPI, apres(20_000 + 6 * MINUTE));

    assert.deepEqual(finie.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } });
    assert.deepEqual(finie.restants, [15 * MINUTE - 15_000, 0]);
  });

  it('fait perdre celui qui accuse après la chute, sans toucher au duel', () => {
    const session = auTourDeBruno(AVEC_PENDULE);

    const finie = accuser(session, PAPI, 'tour', apres(20_000 + 6 * MINUTE));

    assert.deepEqual(finie.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } });
    assert.deepEqual(finie.duel, session.duel);
    assert.equal(finie.annonce, null);
  });

  it('fait perdre celui qui met en pause après la chute, sans passer par la pause', () => {
    const session = auTourDeBruno(AVEC_PENDULE);

    const finie = mettreEnPause(session, apres(20_000 + 6 * MINUTE));

    assert.deepEqual(finie.etape, { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } });
    assert.deepEqual(finie.restants, [15 * MINUTE - 20_000, 0]);
  });

  it('arrête les temps à la paire prise', () => {
    let session = commencee(AVEC_PENDULE);
    session = figer(accuser(session, LEA, 'fou', apres(1_000)));
    session = figer(toucher(session, LEA, apres(2_000)));
    session = figer(toucher(session, PAPI, apres(3_000)));
    session = figer(declarerPrise(session, LEA, 'fou', apres(4_000)));

    assert.deepEqual(session.restants, [15 * MINUTE - 3_000, 5 * MINUTE - 1_000]);
  });

  it('se met en pause et reprend, comme La pendule d’échecs', () => {
    const enPause = figer(mettreEnPause(auTourDeBruno(AVEC_PENDULE), apres(30_000)));
    assert.deepEqual(enPause.etape, {
      phase: 'pause',
      joueur: PAPI,
      apresRechargement: false,
      priseDeclaree: false,
      accusationFaite: false,
    });
    assert.deepEqual(enPause.restants, [15 * MINUTE - 20_000, 5 * MINUTE - 10_000]);

    const reprise = figer(reprendre(enPause, apres(MINUTE)));
    assert.deepEqual(reprise.etape, {
      phase: 'tour',
      joueur: PAPI,
      debut: apres(MINUTE),
      priseDeclaree: false,
      accusationFaite: false,
    });
  });

  it('après un rechargement : décompte le temps à l’heure murale et revient en pause', () => {
    const session = figer(interrompre(auTourDeBruno(AVEC_PENDULE), DEBUT.murale + 50_000));

    assert.deepEqual(session.restants, [15 * MINUTE - 20_000, 5 * MINUTE - 30_000]);
    assert.deepEqual(session.etape, {
      phase: 'pause',
      joueur: PAPI,
      apresRechargement: true,
      priseDeclaree: false,
      accusationFaite: false,
    });
    assert.deepEqual(
      interrompre(auTourDeBruno(AVEC_PENDULE), DEBUT.murale + 20_000 + 5 * MINUTE).etape,
      { phase: 'fin', issue: { comment: 'temps', gagnant: LEA } },
    );
  });

  it('sans la pendule, un rechargement ne change rien : la partie reprend au même joueur', () => {
    const session = auTourDeBruno();

    assert.equal(interrompre(session, DEBUT.murale + 60 * MINUTE), session);
  });
});

describe('la fin de partie déclarée', () => {
  it('mat ou abandon : le vainqueur désigné ; nulle : personne', () => {
    assert.deepEqual(
      declarerFin(auTourDeBruno(), apres(25_000), { comment: 'mat', gagnant: PAPI }).etape,
      { phase: 'fin', issue: { comment: 'mat', gagnant: PAPI } },
    );
    assert.deepEqual(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }).etape, {
      phase: 'fin',
      issue: { comment: 'nulle' },
    });
  });

  it('ne se déclare pas deux fois', () => {
    const finie = figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));
    assert.throws(
      () => declarerFin(finie, apres(2_000), { comment: 'nulle' }),
      erreurDeCode('PHASE_INCORRECTE'),
    );
  });
});

describe('la revanche', () => {
  it('inverse les couleurs, tire de nouvelles paires, et repasse par la découverte', () => {
    const finie = figer(declarerFin(commencee(), apres(1_000), { comment: 'nulle' }));
    const session = figer(revanche(finie, aleaDesPaires('cavalier', 'cavalier')));

    assert.deepEqual(session.configuration.prenoms, ['Bruno', 'Léa']);
    assert.deepEqual(session.duel.accusations, [1, 1]);
    assert.deepEqual(session.duel.paires, ['cavalier', 'cavalier']);
    assert.deepEqual(session.etape, { phase: 'decouverte', joueur: 0, enMain: false });
  });

  it('ne se joue qu’après la fin', () => {
    assert.throws(
      () => revanche(commencee(), aleaDesPaires('tour', 'fou')),
      erreurDeCode('PHASE_INCORRECTE'),
    );
  });
});
