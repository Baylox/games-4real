import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from './aides-test';
import { famillesCochees, famillesEcartees, themesDesFamilles } from './familles';
import type { FamilleDeThemes } from './familles';

const FAMILLES: readonly FamilleDeThemes[] = figer([
  { id: 'a-table', nom: 'À table', themes: ['Un fruit', 'Un dessert'] },
  { id: 'voyages', nom: 'Voyages', themes: ['Une capitale'] },
  { id: 'pour-les-petits', nom: 'Pour les petits', themes: ['Une couleur', 'Un jouet'] },
]);

const TOUTES = FAMILLES.map((famille) => famille.id);

describe('thèmes des familles cochées', () => {
  it('ne garde que les thèmes des familles cochées, dans l’ordre des familles', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, ['pour-les-petits', 'a-table']), [
      'Un fruit',
      'Un dessert',
      'Une couleur',
      'Un jouet',
    ]);
  });

  it('ne garde que les thèmes pour les petits quand c’est la seule famille cochée', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, ['pour-les-petits']), ['Une couleur', 'Un jouet']);
  });

  it('prend toutes les familles quand la configuration n’en dit rien (session d’avant les familles)', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, undefined), [
      'Un fruit',
      'Un dessert',
      'Une capitale',
      'Une couleur',
      'Un jouet',
    ]);
  });

  it('ignore une famille qui n’existe plus', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, ['retiree', 'voyages']), ['Une capitale']);
  });

  it('reprend tous les thèmes si aucune des familles retenues n’existe encore', () => {
    assert.equal(themesDesFamilles(FAMILLES, ['retiree']).length, 5);
  });

  it('ne rend rien quand aucune famille n’est cochée', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, []), []);
  });
});

describe('familles cochées mémorisées', () => {
  it('coche tout ce qui n’a pas été écarté, dans l’ordre des familles', () => {
    assert.deepEqual(famillesCochees(TOUTES, ['voyages']), ['a-table', 'pour-les-petits']);
    assert.deepEqual(famillesCochees(TOUTES, []), TOUTES);
  });

  it('coche d’office une famille ajoutée depuis le dernier choix', () => {
    assert.deepEqual(famillesCochees([...TOUTES, 'nouvelle'], ['voyages']), [
      'a-table',
      'pour-les-petits',
      'nouvelle',
    ]);
  });

  it('se souvient des familles décochées, sans les familles inconnues', () => {
    assert.deepEqual(famillesEcartees(TOUTES, ['pour-les-petits', 'inconnue']), [
      'a-table',
      'voyages',
    ]);
    assert.deepEqual(famillesEcartees(TOUTES, TOUTES), []);
    assert.deepEqual(famillesEcartees(TOUTES, []), TOUTES);
  });
});
