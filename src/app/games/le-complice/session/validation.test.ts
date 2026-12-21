import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer, mulberry32, prenoms, QUESTIONS } from '../domaine/aides-test';
import { poserQuestion } from '../domaine/questions';
import {
  auVote,
  demarrer,
  jouerJusquALaFin,
  jouerLaManche,
  lireLesRoles,
  repondreAuQuiz,
  suivante,
} from './aides-test';
import { commencerLeQuiz, repondre, voirRole, voter } from './session';
import type { SessionComplice } from './types';
import { estSessionComplice } from './validation';

const copie = (session: SessionComplice): Record<string, unknown> =>
  JSON.parse(JSON.stringify(session)) as Record<string, unknown>;

const ROLES = demarrer({ prenoms: prenoms(4), manches: 3 });
const ROLE_VU = figer(voirRole(ROLES));
const PASSAGE = lireLesRoles(ROLES);
const QUESTION = figer(repondre(figer(commencerLeQuiz(PASSAGE)), 1));
const SCORES = repondreAuQuiz(PASSAGE);
const VOTE = auVote(SCORES);
const VOTE_ENTAME = figer(voter(VOTE, 2));
const REVELATION = jouerLaManche(ROLES);
const DEUXIEME_MANCHE = suivante(REVELATION);
const FIN = jouerJusquALaFin(ROLES);

const TOUTES = [
  ROLES,
  ROLE_VU,
  PASSAGE,
  QUESTION,
  SCORES,
  VOTE,
  VOTE_ENTAME,
  REVELATION,
  DEUXIEME_MANCHE,
  FIN,
];

