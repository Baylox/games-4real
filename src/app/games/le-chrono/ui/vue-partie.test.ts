import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Teinte } from '../../../shared/ui/teintes';
import { figer, prenoms } from '../domaine/aides-test';
import {
  DEPART,
  demarrer,
  demarrerUneAnciennePartie,
  essayer,
  jouerJusquALaFin,
  jouerLaManche,
  mancheDeLExemple,
} from '../session/aides-test';
import { cEstMoi, interrompre, mancheSuivante, partir } from '../session/session';
import { vueDeLaPartie } from './vue-partie';

const TEINTES: Readonly<Record<string, Teinte>> = { Alice: 'or', Bruno: 'sapin', Chloé: 'prune' };
const teinteDe = (prenom: string): Teinte => TEINTES[prenom] ?? 'givre';

describe('vueDeLaPartie', () => {
  it('au passage du téléphone : le joueur attendu, sa teinte et la cible', () => {
    assert.deepEqual(vueDeLaPartie(essayer(demarrer(), 9_620), teinteDe), {
      phase: 'passage',
      manche: 1,
      manches: 3,
      cible: 10,
      joueur: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
    });
  });

  it('avant « Partir » : la cible, et si l’essai précédent a été interrompu', () => {
    const essai = figer(cEstMoi(demarrer()));
    assert.deepEqual(vueDeLaPartie(essai, teinteDe), {
      phase: 'essai',
      manche: 1,
      manches: 3,
      cible: 10,
      joueur: { id: 0, prenom: 'Alice', teinte: 'or' },
      interrompu: false,
      sansDepasser: false,
      sansRepere: false,
    });
    const reprise = figer(interrompre(figer(partir(essai, DEPART))));
    assert.equal(vueDeLaPartie(reprise, teinteDe).phase, 'essai');
    assert.deepEqual(vueDeLaPartie(reprise, teinteDe), {
      ...vueDeLaPartie(essai, teinteDe),
      interrompu: true,
    });
  });

  it('avant « Partir », avec « Sans repère » : la consigne le sait', () => {
    const vue = vueDeLaPartie(figer(cEstMoi(demarrer({ sansRepere: true }))), teinteDe);
    assert.equal(vue.phase === 'essai' && vue.sansRepere, true);
  });

  it('pendant le chrono : jamais l’heure du départ, ni aucun temps', () => {
    const session = figer(partir(figer(cEstMoi(essayer(demarrer(), 9_620))), DEPART));
    const vue = vueDeLaPartie(session, teinteDe);

    assert.deepEqual(vue, {
      phase: 'chrono',
      manche: 1,
      manches: 3,
      cible: 10,
      joueur: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
    });
    assert.equal(JSON.stringify(vue).includes(String(DEPART)), false);
    assert.equal(JSON.stringify(vue).includes('962'), false);
  });

  it('à la révélation : du plus proche au plus loin, temps, écart, rang et points', () => {
    assert.deepEqual(vueDeLaPartie(mancheDeLExemple(), teinteDe), {
      phase: 'revelation',
      manche: 1,
      manches: 3,
      cible: 10,
      joueurs: [
        {
          id: 2,
          prenom: 'Chloé',
          teinte: 'prune',
          temps: 1_008,
          ecart: 8,
          rang: 1,
          points: 3,
          pile: false,
        },
        {
          id: 0,
          prenom: 'Alice',
          teinte: 'or',
          temps: 962,
          ecart: 38,
          rang: 2,
          points: 2,
          pile: false,
        },
        {
          id: 1,
          prenom: 'Bruno',
          teinte: 'sapin',
          temps: 1_041,
          ecart: 41,
          rang: 3,
          points: 1,
          pile: false,
        },
      ],
      premiers: ['Chloé'],
      derniere: false,
      cibleSuivante: 15,
      sansDepasser: false,
    });
  });

  it('avec « Sans dépasser » : l’essai le rappelle, et les dépassés viennent en dernier', () => {
    const essai = vueDeLaPartie(figer(cEstMoi(demarrer({ sansDepasser: true }))), teinteDe);
    assert.ok(essai.phase === 'essai');
    assert.equal(essai.sansDepasser, true);

    const session = jouerLaManche(demarrer({ sansDepasser: true }), 10_100, 10_050, 9_500);
    const vue = vueDeLaPartie(session, teinteDe);
    assert.ok(vue.phase === 'revelation');
    assert.equal(vue.sansDepasser, true);
    assert.deepEqual(
      vue.joueurs.map(({ prenom, rang, points }) => ({ prenom, rang, points })),
      [
        { prenom: 'Chloé', rang: 1, points: 3 },
        { prenom: 'Alice', rang: null, points: 0 },
        { prenom: 'Bruno', rang: null, points: 0 },
      ],
    );
    assert.deepEqual(vue.premiers, ['Chloé']);
  });

  it('à la révélation : les ex æquo dans l’ordre de la tablée', () => {
    const session = jouerLaManche(demarrer({ prenoms: prenoms(3) }), 11_000, 10_000, 9_000);
    const vue = vueDeLaPartie(session, teinteDe);
    assert.ok(vue.phase === 'revelation');
    assert.deepEqual(
      vue.joueurs.map(({ prenom, rang, points, pile }) => ({ prenom, rang, points, pile })),
      [
        { prenom: 'Bruno', rang: 1, points: 6, pile: true },
        { prenom: 'Alice', rang: 2, points: 2, pile: false },
        { prenom: 'Chloé', rang: 2, points: 2, pile: false },
      ],
    );
  });

  it('garde 6 puis 8 secondes dans une partie enregistrée avec l’ancienne série « petits »', () => {
    const passage = vueDeLaPartie(demarrerUneAnciennePartie('petits'), teinteDe);
    assert.ok(passage.phase === 'passage');
    assert.equal(passage.cible, 6);

    const vue = vueDeLaPartie(
      jouerLaManche(demarrerUneAnciennePartie('petits'), 6_000, 5_000, 7_000),
      teinteDe,
    );
    assert.ok(vue.phase === 'revelation');
    assert.equal(vue.cible, 6);
    assert.equal(vue.cibleSuivante, 8);
  });

  it('à la révélation de la dernière manche : plus de cible suivante', () => {
    let session = figer(mancheSuivante(mancheDeLExemple()));
    session = figer(mancheSuivante(jouerLaManche(session, 1_000, 2_000, 3_000)));
    session = jouerLaManche(session, 1_000, 2_000, 3_000);
    const vue = vueDeLaPartie(session, teinteDe);
    assert.ok(vue.phase === 'revelation');
    assert.equal(vue.cible, 20);
    assert.equal(vue.derniere, true);
    assert.equal(vue.cibleSuivante, null);
  });

  it('à la fin : du plus de points au moins de points, puis dans l’ordre de la tablée', () => {
    const session = jouerJusquALaFin(figer(mancheSuivante(mancheDeLExemple())));
    const vue = vueDeLaPartie(session, teinteDe);
    assert.ok(vue.phase === 'fin');
    assert.deepEqual(
      vue.joueurs.map(({ prenom, points, piles, teinte }) => ({ prenom, points, piles, teinte })),
      [
        { prenom: 'Chloé', points: 9, piles: 0, teinte: 'prune' },
        { prenom: 'Bruno', points: 5, piles: 0, teinte: 'sapin' },
        { prenom: 'Alice', points: 4, piles: 0, teinte: 'or' },
      ],
    );
    assert.deepEqual(vue.gagnants, ['Chloé']);
    assert.equal(vue.manches, 3);
  });
});
