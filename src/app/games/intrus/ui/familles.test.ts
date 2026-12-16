import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DONNEES_INTRUS } from '../session/donnees';
import { rangerParFamilles } from './familles';

const categorie = (id: string) => ({ id });

describe('familles de catégories de L’intrus', () => {
  it('sépare les univers pour les fans des catégories pour tout le monde', () => {
    const familles = rangerParFamilles([
      categorie('noel-et-fetes'),
      categorie('star-wars'),
      categorie('a-table'),
      categorie('heroic-fantasy'),
      categorie('comics-et-super-heros'),
    ]);

    assert.deepEqual(familles, [
      {
        titre: 'Pour tout le monde',
        categories: [categorie('noel-et-fetes'), categorie('a-table')],
      },
      {
        titre: 'Pour les fans',
        categories: [
          categorie('star-wars'),
          categorie('heroic-fantasy'),
          categorie('comics-et-super-heros'),
        ],
      },
    ]);
  });

  it('range les mots pour les petits dans une famille à part, avant celle pour les fans', () => {
    const familles = rangerParFamilles([
      categorie('star-wars'),
      categorie('pour-les-petits'),
      categorie('a-table'),
    ]);

    assert.deepEqual(familles, [
      { titre: 'Pour tout le monde', categories: [categorie('a-table')] },
      { titre: 'Pour les petits', categories: [categorie('pour-les-petits')] },
      { titre: 'Pour les fans', categories: [categorie('star-wars')] },
    ]);
  });

  it('range une catégorie inconnue avec celles pour tout le monde', () => {
    assert.deepEqual(rangerParFamilles([categorie('nouvelle-categorie')]), [
      { titre: 'Pour tout le monde', categories: [categorie('nouvelle-categorie')] },
    ]);
  });

  it('n’affiche pas une famille vide', () => {
    assert.deepEqual(rangerParFamilles([categorie('star-wars')]), [
      { titre: 'Pour les fans', categories: [categorie('star-wars')] },
    ]);
    assert.deepEqual(rangerParFamilles([]), []);
  });

  it('range chaque catégorie du jeu dans une seule famille', () => {
    const familles = rangerParFamilles(DONNEES_INTRUS.categories);
    const rangees = familles.flatMap((famille) => famille.categories.map((c) => c.id));

    assert.deepEqual([...rangees].sort(), DONNEES_INTRUS.categories.map((c) => c.id).sort());
    assert.deepEqual(
      familles.map((famille) => [famille.titre, famille.categories.length]),
      [
        ['Pour tout le monde', 8],
        ['Pour les petits', 1],
        ['Pour les fans', 3],
      ],
    );
  });
});
