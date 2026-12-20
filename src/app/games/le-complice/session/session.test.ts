import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  configuration,
  erreurDeCode,
  figer,
  mulberry32,
  pourChaqueGraine,
  prenoms,
  QUESTIONS,
} from '../domaine/aides-test';
import { MANCHES_POSSIBLES } from '../domaine/configuration';
import { poserQuestion, QUESTIONS_PAR_MANCHE } from '../domaine/questions';
import {
  auVote,
  demarrer,
  fausse,
  jouerJusquALaFin,
  jouerLaManche,
  lireLesRoles,
  repondreAuQuiz,
  suivante,
  voterTous,
} from './aides-test';
import {
  joueurEnCours,
  quizDuJoueurEnCours,
  resultatDeLaPartie,
  revelationDeLaManche,
  roleDuJoueurEnCours,
  scoresDeLaManche,
  voteEnCours,
} from './lecture';
import {
  commencerLeQuiz,
  demarrerSession,
  joueurSuivant,
  mancheSuivante,
  passerAuVote,
  rejouer,
  repondre,
  voirRole,
  voter,
} from './session';
import type { SessionComplice } from './types';
import { estSessionComplice } from './validation';

const PHASE_INCORRECTE = erreurDeCode('PHASE_INCORRECTE');
const ETAPE_INCORRECTE = erreurDeCode('ETAPE_INCORRECTE');

const enonces = (session: SessionComplice): string[] =>
  session.questions.map((question) => question.question);

/** Une session à chaque étape d'une manche, pour vérifier ce qu'on peut y faire. */
function unePartieDeChaqueEtape(): Record<string, SessionComplice> {
  const roles = demarrer();
  const quiz = lireLesRoles(roles);
  const question = figer(commencerLeQuiz(quiz));
  const scores = repondreAuQuiz(quiz);
  const vote = auVote(scores);
  const revelation = voterTous(vote);
  const fin = jouerJusquALaFin();
  return { roles, quiz, question, scores, vote, revelation, fin };
}

function saufLes(...phases: string[]): SessionComplice[] {
  return Object.entries(unePartieDeChaqueEtape())
    .filter(([nom]) => !phases.includes(nom))
    .map(([, session]) => session);
}

describe('demarrerSession', () => {
  it('commence à la première manche, par le rôle du premier joueur', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea);

      assert.equal(session.manche, 1);
      assert.deepEqual(session.etape, { phase: 'roles', joueur: 0, vu: false });
      assert.deepEqual(joueurEnCours(session), { id: 0, prenom: 'Alice' });
      assert.deepEqual(session.reponses, [[], [], [], []]);
      assert.deepEqual(session.votes, []);
      assert.deepEqual(session.manchesJouees, []);
    });
  });

  it('tire un complice parmi les joueurs, au hasard', () => {
    const complices = new Set<number>();
    pourChaqueGraine((alea, graine) => {
      const { complice } = demarrer({}, alea);
      assert.ok(complice >= 0 && complice < 4, `graine ${graine}`);
      complices.add(complice);
    });
    assert.equal(complices.size, 4);
  });

  it('tire 5 questions jamais posées et les ajoute à l’historique', () => {
    pourChaqueGraine((alea, graine) => {
      const dejaPosees = [QUESTIONS[0].question, QUESTIONS[1].question];
      const session = demarrer({}, alea, dejaPosees);

      assert.equal(session.questions.length, QUESTIONS_PAR_MANCHE);
      for (const enonce of enonces(session)) {
        assert.ok(!dejaPosees.includes(enonce), `graine ${graine}`);
      }
      assert.deepEqual(session.questionsPosees, [...dejaPosees, ...enonces(session)]);
    });
  });

  it('garde une copie de la configuration', () => {
    const origine = configuration();
    const session = demarrerSession(origine, QUESTIONS, [], mulberry32(1));

    assert.deepEqual(session.configuration, origine);
    assert.notEqual(session.configuration.prenoms, origine.prenoms);
  });

  it('refuse une configuration invalide', () => {
    assert.throws(
      () => demarrerSession(configuration({ prenoms: prenoms(3) }), QUESTIONS, [], mulberry32(1)),
      erreurDeCode('PAS_ASSEZ_DE_JOUEURS'),
    );
  });

  it('donne une session valide et sérialisable', () => {
    pourChaqueGraine((alea) => {
      const session = demarrer({}, alea);

      assert.equal(estSessionComplice(session), true);
      assert.deepEqual(JSON.parse(JSON.stringify(session)), session);
    });
  });
});

