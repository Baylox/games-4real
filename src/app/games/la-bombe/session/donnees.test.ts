import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FAMILLES_BOMBE, THEMES_BOMBE, themesAJouer } from './donnees';

const brut = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/themes.json', import.meta.url)), 'utf8'),
) as { familles: { id: string; nom: string; themes: string[] }[] };

const petits = (): readonly string[] =>
  brut.familles.find((famille) => famille.id === 'pour-les-petits')?.themes ?? [];

describe('FAMILLES_BOMBE', () => {
  it('reprend exactement les familles de themes.json', () => {
    assert.deepEqual(FAMILLES_BOMBE, brut.familles);
  });
});

describe('THEMES_BOMBE', () => {
  it('réunit les thèmes de toutes les familles, dans l’ordre du fichier', () => {
    assert.deepEqual(
      THEMES_BOMBE,
      brut.familles.flatMap((famille) => famille.themes),
    );
  });

  it('suffit à dix manches sans rejouer un thème', () => {
    assert.ok(THEMES_BOMBE.length >= 10);
  });
});

describe('themesAJouer', () => {
  const prenoms = ['Alice', 'Bruno', 'Chloé'];

  it('ne propose que les thèmes pour les petits quand c’est la seule famille cochée', () => {
    assert.deepEqual(
      themesAJouer({ prenoms, manches: 3, familles: ['pour-les-petits'] }),
      petits(),
    );
  });

  it('propose tous les thèmes à une session enregistrée avant les familles', () => {
    assert.deepEqual(themesAJouer({ prenoms, manches: 3 }), THEMES_BOMBE);
  });

  it('pour les petits, suffit à dix manches sans rejouer un thème', () => {
    assert.ok(petits().length >= 10);
  });
});
