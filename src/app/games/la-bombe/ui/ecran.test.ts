import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleDeLEcran } from './ecran';
import type { VuePartie } from './vue-partie';

const vue = (morceau: object): VuePartie => morceau as VuePartie;

describe('cleDeLEcran', () => {
  it('change d’une étape à l’autre et d’une manche à l’autre', () => {
    const cles = [
      cleDeLEcran(vue({ phase: 'passage', manche: 1 })),
      cleDeLEcran(vue({ phase: 'meche', manche: 1 })),
      cleDeLEcran(vue({ phase: 'explosion', manche: 1 })),
      cleDeLEcran(vue({ phase: 'passage', manche: 2 })),
      cleDeLEcran(vue({ phase: 'meche', manche: 2 })),
      cleDeLEcran(vue({ phase: 'explosion', manche: 2 })),
      cleDeLEcran(vue({ phase: 'fin' })),
    ];
    assert.equal(new Set(cles).size, cles.length);
  });

  it('ne change pas quand le téléphone passe de main en main, mèche allumée', () => {
    assert.equal(
      cleDeLEcran(vue({ phase: 'meche', manche: 2, joueur: { id: 0 }, suivant: { id: 1 } })),
      cleDeLEcran(vue({ phase: 'meche', manche: 2, joueur: { id: 1 }, suivant: { id: 2 } })),
    );
  });
});