describe('le tour des rôles', () => {
  it('fait lire son rôle à chacun, dans l’ordre de la tablée, puis passe au quiz', () => {
    let session = demarrer();
    const lecteurs: string[] = [];
    while (session.etape.phase === 'roles') {
      lecteurs.push(joueurEnCours(session).prenom);
      session = figer(joueurSuivant(figer(voirRole(session))));
    }

    assert.deepEqual(lecteurs, ['Alice', 'Bruno', 'Chloé', 'David']);
    assert.deepEqual(session.etape, { phase: 'quiz', joueur: 0, question: null });
  });

  it('ne dit qu’à lui seul si le joueur en cours est le complice', () => {
    pourChaqueGraine((alea) => {
      let session = demarrer({}, alea);
      while (session.etape.phase === 'roles') {
        const role = roleDuJoueurEnCours(session);
        assert.equal(role.complice, role.id === session.complice);
        session = joueurSuivant(voirRole(session));
      }
    });
  });

  it('retient que le joueur a vu son rôle, et ne change rien s’il le revoit', () => {
    const vu = figer(voirRole(demarrer()));

    assert.equal(roleDuJoueurEnCours(vu).vu, true);
    assert.equal(voirRole(vu), vu);
  });

  it('ne passe pas le téléphone avant que le joueur ait vu son rôle', () => {
    assert.throws(() => joueurSuivant(demarrer()), erreurDeCode('ROLE_PAS_VU'));
  });

  it('dit au dernier qu’il est le dernier à lire', () => {
    let session = demarrer();
    const derniers: boolean[] = [];
    while (session.etape.phase === 'roles') {
      derniers.push(roleDuJoueurEnCours(session).dernier);
      session = joueurSuivant(voirRole(session));
    }
    assert.deepEqual(derniers, [false, false, false, true]);
  });

  it('ne se fait que pendant le tour des rôles', () => {
    for (const session of saufLes('roles')) {
      assert.throws(() => voirRole(session), PHASE_INCORRECTE, session.etape.phase);
      assert.throws(() => joueurSuivant(session), PHASE_INCORRECTE, session.etape.phase);
    }
  });
});

