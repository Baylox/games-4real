import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figer } from './aides-test';
import { famillesCochees, famillesEcartees, themesDesFamilles } from './familles';
import type { FamilleDeThemes } from './familles';

const FAMILLES: readonly FamilleDeThemes[] = figer([
  { id: 'a-table', nom: 'À table', themes: ['Un fruit', 'Un dessert'] },
  { id: 'voyages', nom: 'Voyages', themes: ['Une capitale'] },
  { id: 'souvenirs', nom: 'Souvenirs', themes: ['Un tube des années 80', 'Un métier d’autrefois'] },
]);

const TOUTES = FAMILLES.map((famille) => famille.id);

describe('thèmes des familles cochées', () => {
  it('ne garde que les thèmes des familles cochées, dans l’ordre des familles', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, ['souvenirs', 'a-table']), [
      'Un fruit',
      'Un dessert',
      'Un tube des années 80',
      'Un métier d’autrefois',
    ]);
  });

  it('ne garde que les thèmes de la seule famille cochée', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, ['souvenirs']), [
      'Un tube des années 80',
      'Un métier d’autrefois',
    ]);
  });

  it('prend toutes les familles quand la configuration n’en dit rien (session d’avant les familles)', () => {
    assert.deepEqual(themesDesFamilles(FAMILLES, undefined), [
      'Un fruit',
      'Un dessert',
      'Une capitale',
      'Un tube des années 80',
      'Un métier d’autrefois',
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

  it('se replie sur les familles par défaut reçues, sans celles qui se cochent exprès', () => {
    const [aTable, ...autres] = FAMILLES;
    assert.deepEqual(themesDesFamilles(FAMILLES, ['retiree'], [aTable]), aTable.themes);
    assert.deepEqual(themesDesFamilles(FAMILLES, undefined, [aTable]), aTable.themes);
    assert.deepEqual(themesDesFamilles(FAMILLES, ['voyages'], autres.slice(1)), ['Une capitale']);
  });
});

describe('familles cochées mémorisées', () => {
  it('coche tout ce qui n’a pas été écarté, dans l’ordre des familles', () => {
    assert.deepEqual(famillesCochees(TOUTES, ['voyages']), ['a-table', 'souvenirs']);
    assert.deepEqual(famillesCochees(TOUTES, []), TOUTES);
  });

  it('coche d’office une famille ajoutée depuis le dernier choix', () => {
    assert.deepEqual(famillesCochees([...TOUTES, 'nouvelle'], ['voyages']), [
      'a-table',
      'souvenirs',
      'nouvelle',
    ]);
  });

  it('se souvient des familles décochées, sans les familles inconnues', () => {
    assert.deepEqual(famillesEcartees(TOUTES, ['souvenirs', 'inconnue']), ['a-table', 'voyages']);
    assert.deepEqual(famillesEcartees(TOUTES, TOUTES), []);
    assert.deepEqual(famillesEcartees(TOUTES, []), TOUTES);
  });
});
