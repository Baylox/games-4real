import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FAMILLES_BOMBE, THEMES_BOMBE, themesAJouer } from './donnees';

const brut = JSON.parse(
  readFileSync(fileURLToPath(new URL('../data/themes.json', import.meta.url)), 'utf8'),
) as { familles: { id: string; nom: string; themes: string[] }[] };

const voyages = (): readonly string[] =>
  brut.familles.find((famille) => famille.id === 'voyages')?.themes ?? [];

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

  it('ne propose que les thèmes de la seule famille cochée', () => {
    assert.deepEqual(themesAJouer({ prenoms, manches: 3, familles: ['voyages'] }), voyages());
  });

  it('propose tous les thèmes à une partie enregistrée qui ne gardait que « Pour les petits », retirée', () => {
    assert.deepEqual(
      themesAJouer({ prenoms, manches: 3, familles: ['pour-les-petits'] }),
      THEMES_BOMBE,
    );
  });

  it('ignore « Pour les petits » dans une partie enregistrée qui gardait aussi d’autres familles', () => {
    assert.deepEqual(
      themesAJouer({ prenoms, manches: 3, familles: ['voyages', 'pour-les-petits'] }),
      voyages(),
    );
  });

  it('propose tous les thèmes à une session enregistrée avant les familles', () => {
    assert.deepEqual(themesAJouer({ prenoms, manches: 3 }), THEMES_BOMBE);
  });
});