describe('estSessionComplice', () => {
  it('accepte une session relue à chaque étape', () => {
    for (const session of TOUTES) {
      assert.equal(estSessionComplice(copie(session)), true, JSON.stringify(session.etape));
    }
  });

  it('refuse ce qui n’est pas une session', () => {
    for (const valeur of [null, undefined, 3, 'session', [], {}]) {
      assert.equal(estSessionComplice(valeur), false, JSON.stringify(valeur));
    }
  });

  it('refuse une autre version', () => {
    assert.equal(estSessionComplice({ ...copie(ROLES), version: 2 }), false);
  });

  it('refuse une configuration abîmée', () => {
    for (const configuration of [
      null,
      { prenoms: ['Alice', 'Bruno', 'Chloé'], manches: 3 },
      { prenoms: ['Alice', 'Bruno', 'Chloé', 4], manches: 3 },
      { prenoms: ['Alice', 'Bruno', 'Chloé', 'alice'], manches: 3 },
      { prenoms: prenoms(11), manches: 3 },
      { prenoms: prenoms(4), manches: 4 },
      { prenoms: prenoms(4) },
    ]) {
      assert.equal(
        estSessionComplice({ ...copie(ROLES), configuration }),
        false,
        JSON.stringify(configuration),
      );
    }
  });

  it('refuse une manche hors de la partie, ou un complice qui n’est pas à la table', () => {
    for (const manche of [0, 4, 1.5, '1', null]) {
      assert.equal(estSessionComplice({ ...copie(ROLES), manche }), false, String(manche));
    }
    for (const complice of [-1, 4, 0.5, '0', null]) {
      assert.equal(estSessionComplice({ ...copie(ROLES), complice }), false, String(complice));
    }
  });

  it('refuse des questions abîmées', () => {
    const [premiere] = ROLES.questions;
    for (const questions of [
      null,
      ROLES.questions.slice(0, 4),
      [...ROLES.questions.slice(1), { ...premiere, bonne: 3 }],
      [...ROLES.questions.slice(1), { ...premiere, choix: ['a', 'b'] }],
      [...ROLES.questions.slice(1), { ...premiere, question: '' }],
      [...ROLES.questions.slice(1), { ...premiere, choix: ['a', 'b', 4] }],
    ]) {
      assert.equal(
        estSessionComplice({ ...copie(ROLES), questions }),
        false,
        JSON.stringify(questions),
      );
    }
    for (const questionsPosees of [null, 'Q', [3]]) {
      assert.equal(estSessionComplice({ ...copie(ROLES), questionsPosees }), false);
    }
  });

  it('à 7 joueurs, accepte 3 questions, ou 5 pour une partie commencée avant, mais pas 4', () => {
    const grandeTable = demarrer({ prenoms: prenoms(7), manches: 3 });
    const alea = mulberry32(2);
    const poser = (nombre: number) =>
      QUESTIONS.slice(0, nombre).map((question) => poserQuestion(question, alea));
    assert.equal(estSessionComplice(copie(grandeTable)), true);
    assert.equal(estSessionComplice({ ...copie(grandeTable), questions: poser(5) }), true);
    assert.equal(estSessionComplice({ ...copie(grandeTable), questions: poser(4) }), false);
    // Jusqu'à 6 joueurs, toujours 5 questions.
    assert.equal(estSessionComplice({ ...copie(ROLES), questions: poser(3) }), false);
  });

  it('à 3 questions, refuse une quatrième réponse ou une question hors de la manche', () => {
    const quiz = figer(commencerLeQuiz(lireLesRoles(demarrer({ prenoms: prenoms(7) }))));
    const vides = Array.from({ length: 6 }, () => []);
    assert.equal(
      estSessionComplice({ ...copie(quiz), etape: { phase: 'quiz', joueur: 0, question: 3 } }),
      false,
    );
    assert.equal(
      estSessionComplice({
        ...copie(quiz),
        etape: { phase: 'quiz', joueur: 1, question: null },
        reponses: [[0, 1, 2, 0], ...vides],
      }),
      false,
    );
    assert.equal(
      estSessionComplice({
        ...copie(quiz),
        etape: { phase: 'quiz', joueur: 1, question: null },
        reponses: [[0, 1, 2], ...vides],
      }),
      true,
    );
    const revelation = jouerLaManche(demarrer({ prenoms: prenoms(7) }));
    const [jouee] = revelation.manchesJouees;
    const quatre = { ...jouee, bonnesReponses: [4, 0, 0, 0, 0, 0, 0] };
    assert.equal(estSessionComplice({ ...copie(revelation), manchesJouees: [quatre] }), false);
  });

  it('refuse des réponses abîmées ou qui ne vont pas avec l’étape', () => {
    for (const reponses of [null, [[], [], []], [[3], [], [], []], [['0'], [], [], []]]) {
      assert.equal(
        estSessionComplice({ ...copie(ROLES), reponses }),
        false,
        JSON.stringify(reponses),
      );
    }
    // Au milieu du quiz d'Alice : une seule réponse, pas deux ; personne d'autre n'a répondu.
    assert.equal(estSessionComplice({ ...copie(QUESTION), reponses: [[1, 1], [], [], []] }), false);
    assert.equal(estSessionComplice({ ...copie(QUESTION), reponses: [[1], [0], [], []] }), false);
    assert.equal(
      estSessionComplice({ ...copie(SCORES), reponses: [...SCORES.reponses.slice(1), [0]] }),
      false,
    );
  });

  it('refuse des votes abîmés ou qui ne vont pas avec l’étape', () => {
    assert.equal(estSessionComplice({ ...copie(VOTE), votes: [2] }), false);
    assert.equal(estSessionComplice({ ...copie(VOTE_ENTAME), votes: [] }), false);
    assert.equal(estSessionComplice({ ...copie(VOTE_ENTAME), votes: [0] }), false);
    assert.equal(estSessionComplice({ ...copie(VOTE_ENTAME), votes: [4] }), false);
    assert.equal(estSessionComplice({ ...copie(ROLES), votes: [1] }), false);
  });

  it('refuse une étape inconnue ou abîmée', () => {
    for (const etape of [
      null,
      {},
      { phase: 'devinette' },
      { phase: 'roles', joueur: 4, vu: false },
      { phase: 'roles', joueur: 0 },
      { phase: 'quiz', joueur: 0, question: 5 },
      { phase: 'quiz', joueur: 0 },
      { phase: 'vote', joueur: 1 },
    ]) {
      assert.equal(estSessionComplice({ ...copie(ROLES), etape }), false, JSON.stringify(etape));
    }
  });

  it('refuse des manches jouées qui ne vont pas avec la manche en cours', () => {
    assert.equal(estSessionComplice({ ...copie(REVELATION), manchesJouees: [] }), false);
    assert.equal(
      estSessionComplice({ ...copie(ROLES), manchesJouees: REVELATION.manchesJouees }),
      false,
    );
    const [manche] = REVELATION.manchesJouees;
    for (const abimee of [
      { ...manche, complice: 7 },
      { ...manche, bonnesReponses: [6, 0, 0, 0] },
      { ...manche, votes: [0, 0, 0, 0] },
    ]) {
      assert.equal(
        estSessionComplice({ ...copie(REVELATION), manchesJouees: [abimee] }),
        false,
        JSON.stringify(abimee),
      );
    }
  });

  it('refuse une fin de partie avant la dernière manche', () => {
    assert.equal(estSessionComplice({ ...copie(REVELATION), etape: { phase: 'fin' } }), false);
  });

  it('reprend une session enregistrée avant les familles de questions', () => {
    const ancienne = copie(PASSAGE);
    assert.equal('familles' in (ancienne['configuration'] as object), false);
    assert.equal(estSessionComplice(ancienne), true);
  });

  it('accepte une session qui retient ses familles de questions', () => {
    const session = demarrer({ prenoms: prenoms(4), manches: 3, familles: ['geographie'] });
    assert.equal(estSessionComplice(copie(session)), true);
  });

  it('reprend une partie lancée avec l’ancienne famille « Pour les petits »', () => {
    const session = demarrer({ prenoms: prenoms(4), manches: 3, familles: ['pour-les-petits'] });
    assert.equal(estSessionComplice(copie(session)), true);
  });

  it('refuse des familles abîmées ou vides', () => {
    for (const familles of [null, 'geographie', [3], []]) {
      assert.equal(
        estSessionComplice({
          ...copie(PASSAGE),
          configuration: { prenoms: prenoms(4), manches: 3, familles },
        }),
        false,
        JSON.stringify(familles),
      );
    }
  });

  it('reprend une session enregistrée avant « Complice démasqué, complice ruiné »', () => {
    const ancienne = copie(FIN);
    assert.equal('compliceDemasqueRuine' in (ancienne['configuration'] as object), false);
    assert.equal(estSessionComplice(ancienne), true);
  });

  it('accepte une session avec « Complice démasqué, complice ruiné », cochée ou non', () => {
    for (const compliceDemasqueRuine of [true, false]) {
      const session = demarrer({ prenoms: prenoms(4), manches: 3, compliceDemasqueRuine });
      assert.equal(estSessionComplice(copie(jouerJusquALaFin(session))), true);
    }
  });

  it('refuse une valeur abîmée de « Complice démasqué, complice ruiné »', () => {
    for (const compliceDemasqueRuine of ['oui', 1, null]) {
      assert.equal(
        estSessionComplice({
          ...copie(PASSAGE),
          configuration: { prenoms: prenoms(4), manches: 3, compliceDemasqueRuine },
        }),
        false,
        JSON.stringify(compliceDemasqueRuine),
      );
    }
  });
});
