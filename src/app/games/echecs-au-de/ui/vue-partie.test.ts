import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Teinte } from '../../../shared/ui/teintes';
import { toujours } from '../domaine/aides-test';
import {
  a,
  auTourDeBruno,
  cavalierTire,
  DEBUT,
  demarrer,
  demarrerAvecPendule,
  HASARD,
  MINUTE,
  penduleLancee,
  PLUS_TARD,
} from '../session/aides-test';
import {
  constaterChute,
  declarerFin,
  interrompre,
  lancerLeDe,
  mettreEnPause,
  relancer,
} from '../session/session';
import type { SessionEchecsAuDe } from '../session/types';
import { cleDeLEcran } from './ecran';
import { vueDeLaPartie } from './vue-partie';

const teinteDe = (prenom: string): Teinte => (prenom === 'Léa' ? 'or' : 'sapin');

describe('la vue de la partie', () => {
  it('montre qui a le trait, avant le lancer : pas de pièce', () => {
    const vue = vueDeLaPartie(demarrer(), teinteDe, DEBUT);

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
    const vue = vueDeLaPartie(cavalierTire(), teinteDe, DEBUT);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.deepEqual(vue.piece, {
      piece: 'cavalier',
      nom: 'Cavalier',
      symbole: '♘\uFE0E',
      annonce: 'Léa doit jouer un cavalier.',
    });
  });

  it('passe à Bruno, avec les noirs, après le coup de Léa', () => {
    const vue = vueDeLaPartie(auTourDeBruno(), teinteDe, DEBUT);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.auTrait.prenom, 'Bruno');
    assert.equal(vue.auTrait.camp, 'noirs');
    assert.equal(vue.tours, 1);
  });

  it('montre la fin : le vainqueur et les tours joués', () => {
    const vue = vueDeLaPartie(
      declarerFin(auTourDeBruno(), { comment: 'victoire', gagnant: 1 }),
      teinteDe,
      DEBUT,
    );

    assert.deepEqual(vue, {
      phase: 'fin',
      comment: 'victoire',
      gagnant: 'Bruno',
      perdant: 'Léa',
      avecPendule: false,
      tours: 1,
      joueurs: [
        { id: 0, prenom: 'Léa', teinte: 'or', camp: 'blancs', affichage: '' },
        { id: 1, prenom: 'Bruno', teinte: 'sapin', camp: 'noirs', affichage: '' },
      ],
    });
  });

  it('sans la pendule, ni temps ni attente : le dé se lance aussitôt', () => {
    const vue = vueDeLaPartie(demarrer(), teinteDe, DEBUT);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.avecPendule, false);
    assert.equal(vue.etat, 'tour');
    assert.deepEqual(
      vue.joueurs.map(({ affichage, alerte }) => [affichage, alerte]),
      [
        ['', false],
        ['', false],
      ],
    );
  });
});

describe('la pendule', () => {
  it('attend « Commencer », les blancs au trait, avec le temps de chacun', () => {
    const vue = vueDeLaPartie(demarrerAvecPendule({ minutes: [15, 5] }), teinteDe, a(0));

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.avecPendule, true);
    assert.equal(vue.etat, 'pret');
    assert.equal(vue.auTrait.prenom, 'Léa');
    assert.equal(vue.piece, null);
    assert.equal(vue.relancePossible, false);
    assert.deepEqual(
      vue.joueurs.map(({ affichage, auTrait }) => [affichage, auTrait]),
      [
        ['15:00', true],
        ['5:00', false],
      ],
    );
  });

  it('montre le temps qui s’écoule pendant le tour, et l’alerte des dix dernières secondes', () => {
    const tire = lancerLeDe(penduleLancee(), HASARD.cavalier, a(1_000));
    const vue = vueDeLaPartie(tire, teinteDe, a(5 * MINUTE - 9_500));

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.etat, 'tour');
    assert.equal(vue.piece?.piece, 'cavalier');
    assert.deepEqual(
      vue.joueurs.map(({ affichage, alerte }) => [affichage, alerte]),
      [
        ['9,5', true],
        ['5:00', false],
      ],
    );
  });

  it('en pause, garde la pièce tirée et dit si la page a été rechargée', () => {
    const tire = lancerLeDe(penduleLancee(), HASARD.cavalier, a(1_000));
    const pause = vueDeLaPartie(mettreEnPause(tire, a(10_000)), teinteDe, a(60_000));
    const rechargee = vueDeLaPartie(interrompre(tire, DEBUT + 60_000), teinteDe, a(0));

    if (pause.phase !== 'tour' || rechargee.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(pause.etat, 'pause');
    assert.equal(pause.apresRechargement, false);
    assert.equal(pause.piece?.piece, 'cavalier');
    assert.equal(pause.joueurs[0].affichage, '4:50');
    assert.equal(rechargee.apresRechargement, true);
    assert.equal(rechargee.joueurs[0].affichage, '4:00');
  });

  it('montre la fin au temps : le perdant et le temps qui restait à chacun', () => {
    const vue = vueDeLaPartie(constaterChute(penduleLancee(), a(5 * MINUTE)), teinteDe, a(0));

    if (vue.phase !== 'fin') throw new Error('fin attendue');
    assert.equal(vue.comment, 'temps');
    assert.equal(vue.gagnant, 'Bruno');
    assert.equal(vue.perdant, 'Léa');
    assert.equal(vue.avecPendule, true);
    assert.deepEqual(
      vue.joueurs.map(({ affichage }) => affichage),
      ['0,0', '5:00'],
    );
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
    const vue = vueDeLaPartie(demarrer(), teinteDe, DEBUT);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.relancePossible, false);
  });

  it('reste proposée tant que moins de cinq pièces sont écartées', () => {
    for (const fois of [0, 1, 4]) {
      const vue = vueDeLaPartie(apresRelances(fois), teinteDe, DEBUT);

      if (vue.phase !== 'tour') throw new Error('tour attendu');
      assert.equal(vue.relancePossible, true, `${fois} relance(s)`);
    }
  });

  it('n’est plus proposée une fois la sixième pièce imposée', () => {
    const vue = vueDeLaPartie(apresRelances(5), teinteDe, DEBUT);

    if (vue.phase !== 'tour') throw new Error('tour attendu');
    assert.equal(vue.piece?.piece, 'roi');
    assert.equal(vue.relancePossible, false);
  });
});

describe('l’écran affiché', () => {
  it('reste le même écran du premier au dernier tour, puis change pour la fin', () => {
    assert.equal(cleDeLEcran(vueDeLaPartie(demarrer(), teinteDe, DEBUT), false), 'de');
    assert.equal(cleDeLEcran(vueDeLaPartie(cavalierTire(), teinteDe, DEBUT), false), 'de');
    assert.equal(cleDeLEcran(vueDeLaPartie(auTourDeBruno(), teinteDe, DEBUT), true), 'declaration');
    assert.equal(
      cleDeLEcran(
        vueDeLaPartie(declarerFin(demarrer(), { comment: 'nulle' }), teinteDe, DEBUT),
        true,
      ),
      'fin',
    );
  });
});
