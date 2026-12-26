import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JEUX_DE_SCENE, LISTES, QUESTIONS, REACTIONS } from '../session/donnees';
import informateur from './informateur.json';

const toutes = [...QUESTIONS, ...REACTIONS];

/** Ni la santé, ni l'argent gagné, ni le couple, ni le corps, ni la politique. */
const SUJETS_GENANTS =
  /\b(amour|amant|maîtresse|mari|femme|sexe|nu|nue|lit|poids|âge|salaire|maladie|médecin|vot(e|er|é)|dieu|honte|secret)\b/iu;

describe('les questions de l’informateur', () => {
  it('sont au moins soixante, dont vingt réactions au tuyau, toutes différentes', () => {
    assert.ok(toutes.length >= 80, String(toutes.length));
    assert.ok(REACTIONS.length >= 20, String(REACTIONS.length));
    assert.equal(new Set(toutes.map((q) => q.toLocaleLowerCase('fr'))).size, toutes.length);
  });

  it('se lisent d’un coup d’œil : huit mots au plus, bien ponctués', () => {
    for (const question of toutes) {
      assert.match(question, /^\p{Lu}.*\u00a0\?$/u, question);
      assert.doesNotMatch(question, /'/, question);
      const mots = question.split(/\s/).filter((mot) => mot !== '?');
      assert.ok(mots.length <= 8, question);
      assert.ok(Math.max(...mots.map((mot) => mot.length)) <= 14, question);
    }
  });

  it('ne gênent personne, et ne parlent pas des camps', () => {
    for (const question of toutes) {
      assert.doesNotMatch(question, SUJETS_GENANTS, question);
      assert.doesNotMatch(question, /voleur|vol\b|bande|tableau|camp/i, question);
    }
  });
});

describe('les petits jeux demandés', () => {
  it('sont au moins douze consignes courtes, à faire sans se presser', () => {
    assert.ok(JEUX_DE_SCENE.length >= 12, String(JEUX_DE_SCENE.length));
    assert.equal(new Set(JEUX_DE_SCENE).size, JEUX_DE_SCENE.length);
    for (const jeu of JEUX_DE_SCENE) {
      assert.match(jeu, /^\p{Lu}.*\.$/u, jeu);
      assert.ok(jeu.split(/\s/).length <= 8, jeu);
      assert.doesNotMatch(jeu, /vite|dépêche/i, jeu);
    }
  });
});

describe('les listes données à la session', () => {
  it('prennent chacune leur liste du fichier de l’informateur', () => {
    assert.deepEqual(LISTES.questions, informateur.questions);
    assert.deepEqual(LISTES.reactions, informateur.reactions);
    assert.deepEqual(LISTES.jeux, informateur.jeux);
  });
});
