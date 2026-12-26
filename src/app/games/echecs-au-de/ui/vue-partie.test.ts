import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Teinte } from '../../../shared/ui/teintes';
import { toujours } from '../domaine/aides-test';
import {
  auTourDeBruno,
  cavalierTire,
  DEBUT,
  demarrer,
  HASARD,
  PLUS_TARD,
} from '../session/aides-test';
import { declarerFin, lancerLeDe, relancer } from '../session/session';
import type { SessionEchecsAuDe } from '../session/types';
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

  it('montre la fin : le vainqueur et les tours joués', () => {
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
        { id: 0, prenom: 'Léa', teinte: 'or', camp: 'blancs' },
        { id: 1, prenom: 'Bruno', teinte: 'sapin', camp: 'noirs' },
      ],
    });
  });
});

/** Léa tire Pion, puis relance `fois` fois : le dé donne chaque fois la première pièce restante. */
function apresRelances(fois: number): SessionEchecsAuDe {
  let session = lancerLeDe(demarrer(), HASARD.pion, DEBUT);
  for (let relance = 1; relance <= fois; relance += 1) {
    session = relancer(session, toujours(0), DEBUT + relance * PLUS_TARD);
  }
  return session;
}

describe('la relance', () => {
  it('n’est pas proposée avant le lancer', () => {
    const vue = vueDeLaPartie(demarrer(), teinteDe);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.relancePossible, false);
  });

  it('reste proposée tant que moins de cinq pièces sont écartées', () => {
    for (const fois of [0, 1, 4]) {
      const vue = vueDeLaPartie(apresRelances(fois), teinteDe);

      if (vue.phase !== 'tour') throw new Error('tour attendu');
      assert.equal(vue.relancePossible, true, `${fois} relance(s)`);
    }
  });

  it('n’est plus proposée une fois la sixième pièce imposée', () => {
    const vue = vueDeLaPartie(apresRelances(5), teinteDe);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.piece?.piece, 'roi');
    assert.equal(vue.relancePossible, false);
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
