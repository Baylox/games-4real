import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MANCHES_POSSIBLES } from '../domaine/configuration';
import { QUESTIONS_PAR_MANCHE } from '../domaine/questions';
import { QUESTIONS_COMPLICE } from './donnees';

const brut = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/questions.json', import.meta.url)), 'utf8'),
) as { questions: unknown[] };

describe('QUESTIONS_COMPLICE', () => {
  it('reprend exactement les questions de questions.json', () => {
    assert.deepEqual(QUESTIONS_COMPLICE, brut.questions);
  });

  it('suffit à la plus longue partie sans reposer une question', () => {
    assert.ok(QUESTIONS_COMPLICE.length >= Math.max(...MANCHES_POSSIBLES) * QUESTIONS_PAR_MANCHE);
  });
});
