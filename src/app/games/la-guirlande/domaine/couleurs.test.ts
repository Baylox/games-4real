import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { COULEURS, estCouleur, PAPILLOTES } from './couleurs';

describe('les six papillotes de la guirlande', () => {
  it('sont six, dans cet ordre : rouge, vert, or, bleu, violet, orange', () => {
    assert.deepEqual(COULEURS, ['rouge', 'vert', 'or', 'bleu', 'violet', 'orange']);
    assert.deepEqual(
      PAPILLOTES.map((papillote) => papillote.couleur),
      COULEURS,
    );
  });

  it('portent chacune un nom différent, celui que lisent les lecteurs d’écran', () => {
    const noms = PAPILLOTES.map((papillote) => papillote.nom);
    assert.deepEqual(noms, [
      'Papillote rouge',
      'Papillote verte',
      'Papillote or',
      'Papillote bleue',
      'Papillote violette',
      'Papillote orange',
    ]);
  });

  it('se distinguent sans la couleur : un symbole différent pour chacune', () => {
    const symboles = PAPILLOTES.map((papillote) => papillote.symbole);
    assert.equal(new Set(symboles).size, COULEURS.length);
    assert.deepEqual(symboles, ['coeur', 'sapin', 'etoile', 'flocon', 'lune', 'cloche']);
  });

  it('ont chacune une teinte de papillote différente', () => {
    const teintes = PAPILLOTES.map((papillote) => papillote.teinte);
    assert.equal(new Set(teintes).size, COULEURS.length);
  });

  it('reconnaît ses couleurs et refuse le reste', () => {
    for (const couleur of COULEURS) {
      assert.equal(estCouleur(couleur), true, couleur);
    }
    for (const autre of ['Rouge', 'jaune', '', 0, null, undefined, ['rouge']]) {
      assert.equal(estCouleur(autre), false, String(autre));
    }
  });
});
