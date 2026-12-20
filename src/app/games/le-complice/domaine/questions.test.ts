import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { erreurDeCode, figer, mulberry32, pourChaqueGraine, QUESTIONS } from './aides-test';
import {
  bonnesReponses,
  melanger,
  NOMBRE_DE_CHOIX,
  poserQuestion,
  JOUEURS_D_UNE_GRANDE_TABLE,
  QUESTIONS_PAR_MANCHE,
  QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE,
  questionsParManche,
  tirerQuestions,
} from './questions';

const enonces = (liste: readonly { readonly question: string }[]): string[] =>
  liste.map((question) => question.question);

describe('questions du quiz', () => {
  it('pose 5 questions à trois choix par manche', () => {
    assert.equal(QUESTIONS_PAR_MANCHE, 5);
    assert.equal(NOMBRE_DE_CHOIX, 3);
  });

  it('pose 3 questions par manche à partir de 7 joueurs, pour que la table attende moins', () => {
    assert.equal(JOUEURS_D_UNE_GRANDE_TABLE, 7);
    assert.equal(QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE, 3);
    assert.deepEqual([4, 5, 6, 7, 8, 9, 10].map(questionsParManche), [5, 5, 5, 3, 3, 3, 3]);
  });
});

describe('melanger', () => {
  it('garde les mêmes éléments, sans toucher à la liste reçue', () => {
    pourChaqueGraine((alea, graine) => {
      const liste = figer([1, 2, 3, 4, 5]);
      const melangee = melanger(liste, alea);
      assert.deepEqual([...melangee].sort(), [1, 2, 3, 4, 5], `graine ${graine}`);
    });
  });

  it('donne tous les ordres possibles de trois choix', () => {
    const ordres = new Set<string>();
    pourChaqueGraine((alea) => ordres.add(melanger(['a', 'b', 'c'], alea).join('')));
    assert.equal(ordres.size, 6);
  });
});

describe('poserQuestion', () => {
  it('mélange les choix et retient la place de la bonne réponse', () => {
    const places = new Set<number>();
    pourChaqueGraine((alea, graine) => {
      const posee = poserQuestion(QUESTIONS[0], alea);
      assert.equal(posee.question, QUESTIONS[0].question);
      assert.deepEqual([...posee.choix].sort(), [...QUESTIONS[0].choix].sort(), `graine ${graine}`);
      assert.equal(posee.choix[posee.bonne], QUESTIONS[0].reponse, `graine ${graine}`);
      places.add(posee.bonne);
    });
    assert.deepEqual([...places].sort(), [0, 1, 2]);
  });
});

