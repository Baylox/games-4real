import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { TEINTES, teinteDuJoueur, teinteDuPrenom } from './teintes';

describe('teinteDuJoueur', () => {
  it('attribue d’abord l’or, la griotte, le sapin puis le givre', () => {
    assert.deepEqual([0, 1, 2, 3].map(teinteDuJoueur), ['or', 'griotte', 'sapin', 'givre']);
  });

  it('donne une teinte différente à chaque joueur tant qu’il y a des teintes disponibles', () => {
    const teintes = TEINTES.map((_, position) => teinteDuJoueur(position));
    assert.equal(new Set(teintes).size, TEINTES.length);
  });

  it('recommence le cycle au-delà et ne donne jamais la même teinte à deux voisins', () => {
    for (let position = 0; position < 12; position++) {
      assert.equal(teinteDuJoueur(position + TEINTES.length), teinteDuJoueur(position));
      assert.notEqual(teinteDuJoueur(position + 1), teinteDuJoueur(position));
    }
  });

  it('reste définie pour une position inconnue', () => {
    assert.ok(TEINTES.includes(teinteDuJoueur(-1)));
  });

  it('retrouve la teinte d’un joueur d’après son prénom, sans tenir compte de la casse', () => {
    const prenoms = ['Alice', 'Bruno', 'Chloé'];
    assert.equal(teinteDuPrenom(prenoms, 'chloé'), 'sapin');
    assert.ok(TEINTES.includes(teinteDuPrenom(prenoms, 'Inconnu')));
  });
});
