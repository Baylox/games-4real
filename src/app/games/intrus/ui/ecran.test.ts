import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cleDeLEcran } from './ecran';
import type { VuePartie } from './vue-partie';

const vue = (morceau: object): VuePartie => morceau as VuePartie;

describe('cleDeLEcran', () => {
  it('change d’une étape à l’autre et d’un tour à l’autre', () => {
    const cles = [
      cleDeLEcran(vue({ phase: 'distribution', joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'indices', tour: 1, parole: null })),
      cleDeLEcran(vue({ phase: 'indices', tour: 1, parole: {} })),
      cleDeLEcran(vue({ phase: 'vote', tour: 1 })),
      cleDeLEcran(vue({ phase: 'revelation', joueur: { id: 0 } })),
      cleDeLEcran(vue({ phase: 'indices', tour: 2, parole: null })),
      cleDeLEcran(vue({ phase: 'vote', tour: 2 })),
      cleDeLEcran(vue({ phase: 'devinette', devinette: { id: 0, verification: null } })),
      cleDeLEcran(vue({ phase: 'devinette', devinette: { id: 0, verification: {} } })),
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

  it('change à chaque étape du vote secret et à chaque votant, mais pas pendant la discussion', () => {
    const secret = (etat: object): string =>
      cleDeLEcran(vue({ phase: 'vote', tour: 1, finDiscussion: null, secret: etat }));
    const cles = [
      secret({ etape: 'discussion' }),
      secret({ etape: 'passage', votant: { id: 0 }, rang: 1, revote: false }),
      secret({ etape: 'bulletin', votant: { id: 0 }, revote: false }),
      secret({ etape: 'passage', votant: { id: 1 }, rang: 2, revote: false }),
      secret({ etape: 'bulletin', votant: { id: 1 }, revote: false }),
      secret({ etape: 'depouillement' }),
      secret({ etape: 'passage', votant: { id: 0 }, rang: 1, revote: true }),
      secret({ etape: 'bulletin', votant: { id: 0 }, revote: true }),
    ];
    assert.equal(new Set(cles).size, cles.length);
    assert.equal(
      secret({ etape: 'discussion' }),
      cleDeLEcran(vue({ phase: 'vote', tour: 1, finDiscussion: null, secret: null })),
    );
  });

  it('ne change pas quand la parole passe d’un joueur à l’autre aux indices chronométrés', () => {
    assert.equal(
      cleDeLEcran(vue({ phase: 'indices', tour: 2, parole: { joueur: { id: 0 } } })),
      cleDeLEcran(vue({ phase: 'indices', tour: 2, parole: { joueur: { id: 3 } } })),
    );
  });
});
