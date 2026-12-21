import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Teinte } from '../../../shared/ui/teintes';
import { auTourDeBruno, cavalierTire, demarrer } from '../session/aides-test';
import { declarerFin } from '../session/session';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const teinteDe = (prenom: string): Teinte => (prenom === 'Léa' ? 'or' : 'sapin');

describe('la vue de la partie', () => {
  it('montre qui a le trait, avant le lancer : pas de pièce', () => {
    const vue = vueDeLaPartie(demarrer(), teinteDe);

    assert.equal(vue.phase, 'tour');
    if (vue.phase !== 'tour') return;
    assert.deepEqual(vue.auTrait, { id: 0, prenom: 'Léa', teinte: 'or', camp: 'blancs' });
    assert.equal(vue.piece, null);
    assert.equal(vue.tours, 0);
    assert.deepEqual(
      vue.joueurs.map(({ prenom, camp, auTrait }) => [prenom, camp, auTrait]),
      [
        ['Léa', 'blancs', true],
        ['Bruno', 'noirs', false],
      ],
    );
  });

  it('montre la pièce tirée, avec le symbole de la couleur du joueur', () => {
    const vue = vueDeLaPartie(cavalierTire(), teinteDe);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.deepEqual(vue.piece, {
      piece: 'cavalier',
      nom: 'Cavalier',
      symbole: '♘\uFE0E',
      annonce: 'Léa doit jouer un cavalier.',
    });
  });

  it('passe à Bruno, avec les noirs, après le coup de Léa', () => {
    const vue = vueDeLaPartie(auTourDeBruno(), teinteDe);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.auTrait.prenom, 'Bruno');
    assert.equal(vue.auTrait.camp, 'noirs');
    assert.equal(vue.tours, 1);
  });

  it('montre la fin : le vainqueur, les tours joués et les points', () => {
    const vue = vueDeLaPartie(
      declarerFin(auTourDeBruno(), { comment: 'victoire', gagnant: 1 }),
      teinteDe,
    );

    assert.deepEqual(vue, {
      phase: 'fin',
      comment: 'victoire',
      gagnant: 'Bruno',
      tours: 1,
      joueurs: [
        { id: 0, prenom: 'Léa', teinte: 'or', camp: 'blancs', points: 0 },
        { id: 1, prenom: 'Bruno', teinte: 'sapin', camp: 'noirs', points: 3 },
      ],
    });
  });
});

describe('l’écran affiché', () => {
  it('reste le même écran du premier au dernier tour, puis change pour la fin', () => {
    assert.equal(cleDeLEcran(vueDeLaPartie(demarrer(), teinteDe), false), 'de');
    assert.equal(cleDeLEcran(vueDeLaPartie(cavalierTire(), teinteDe), false), 'de');
    assert.equal(cleDeLEcran(vueDeLaPartie(auTourDeBruno(), teinteDe), true), 'declaration');
    assert.equal(
      cleDeLEcran(vueDeLaPartie(declarerFin(demarrer(), { comment: 'nulle' }), teinteDe), true),
      'fin',
    );
  });
});
