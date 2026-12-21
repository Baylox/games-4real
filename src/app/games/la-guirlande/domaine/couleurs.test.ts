import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { COULEURS, estCouleur, AMPOULES } from './couleurs';

describe('les six ampoules de la guirlande', () => {
  it('sont six, dans cet ordre : rouge, vert, or, bleu, violet, orange', () => {
    assert.deepEqual(COULEURS, ['rouge', 'vert', 'or', 'bleu', 'violet', 'orange']);
    assert.deepEqual(
      AMPOULES.map((ampoule) => ampoule.couleur),
      COULEURS,
    );
  });

  it('portent chacune un nom différent, celui que lisent les lecteurs d’écran', () => {
    const noms = AMPOULES.map((ampoule) => ampoule.nom);
    assert.deepEqual(noms, [
      'Ampoule rouge',
      'Ampoule verte',
      'Ampoule or',
      'Ampoule bleue',
      'Ampoule violette',
      'Ampoule orange',
    ]);
  });

  it('se distinguent sans la couleur : un symbole différent pour chacune', () => {
    const symboles = AMPOULES.map((ampoule) => ampoule.symbole);
    assert.equal(new Set(symboles).size, COULEURS.length);
    assert.deepEqual(symboles, ['rond', 'triangle', 'etoile', 'losange', 'croix', 'carre']);
  });

  it('ont chacune une teinte d’ampoule différente', () => {
    const teintes = AMPOULES.map((ampoule) => ampoule.teinte);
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
