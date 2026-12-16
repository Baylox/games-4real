import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THEMES_BOMBE } from './donnees';

const brut = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/themes.json', import.meta.url)), 'utf8'),
) as { themes: string[] };

describe('THEMES_BOMBE', () => {
  it('reprend exactement les thèmes de themes.json', () => {
    assert.deepEqual(THEMES_BOMBE, brut.themes);
  });

  it('suffit à dix manches sans rejouer un thème', () => {
    assert.ok(THEMES_BOMBE.length >= 10);
  });
});