describe('le tour du quiz', () => {
  it('donne le téléphone à chacun, qui répond seul aux 5 mêmes questions', () => {
    let session = lireLesRoles();
    const parcours: string[] = [];
    while (session.etape.phase === 'quiz') {
      const { joueur, question } = session.etape;
      parcours.push(`${session.configuration.prenoms[joueur]} ${question ?? '-'}`);
      session = question === null ? commencerLeQuiz(session) : repondre(session, question % 3);
    }

    assert.deepEqual(parcours, [
      'Alice -',
      'Alice 0',
      'Alice 1',
      'Alice 2',
      'Alice 3',
      'Alice 4',
      'Bruno -',
      'Bruno 0',
      'Bruno 1',
      'Bruno 2',
      'Bruno 3',
      'Bruno 4',
      'Chloé -',
      'Chloé 0',
      'Chloé 1',
      'Chloé 2',
      'Chloé 3',
      'Chloé 4',
      'David -',
      'David 0',
      'David 1',
      'David 2',
      'David 3',
      'David 4',
    ]);
    assert.deepEqual(session.etape, { phase: 'scores' });
    assert.deepEqual(
      session.reponses,
      Array.from({ length: 4 }, () => [0, 1, 2, 0, 1]),
    );
  });

  it('montre la bonne réponse au complice, et à lui seul', () => {
    pourChaqueGraine((alea) => {
      let session = lireLesRoles(demarrer({}, alea));
      while (session.etape.phase === 'quiz') {
        const quiz = quizDuJoueurEnCours(session);
        if (session.etape.question === null) {
          assert.equal(quiz.passage, true);
          session = commencerLeQuiz(session);
          continue;
        }
        assert.ok(!quiz.passage);
        const question = session.questions[session.etape.question];
        assert.equal(quiz.question, question.question);
        assert.deepEqual(quiz.choix, question.choix);
        assert.equal(quiz.bonne, quiz.joueur.id === session.complice ? question.bonne : null);
        session = repondre(session, 0);
      }
    });
  });

  it('refuse un choix qui n’est pas l’un des trois', () => {
    const question = figer(commencerLeQuiz(lireLesRoles()));
    for (const choix of [-1, 3, 1.5, Number.NaN]) {
      assert.throws(() => repondre(question, choix), erreurDeCode('CHOIX_INVALIDE'), String(choix));
    }
  });

  it('ne répond pas avant que le joueur ait pris le téléphone, et ne recommence pas en cours', () => {
    const passage = lireLesRoles();
    assert.throws(() => repondre(passage, 0), ETAPE_INCORRECTE);
    assert.throws(() => commencerLeQuiz(commencerLeQuiz(passage)), ETAPE_INCORRECTE);
  });

  it('ne se fait que pendant le tour du quiz', () => {
    for (const session of saufLes('quiz', 'question')) {
      assert.throws(() => commencerLeQuiz(session), PHASE_INCORRECTE, session.etape.phase);
      assert.throws(() => repondre(session, 0), PHASE_INCORRECTE, session.etape.phase);
    }
  });
});

describe('les scores de la manche', () => {
  it('donnent à toute la table le nombre de bonnes réponses de chacun', () => {
    // Alice a tout juste, Bruno se trompe une fois, Chloé deux fois, David trois fois.
    const scores = repondreAuQuiz(lireLesRoles(), (joueur, rang, question) =>
      rang < joueur ? fausse(question) : question.bonne,
    );

    assert.deepEqual(scoresDeLaManche(scores), [
      { id: 0, prenom: 'Alice', bonnesReponses: 5 },
      { id: 1, prenom: 'Bruno', bonnesReponses: 4 },
      { id: 2, prenom: 'Chloé', bonnesReponses: 3 },
      { id: 3, prenom: 'David', bonnesReponses: 2 },
    ]);
  });

  it('ne se lisent qu’une fois le quiz fini', () => {
    for (const session of [demarrer(), lireLesRoles()]) {
      assert.throws(() => scoresDeLaManche(session), PHASE_INCORRECTE, session.etape.phase);
    }
  });

  it('mènent au vote, depuis l’écran des scores seulement', () => {
    assert.deepEqual(auVote().etape, { phase: 'vote', joueur: 0 });
    for (const session of saufLes('scores')) {
      assert.throws(() => passerAuVote(session), PHASE_INCORRECTE, session.etape.phase);
    }
  });
});

describe('le tour du vote', () => {
  it('fait désigner à chacun un suspect parmi les autres, dans l’ordre de la tablée', () => {
    let session = auVote();
    const votants: string[] = [];
    while (session.etape.phase === 'vote') {
      const vote = voteEnCours(session);
      votants.push(vote.votant.prenom);
      assert.ok(!vote.suspects.some((suspect) => suspect.id === vote.votant.id));
      assert.equal(vote.suspects.length, 3);
      session = voter(session, vote.suspects[0].id);
    }

    assert.deepEqual(votants, ['Alice', 'Bruno', 'Chloé', 'David']);
    assert.deepEqual(session.votes, [1, 0, 0, 0]);
    assert.deepEqual(session.etape, { phase: 'revelation' });
  });

  it('refuse de se désigner soi-même, ou quelqu’un qui n’est pas à la table', () => {
    const vote = auVote();
    for (const suspect of [0, -1, 4, 1.5]) {
      assert.throws(() => voter(vote, suspect), erreurDeCode('SUSPECT_INVALIDE'), String(suspect));
    }
  });

  it('ne se fait que pendant le tour du vote', () => {
    for (const session of saufLes('vote')) {
      assert.throws(() => voter(session, 1), PHASE_INCORRECTE, session.etape.phase);
    }
  });
});

