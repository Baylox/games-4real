import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from './aides-test';
import { famillesCochees, famillesEcartees, questionsDesFamilles } from './familles';
import type { FamilleDeQuestions } from './familles';
import type { Question } from './types';

const question = (enonce: string): Question => ({
  question: enonce,
  choix: ['Oui', 'Non', 'Peut-être'],
  reponse: 'Oui',
});

const FAMILLES: readonly FamilleDeQuestions[] = figer([
  {
    id: 'sciences',
    nom: 'Sciences',
    questions: [question('Première ?'), question('Deuxième ?')],
  },
  { id: 'histoire', nom: 'Histoire', questions: [question('Troisième ?')] },
  { id: 'geographie', nom: 'Géographie', questions: [question('Capitale ?')] },
]);

const TOUTES = FAMILLES.map((famille) => famille.id);

const enonces = (questions: readonly Question[]): string[] => questions.map((une) => une.question);

describe('questions des familles cochées', () => {
  it('ne garde que les questions des familles cochées, dans l’ordre des familles', () => {
    assert.deepEqual(enonces(questionsDesFamilles(FAMILLES, ['geographie', 'histoire'])), [
      'Troisième ?',
      'Capitale ?',
    ]);
  });

  it('ne garde que les questions de géographie quand c’est la seule famille cochée', () => {
    assert.deepEqual(enonces(questionsDesFamilles(FAMILLES, ['geographie'])), ['Capitale ?']);
  });

  it('prend toutes les familles quand la configuration n’en dit rien (session d’avant les familles)', () => {
    assert.deepEqual(enonces(questionsDesFamilles(FAMILLES, undefined)), [
      'Première ?',
      'Deuxième ?',
      'Troisième ?',
      'Capitale ?',
    ]);
  });

  it('ignore une famille qui n’existe plus', () => {
    assert.deepEqual(enonces(questionsDesFamilles(FAMILLES, ['retiree', 'histoire'])), [
      'Troisième ?',
    ]);
  });

  it('reprend toutes les questions si aucune des familles retenues n’existe encore', () => {
    assert.equal(questionsDesFamilles(FAMILLES, ['retiree']).length, 4);
  });

  it('ne rend rien quand aucune famille n’est cochée', () => {
    assert.deepEqual(questionsDesFamilles(FAMILLES, []), []);
  });
});

describe('familles cochées mémorisées', () => {
  it('coche tout ce qui n’a pas été écarté, dans l’ordre des familles', () => {
    assert.deepEqual(famillesCochees(TOUTES, ['histoire']), ['sciences', 'geographie']);
    assert.deepEqual(famillesCochees(TOUTES, []), TOUTES);
  });

  it('coche d’office une famille ajoutée depuis le dernier choix', () => {
    assert.deepEqual(famillesCochees([...TOUTES, 'nouvelle'], ['histoire']), [
      'sciences',
      'geographie',
      'nouvelle',
    ]);
  });

  it('se souvient des familles décochées, sans les familles inconnues', () => {
    assert.deepEqual(famillesEcartees(TOUTES, ['geographie', 'inconnue']), [
      'sciences',
      'histoire',
    ]);
    assert.deepEqual(famillesEcartees(TOUTES, TOUTES), []);
    assert.deepEqual(famillesEcartees(TOUTES, []), TOUTES);
  });
});
