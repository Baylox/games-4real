import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ErreurJeu } from './erreurs';
import { tirerQuestions } from './questions';

const QUESTIONS = ['A', 'B', 'C', 'D', 'E'];
const premier = (): number => 0;

describe('le tirage des questions', () => {
  it('en donne le nombre demandé, sans répétition', () => {
    const tirees = tirerQuestions(QUESTIONS, [], 4, Math.random);

    assert.equal(new Set(tirees).size, 4);
  });

  it('sert d’abord celles que la table n’a pas encore eues', () => {
    assert.deepEqual([...tirerQuestions(QUESTIONS, ['A', 'C', 'E'], 2, premier)].sort(), [
      'B',
      'D',
    ]);
  });

  it('complète avec les anciennes quand il n’en reste plus assez de nouvelles', () => {
    const tirees = tirerQuestions(QUESTIONS, ['A', 'B', 'C', 'D'], 3, premier);

    assert.equal(tirees[0], 'E');
    assert.equal(new Set(tirees).size, 3);
  });

  it('refuse un tirage plus long que le fichier', () => {
    assert.throws(
      () => tirerQuestions(QUESTIONS, [], 6, premier),
      (erreur) => erreur instanceof ErreurJeu && erreur.code === 'PAS_ASSEZ_DE_QUESTIONS',
    );
  });
});