describe('la révélation', () => {
  /** Chloé complice, tout le monde répond juste sauf deux fautes de Bruno. */
  function mancheDeChloe(designer: (joueur: number) => number): SessionComplice {
    const session = figer({ ...demarrer(), complice: 2 });
    const scores = repondreAuQuiz(lireLesRoles(session), (joueur, rang, question) =>
      joueur === 1 && rang < 2 ? fausse(question) : question.bonne,
    );
    return voterTous(auVote(scores), designer);
  }

  it('démasque le complice désigné par la moitié des autres, et paie ceux qui l’ont trouvé', () => {
    // Alice et David désignent Chloé, Bruno désigne David, Chloé désigne Alice.
    const revelation = revelationDeLaManche(mancheDeChloe((j) => [2, 3, 0, 2][j]));

    assert.deepEqual(revelation.complice, { id: 2, prenom: 'Chloé' });
    assert.equal(revelation.voix, 2);
    assert.equal(revelation.autres, 3);
    assert.equal(revelation.demasque, true);
    assert.deepEqual(
      revelation.joueurs.map(({ prenom, suspect, bonnesReponses, points }) => [
        prenom,
        suspect.prenom,
        bonnesReponses,
        points,
      ]),
      [
        ['Alice', 'Chloé', 5, 7],
        ['Bruno', 'David', 3, 3],
        ['Chloé', 'Alice', 5, 5],
        ['David', 'Chloé', 5, 7],
      ],
    );
  });

  it('donne 3 points de plus au complice que moins de la moitié des autres ont désigné', () => {
    const revelation = revelationDeLaManche(mancheDeChloe((j) => [1, 3, 0, 2][j]));

    assert.equal(revelation.voix, 1);
    assert.equal(revelation.demasque, false);
    assert.equal(revelation.joueurs[2].compliceInapercu, true);
    assert.equal(revelation.joueurs[2].points, 8);
  });

  it('avec « Complice démasqué, complice ruiné », ne donne rien au complice démasqué', () => {
    const session = figer({ ...demarrer({ compliceDemasqueRuine: true }), complice: 2 });
    const scores = repondreAuQuiz(lireLesRoles(session), (joueur, rang, question) =>
      joueur === 1 && rang < 2 ? fausse(question) : question.bonne,
    );
    const revelation = revelationDeLaManche(voterTous(auVote(scores), (j) => [2, 3, 0, 2][j]));

    assert.equal(revelation.demasque, true);
    assert.deepEqual(
      revelation.joueurs.map(({ points }) => points),
      [7, 3, 0, 7],
    );
    assert.equal(revelation.joueurs[2].compliceRuine, true);
  });

  it('garde la manche jouée, et dit si c’était la dernière', () => {
    let session = demarrer({ manches: 3 });
    const dernieres: boolean[] = [];
    while (session.etape.phase !== 'fin') {
      session = jouerLaManche(session);
      assert.equal(session.manchesJouees.length, session.manche);
      assert.equal(session.manchesJouees[session.manche - 1].complice, session.complice);
      dernieres.push(revelationDeLaManche(session).derniere);
      session = suivante(session);
    }
    assert.deepEqual(dernieres, [false, false, true]);
  });

  it('ne se lit qu’une fois les votes faits', () => {
    for (const session of saufLes('revelation', 'fin')) {
      assert.throws(() => revelationDeLaManche(session), PHASE_INCORRECTE, session.etape.phase);
    }
  });
});

