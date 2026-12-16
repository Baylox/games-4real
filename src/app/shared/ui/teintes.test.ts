import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { accorderCouleurs, NOMBRE_DE_COULEURS } from '../../core/joueurs/couleurs';
import { TEINTES, teinteDuPrenom } from './teintes';

describe('teinteDuPrenom', () => {
  it('a une teinte pour chaque couleur de joueur', () => {
    assert.equal(TEINTES.length, NOMBRE_DE_COULEURS);
  });

  it('attribue d’abord l’or, la griotte, le sapin puis le givre', () => {
    const prenoms = ['Alice', 'Bruno', 'Chloé', 'David'];
    const couleurs = accorderCouleurs(prenoms, []);
    assert.deepEqual(
      prenoms.map((prenom) => teinteDuPrenom(couleurs, prenom)),
      ['or', 'griotte', 'sapin', 'givre'],
    );
  });

  it('donne une teinte différente à chacun des sept premiers inscrits', () => {
    const prenoms = TEINTES.map((_, position) => `Joueur ${position}`);
    const couleurs = accorderCouleurs(prenoms, []);
    assert.equal(new Set(prenoms.map((prenom) => teinteDuPrenom(couleurs, prenom))).size, 7);
  });

  it('suit le joueur et non sa place, sans tenir compte de la casse', () => {
    const couleurs = accorderCouleurs(['Alice', 'Bruno', 'Chloé'], []);
    const tournees = accorderCouleurs(['Chloé', 'Alice', 'Bruno'], couleurs);
    assert.equal(teinteDuPrenom(tournees, 'chloé'), 'sapin');
    assert.equal(teinteDuPrenom(tournees, 'Alice'), 'or');
  });

  it('reste définie pour un prénom inconnu', () => {
    assert.ok(TEINTES.includes(teinteDuPrenom([], 'Inconnu')));
  });
});
