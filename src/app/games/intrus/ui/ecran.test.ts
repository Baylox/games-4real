import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleDeLEcran } from './ecran';
import type { VuePartie } from './vue-partie';

const vue = (morceau: object): VuePartie => morceau as VuePartie;

describe('cleDeLEcran', () => {
  it('change d’une étape à l’autre et d’un tour à l’autre', () => {
    const cles = [
      cleDeLEcran(vue({ phase: 'distribution', joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'indices', tour: 1 })),
      cleDeLEcran(vue({ phase: 'vote', tour: 1 })),
      cleDeLEcran(vue({ phase: 'revelation', joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'indices', tour: 2 })),
      cleDeLEcran(vue({ phase: 'vote', tour: 2 })),
      cleDeLEcran(vue({ phase: 'devinette', devinette: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'fin' })),
    ];
    assert.equal(new Set(cles).size, cles.length);
  });

  it('change quand le téléphone passe au joueur suivant ou qu’un autre joueur est révélé', () => {
    assert.notEqual(
      cleDeLEcran(vue({ phase: 'distribution', joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'distribution', joueur: { id: 1 } })),
    );
    assert.notEqual(
      cleDeLEcran(vue({ phase: 'revelation', joueur: { id: 2 } })),
      cleDeLEcran(vue({ phase: 'revelation', joueur: { id: 3 } })),
    );
  });

  it('ne change pas quand le joueur lit son mot ou que le minuteur du vote avance', () => {
    assert.equal(
      cleDeLEcran(vue({ phase: 'distribution', joueur: { id: 2, motVu: false } })),
      cleDeLEcran(vue({ phase: 'distribution', joueur: { id: 2, motVu: true } })),
    );
    assert.equal(
      cleDeLEcran(vue({ phase: 'vote', tour: 3, finDiscussion: null })),
      cleDeLEcran(vue({ phase: 'vote', tour: 3, finDiscussion: 1_700_000_000_000 })),
    );
  });
});