describe('à partir de 7 joueurs', () => {
  const GRANDE_TABLE = { prenoms: prenoms(7) };

  /** Une partie à 7 joueurs commencée avant les manches de 3 questions : 5 questions. */
  function grandeTableACinqQuestions(): SessionComplice {
    const session = demarrer(GRANDE_TABLE);
    const alea = mulberry32(2);
    const questions = QUESTIONS.slice(0, QUESTIONS_PAR_MANCHE).map((question) =>
      poserQuestion(question, alea),
    );
    return figer({ ...session, questions });
  }

  it('pose 3 questions par manche au lieu de 5, et 5 jusqu’à 6 joueurs', () => {
    assert.equal(demarrer({ prenoms: prenoms(6) }).questions.length, 5);
    assert.equal(demarrer(GRANDE_TABLE).questions.length, 3);
    assert.equal(demarrer({ prenoms: prenoms(10) }).questions.length, 3);
  });

  it('passe au joueur suivant après la troisième question', () => {
    let session = figer(commencerLeQuiz(lireLesRoles(demarrer(GRANDE_TABLE))));
    for (const choix of [0, 1, 2]) {
      assert.deepEqual(session.etape, { phase: 'quiz', joueur: 0, question: choix });
      session = figer(repondre(session, choix));
    }
    assert.deepEqual(session.etape, { phase: 'quiz', joueur: 1, question: null });
    assert.equal(estSessionComplice(JSON.parse(JSON.stringify(session))), true);
  });

  it('garde 3 questions à chaque manche, puis au moment de rejouer', () => {
    let session = demarrer({ ...GRANDE_TABLE, manches: 5 });
    while (session.etape.phase !== 'fin') {
      assert.equal(session.questions.length, 3, `manche ${session.manche}`);
      session = jouerLaManche(session);
      assert.ok(
        session.manchesJouees.every((jouee) => jouee.bonnesReponses.every((bonnes) => bonnes <= 3)),
      );
      assert.equal(estSessionComplice(JSON.parse(JSON.stringify(session))), true);
      session = suivante(session);
    }
    assert.equal(rejouer(session, QUESTIONS, mulberry32(5)).questions.length, 3);
  });

  it('garde 5 questions jusqu’au bout d’une partie commencée avec 5', () => {
    let session = grandeTableACinqQuestions();
    assert.equal(estSessionComplice(JSON.parse(JSON.stringify(session))), true);
    while (session.etape.phase !== 'fin') {
      assert.equal(session.questions.length, 5, `manche ${session.manche}`);
      session = jouerLaManche(session);
      assert.equal(estSessionComplice(JSON.parse(JSON.stringify(session))), true);
      session = suivante(session);
    }
  });
});

describe('mancheSuivante', () => {
  it('repart du rôle du premier joueur, avec un nouveau complice tiré et 5 nouvelles questions', () => {
    const complices = new Set<number>();
    pourChaqueGraine((alea, graine) => {
      const revelation = jouerLaManche(demarrer({}, alea));
      const session = mancheSuivante(revelation, QUESTIONS, alea);

      assert.equal(session.manche, 2);
      assert.deepEqual(session.etape, { phase: 'roles', joueur: 0, vu: false });
      assert.deepEqual(session.reponses, [[], [], [], []]);
      assert.deepEqual(session.votes, []);
      for (const enonce of enonces(session)) {
        assert.ok(!enonces(revelation).includes(enonce), `graine ${graine}`);
      }
      complices.add(session.complice);
    });
    assert.equal(complices.size, 4);
  });

  it('joue le nombre de manches choisi, puis passe à l’écran de fin', () => {
    for (const manches of MANCHES_POSSIBLES) {
      const fin = jouerJusquALaFin(demarrer({ manches }));

      assert.equal(fin.etape.phase, 'fin');
      assert.equal(fin.manche, manches);
      assert.equal(fin.manchesJouees.length, manches);
      assert.equal(estSessionComplice(JSON.parse(JSON.stringify(fin))), true);
    }
  });

  it('ne tire pas de questions pour rien après la dernière manche', () => {
    let session = demarrer({ manches: 3 });
    session = suivante(jouerLaManche(suivante(jouerLaManche(session))));
    const derniere = jouerLaManche(session);
    const fin = suivante(derniere);

    assert.equal(fin.etape.phase, 'fin');
    assert.deepEqual(fin.questionsPosees, derniere.questionsPosees);
  });

  it('ne se fait que depuis la révélation', () => {
    for (const session of saufLes('revelation')) {
      assert.throws(
        () => mancheSuivante(session, QUESTIONS, mulberry32(1)),
        PHASE_INCORRECTE,
        session.etape.phase,
      );
    }
  });
});

