import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THEMES_DE_1_A_10 } from './donnees';

const brut = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/themes.json', import.meta.url)), 'utf8'),
) as { themes: unknown[] };

describe('THEMES_DE_1_A_10', () => {
  it('reprend exactement les thèmes de themes.json', () => {
    assert.deepEqual(THEMES_DE_1_A_10, brut.themes);
  });

  it('suffit à cinq manches sans rejouer un thème', () => {
    assert.ok(THEMES_DE_1_A_10.length >= 5);
  });
});
