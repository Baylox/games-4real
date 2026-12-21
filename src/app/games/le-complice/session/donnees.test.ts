import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MANCHES_POSSIBLES } from '../domaine/configuration';
import { QUESTIONS_PAR_MANCHE } from '../domaine/questions';
import type { Question } from '../domaine/types';
import { FAMILLES_COMPLICE, QUESTIONS_COMPLICE, questionsAJouer } from './donnees';

const brut = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/questions.json', import.meta.url)), 'utf8'),
) as { familles: { id: string; nom: string; questions: Question[] }[] };

const geographie = (): readonly Question[] =>
  brut.familles.find((famille) => famille.id === 'geographie')?.questions ?? [];

/** Assez de questions pour la plus longue partie, sans en reposer une. */
const POUR_LA_PLUS_LONGUE_PARTIE = Math.max(...MANCHES_POSSIBLES) * QUESTIONS_PAR_MANCHE;

describe('FAMILLES_COMPLICE', () => {
  it('reprend exactement les familles de questions.json', () => {
    assert.deepEqual(FAMILLES_COMPLICE, brut.familles);
  });
});

describe('QUESTIONS_COMPLICE', () => {
  it('réunit les questions de toutes les familles, dans l’ordre du fichier', () => {
    assert.deepEqual(
      QUESTIONS_COMPLICE,
      brut.familles.flatMap((famille) => famille.questions),
    );
  });

  it('suffit à la plus longue partie sans reposer une question', () => {
    assert.ok(QUESTIONS_COMPLICE.length >= POUR_LA_PLUS_LONGUE_PARTIE);
  });
});

describe('questionsAJouer', () => {
  const prenoms = ['Alice', 'Bruno', 'Chloé', 'David'];

  it('ne propose que les questions de géographie quand c’est la seule famille cochée', () => {
    assert.deepEqual(
      questionsAJouer({ prenoms, manches: 3, familles: ['geographie'] }),
      geographie(),
    );
  });

  it('n’a plus de famille « Pour les petits »', () => {
    assert.ok(FAMILLES_COMPLICE.every((famille) => famille.id !== 'pour-les-petits'));
  });

  it('tire dans toutes les familles pour une partie lancée avec l’ancienne famille « Pour les petits »', () => {
    assert.deepEqual(
      questionsAJouer({ prenoms, manches: 3, familles: ['pour-les-petits'] }),
      QUESTIONS_COMPLICE,
    );
  });

  it('propose toutes les questions à une session enregistrée avant les familles', () => {
    assert.deepEqual(questionsAJouer({ prenoms, manches: 3 }), QUESTIONS_COMPLICE);
  });

  it('suffit, famille par famille, à la plus longue partie sans reposer une question', () => {
    for (const famille of FAMILLES_COMPLICE) {
      assert.ok(famille.questions.length >= POUR_LA_PLUS_LONGUE_PARTIE, famille.id);
    }
  });
});