describe('resultatDeLaPartie', () => {
  it('cumule les points des manches et désigne tous les ex æquo comme gagnants', () => {
    // À chaque manche, tout le monde répond juste et désigne le complice : 7 points pour chacun,
    // 5 pour le complice démasqué.
    const fin = jouerJusquALaFin(demarrer({ manches: 3 }));
    const { joueurs } = resultatDeLaPartie(fin);
    const fois = (id: number): number =>
      fin.manchesJouees.filter((manche) => manche.complice === id).length;

    for (const joueur of joueurs) {
      assert.equal(joueur.points, 21 - 2 * fois(joueur.id), joueur.prenom);
      assert.equal(joueur.foisComplice, fois(joueur.id), joueur.prenom);
    }
    const meilleur = Math.max(...joueurs.map((joueur) => joueur.points));
    assert.deepEqual(
      joueurs.map((joueur) => joueur.gagnant),
      joueurs.map((joueur) => joueur.points === meilleur),
    );
  });

  it('avec « Complice démasqué, complice ruiné », ne compte rien au complice démasqué', () => {
    // Tout le monde répond juste et désigne le complice : 7 points pour chacun, 0 pour le complice.
    const fin = jouerJusquALaFin(demarrer({ manches: 3, compliceDemasqueRuine: true }));
    const fois = (id: number): number =>
      fin.manchesJouees.filter((manche) => manche.complice === id).length;

    for (const joueur of resultatDeLaPartie(fin).joueurs) {
      assert.equal(joueur.points, 21 - 7 * fois(joueur.id), joueur.prenom);
    }
  });

  it('ne se lit qu’à la fin de la partie', () => {
    for (const session of saufLes('fin')) {
      assert.throws(() => resultatDeLaPartie(session), PHASE_INCORRECTE, session.etape.phase);
    }
  });
});

describe('rejouer', () => {
  it('relance une partie avec les mêmes réglages et de nouvelles questions', () => {
    pourChaqueGraine((alea) => {
      const fin = jouerJusquALaFin(demarrer({ manches: 3 }, alea), alea);
      const session = rejouer(fin, QUESTIONS, alea);

      assert.deepEqual(session.configuration, fin.configuration);
      assert.equal(session.manche, 1);
      assert.deepEqual(session.etape, { phase: 'roles', joueur: 0, vu: false });
      assert.deepEqual(session.manchesJouees, []);
      const dernieres = fin.questionsPosees.slice(-QUESTIONS_PAR_MANCHE);
      for (const enonce of enonces(session)) {
        assert.ok(!dernieres.includes(enonce));
      }
    });
  });

  it('ne se fait que depuis l’écran de fin', () => {
    for (const session of saufLes('fin')) {
      assert.throws(
        () => rejouer(session, QUESTIONS, mulberry32(1)),
        PHASE_INCORRECTE,
        session.etape.phase,
      );
    }
  });
});

describe('transitions', () => {
  it('ne modifient jamais la session reçue', () => {
    // Toutes les sessions des aides sont figées : une mutation lèverait une erreur.
    assert.doesNotThrow(() => jouerJusquALaFin(demarrer({ manches: 5, prenoms: prenoms(10) })));
  });
});
