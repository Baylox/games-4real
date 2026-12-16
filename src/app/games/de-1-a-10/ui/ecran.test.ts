import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleDeLEcran } from './ecran';
import type { VuePartie } from './vue-partie';

const vue = (morceau: object): VuePartie => morceau as VuePartie;

describe('cleDeLEcran', () => {
  it('change d’une étape à l’autre et d’une manche à l’autre', () => {
    const cles = [
      cleDeLEcran(vue({ phase: 'lecture', manche: 1, joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'reponses', manche: 1 })),
      cleDeLEcran(vue({ phase: 'rangement', manche: 1 })),
      cleDeLEcran(vue({ phase: 'revelation', manche: 1 })),
      cleDeLEcran(vue({ phase: 'lecture', manche: 2, joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'fin' })),
    ];
    assert.equal(new Set(cles).size, cles.length);
  });

  it('change quand le téléphone passe au lecteur suivant', () => {
    assert.notEqual(
      cleDeLEcran(vue({ phase: 'lecture', manche: 1, joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'lecture', manche: 1, joueur: { id: 1 } })),
    );
  });

  it('ne change pas quand le lecteur regarde son numéro ou que le capitaine range', () => {
    assert.equal(
      cleDeLEcran(vue({ phase: 'lecture', manche: 1, joueur: { id: 2, vu: false } })),
      cleDeLEcran(vue({ phase: 'lecture', manche: 1, joueur: { id: 2, vu: true } })),
    );
    assert.equal(
      cleDeLEcran(vue({ phase: 'rangement', manche: 3, joueurs: [{ id: 0 }, { id: 1 }] })),
      cleDeLEcran(vue({ phase: 'rangement', manche: 3, joueurs: [{ id: 1 }, { id: 0 }] })),
    );
  });
});
