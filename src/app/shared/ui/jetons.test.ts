import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const jetons = readFileSync(new URL('../../../styles/_jetons.scss', import.meta.url), 'utf8');

describe('jetons de style', () => {
  it('ne se citent pas eux-mêmes : le navigateur les ignorerait, et l’animation avec', () => {
    const fautifs = [...jetons.matchAll(/(--[\w-]+):[^;]*var\(\1[,)]/g)].map(([, nom]) => nom);
    assert.deepEqual(fautifs, []);
  });

  it('ne sont déclarés qu’une fois', () => {
    const noms = [...jetons.matchAll(/^\s*(--[\w-]+):/gm)].map(([, nom]) => nom);
    assert.deepEqual(
      noms.filter((nom, rang) => noms.indexOf(nom) !== rang),
      [],
    );
  });

  it('font retourner les cartes sans rebond', () => {
    const [, ordonnees] = /--courbe-carte: cubic-bezier\(([^)]+)\)/.exec(jetons) ?? [];
    const [, y1, , y2] = ordonnees.split(',').map(Number);
    assert.ok(y1 <= 1 && y2 <= 1, ordonnees);
  });
});