describe('tirerQuestions', () => {
  it('tire 5 questions différentes de la liste, la même série pour toute la table', () => {
    pourChaqueGraine((alea, graine) => {
      const { questions } = tirerQuestions(QUESTIONS, [], alea);
      assert.equal(questions.length, QUESTIONS_PAR_MANCHE, `graine ${graine}`);
      assert.equal(new Set(enonces(questions)).size, QUESTIONS_PAR_MANCHE, `graine ${graine}`);
      for (const posee of questions) {
        const origine = QUESTIONS.find((question) => question.question === posee.question);
        assert.ok(origine !== undefined, `graine ${graine}`);
        assert.equal(posee.choix[posee.bonne], origine.reponse, `graine ${graine}`);
      }
    });
  });

  it('tire le nombre de questions demandé, 3 pour une grande table', () => {
    pourChaqueGraine((alea, graine) => {
      const { questions, questionsPosees } = tirerQuestions(QUESTIONS, [], alea, 3);
      assert.equal(questions.length, 3, `graine ${graine}`);
      assert.equal(new Set(enonces(questions)).size, 3, `graine ${graine}`);
      assert.deepEqual(questionsPosees, enonces(questions));
    });
  });

  it('à 3 questions, repart pour un tour sans reprendre les 3 de la manche d’avant', () => {
    pourChaqueGraine((alea, graine) => {
      // Onze questions déjà posées : il n'en reste qu'une de nouvelle.
      const dejaPosees = enonces(QUESTIONS.slice(0, 11));
      const tirees = enonces(tirerQuestions(QUESTIONS, dejaPosees, alea, 3).questions);
      assert.equal(new Set(tirees).size, 3, `graine ${graine}`);
      assert.ok(tirees.includes(QUESTIONS[11].question), `graine ${graine}`);
      for (const recente of dejaPosees.slice(-3)) {
        assert.ok(!tirees.includes(recente), `graine ${graine} : ${recente} reposée`);
      }
    });
  });

  it('refuse de tirer plus de questions que la liste n’en compte', () => {
    assert.throws(
      () => tirerQuestions(QUESTIONS.slice(0, 2), [], mulberry32(1), 3),
      erreurDeCode('PAS_ASSEZ_DE_QUESTIONS'),
    );
  });

  it('peut tirer chacune des questions', () => {
    const tirees = new Set<string>();
    pourChaqueGraine((alea) =>
      enonces(tirerQuestions(QUESTIONS, [], alea).questions).forEach((e) => tirees.add(e)),
    );
    assert.equal(tirees.size, QUESTIONS.length);
  });

  it('ajoute les questions tirées à l’historique', () => {
    pourChaqueGraine((alea) => {
      const dejaPosees = [QUESTIONS[0].question];
      const { questions, questionsPosees } = tirerQuestions(QUESTIONS, dejaPosees, alea);
      assert.deepEqual(questionsPosees, [...dejaPosees, ...enonces(questions)]);
    });
  });

  it('ne repose pas une question tant qu’il en reste de nouvelles', () => {
    pourChaqueGraine((alea, graine) => {
      const premier = tirerQuestions(QUESTIONS, [], alea);
      const second = tirerQuestions(QUESTIONS, premier.questionsPosees, alea);
      const toutes = [...enonces(premier.questions), ...enonces(second.questions)];
      assert.equal(new Set(toutes).size, 10, `graine ${graine}`);
    });
  });

  it('pose d’abord les dernières nouvelles, puis repart pour un tour sans reprendre la manche d’avant', () => {
    pourChaqueGraine((alea, graine) => {
      // Dix questions déjà posées : il n'en reste que deux de nouvelles.
      const dejaPosees = enonces(QUESTIONS.slice(0, 10));
      const { questions, questionsPosees } = tirerQuestions(QUESTIONS, dejaPosees, alea);
      const tirees = enonces(questions);

      assert.ok(tirees.includes(QUESTIONS[10].question), `graine ${graine}`);
      assert.ok(tirees.includes(QUESTIONS[11].question), `graine ${graine}`);
      assert.equal(new Set(tirees).size, QUESTIONS_PAR_MANCHE, `graine ${graine}`);
      for (const recente of dejaPosees.slice(-QUESTIONS_PAR_MANCHE)) {
        assert.ok(!tirees.includes(recente), `graine ${graine} : ${recente} reposée`);
      }
      assert.deepEqual([...questionsPosees].sort(), [...tirees].sort());
    });
  });

  it('en repartant pour un tour, garde l’historique des questions hors de la liste', () => {
    pourChaqueGraine((alea, graine) => {
      // Les questions d'une autre famille, non cochée, et une liste presque épuisée.
      const autreFamille = ['Une question d’une autre famille ?', 'Une autre encore ?'];
      const dejaPosees = [autreFamille[0], ...enonces(QUESTIONS.slice(0, 10)), autreFamille[1]];
      const { questions, questionsPosees } = tirerQuestions(QUESTIONS, dejaPosees, alea);
      const tirees = enonces(questions);

      assert.equal(new Set(tirees).size, QUESTIONS_PAR_MANCHE, `graine ${graine}`);
      assert.deepEqual(questionsPosees, [...autreFamille, ...tirees], `graine ${graine}`);
    });
  });

  it('en repartant pour un tour, ne reprend pas la manche d’avant de la liste, même suivie d’autres familles', () => {
    pourChaqueGraine((alea, graine) => {
      const autreFamille = Array.from({ length: 5 }, (_, i) => `Autre famille ${i} ?`);
      const dejaPosees = [...enonces(QUESTIONS.slice(0, 10)), ...autreFamille];
      const tirees = enonces(tirerQuestions(QUESTIONS, dejaPosees, alea).questions);
      for (const recente of enonces(QUESTIONS.slice(5, 10))) {
        assert.ok(!tirees.includes(recente), `graine ${graine} : ${recente} reposée`);
      }
    });
  });

  it('ignore dans l’historique les questions qui ne sont plus dans la liste', () => {
    pourChaqueGraine((alea) => {
      const dejaPosees = ['Une question retirée ?', ...enonces(QUESTIONS.slice(0, 7))];
      const tirees = enonces(tirerQuestions(QUESTIONS, dejaPosees, alea).questions);
      assert.deepEqual([...tirees].sort(), enonces(QUESTIONS.slice(7)).sort());
    });
  });

  it('refuse une liste de moins de 5 questions', () => {
    assert.throws(
      () => tirerQuestions(QUESTIONS.slice(0, 4), [], mulberry32(1)),
      erreurDeCode('PAS_ASSEZ_DE_QUESTIONS'),
    );
  });
});

describe('bonnesReponses', () => {
  const posees = figer(
    [0, 1, 2, 0, 1].map((bonne, i) => ({ question: `Q${i}`, choix: ['a', 'b', 'c'], bonne })),
  );

  it('compte les réponses données à la place de la bonne', () => {
    assert.equal(bonnesReponses(posees, [0, 1, 2, 0, 1]), 5);
    assert.equal(bonnesReponses(posees, [1, 2, 0, 1, 2]), 0);
    assert.equal(bonnesReponses(posees, [0, 0, 2, 2, 1]), 3);
  });

  it('compte aussi un quiz pas encore fini', () => {
    assert.equal(bonnesReponses(posees, []), 0);
    assert.equal(bonnesReponses(posees, [0, 1]), 2);
  });
});
