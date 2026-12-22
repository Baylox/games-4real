import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHEMIN = fileURLToPath(new URL('./questions.json', import.meta.url));

/** Une partie à dix joueurs en pose trente : deux parties de suite n'en répètent aucune. */
const MINIMUM_DE_QUESTIONS = 60;
/** Au-delà, la question ne tient plus au-dessus de « C’est moi » en grand texte. */
const LONGUEUR_MAXIMALE = 90;
/** Un mot plus long serait coupé lettre par lettre sur un écran de 360 px en grand texte. */
const LONGUEUR_MAXIMALE_D_UN_MOT = 14;
/** Une réponse qui se compte pousserait la table à dire des nombres, ce que la règle interdit. */
const APPELLE_UN_NOMBRE = /\d|combien|quel âge|quelle heure|quelle année/iu;

const questions = (): string[] =>
  (JSON.parse(readFileSync(CHEMIN, 'utf8')) as { questions: string[] }).questions;

const normaliser = (question: string): string =>
  question
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

describe('données questions.json', () => {
  it('compte assez de questions pour deux grandes parties', () => {
    assert.ok(questions().length >= MINIMUM_DE_QUESTIONS, `${questions().length} questions`);
  });

  it('demande toujours qui, à cette table : tout le monde a un avis', () => {
    for (const question of questions()) {
      assert.match(question, /^Qui de nous /u, question);
      assert.match(question, /\u00a0\?$/u, question);
    }
  });

  it('n’appelle aucun nombre en réponse', () => {
    for (const question of questions()) {
      assert.doesNotMatch(question, APPELLE_UN_NOMBRE, question);
    }
  });

  it('tient à l’écran, en grand texte compris', () => {
    for (const question of questions()) {
      assert.ok(question.length <= LONGUEUR_MAXIMALE, question);
      for (const mot of question.split(/[ \u00a0-]/u)) {
        assert.ok(mot.length <= LONGUEUR_MAXIMALE_D_UN_MOT, `${mot} : ${question}`);
      }
    }
  });

  it('soigne la typographie et ne se répète pas', () => {
    for (const question of questions()) {
      assert.doesNotMatch(question, /'| {2}/u, question);
    }
    assert.equal(new Set(questions().map(normaliser)).size, questions().length);
  });
});
