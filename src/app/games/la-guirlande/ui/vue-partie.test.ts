import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Teinte } from '../../../shared/ui/teintes';
import { figer } from '../domaine/aides-test';
import { papilloteDe } from '../domaine/couleurs';
import {
  demarrer,
  jouer,
  jouerJusquALaFin,
  jusquALErreurDAlice,
  jusquAuBilan,
} from '../session/aides-test';
import { continuer, mancheSuivante } from '../session/session';
import { vueDeLaPartie } from './vue-partie';

const TEINTES: Readonly<Record<string, Teinte>> = { Alice: 'or', Bruno: 'sapin', Chloé: 'prune' };
const teinteDe = (prenom: string): Teinte => TEINTES[prenom] ?? 'givre';

describe('vueDeLaPartie', () => {
  it('au passage du téléphone : le joueur attendu, sa teinte, et la longueur de la guirlande', () => {
    const session = jouer(demarrer(), 'rouge');
    assert.deepEqual(vueDeLaPartie(session, teinteDe), {
      phase: 'passage',
      manche: 1,
      manches: 3,
      joueur: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
      longueur: 1,
      parTour: 1,
      aRebours: false,
    });
  });

  it('pendant le tour : la progression du joueur, jamais la guirlande', () => {
    let session = jouer(demarrer(), 'rouge');
    session = jouer(session, 'rouge', 'vert');
    session = jouer(session, 'rouge');
    const vue = vueDeLaPartie(session, teinteDe);

    assert.deepEqual(vue, {
      phase: 'jeu',
      manche: 1,
      manches: 3,
      joueur: { id: 2, prenom: 'Chloé', teinte: 'prune' },
      longueur: 2,
      rejouees: 1,
      ajoutees: 0,
      parTour: 1,
      aRebours: false,
    });
    assert.equal(JSON.stringify(vue).includes('vert'), false);
  });

  it('avec « Deux papillotes à la fois », la longueur à rejouer reste celle du début du tour', () => {
    let session = jouer(demarrer({ deuxPapillotes: true }), 'rouge', 'vert');
    session = jouer(session, 'rouge', 'vert', 'or');
    const vue = vueDeLaPartie(session, teinteDe);

    assert.deepEqual(vue, {
      phase: 'jeu',
      manche: 1,
      manches: 3,
      joueur: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
      longueur: 2,
      rejouees: 2,
      ajoutees: 1,
      parTour: 2,
      aRebours: false,
    });
    assert.equal(
      vueDeLaPartie(jouer(demarrer({ deuxPapillotes: true }), 'rouge', 'vert'), teinteDe).phase,
      'passage',
    );
    assert.equal(
      (vueDeLaPartie(figer(continuer(jusquALErreurDAlice())), teinteDe) as { parTour: number })
        .parTour,
      1,
    );
  });

  it('après une erreur : la papillote manquée, la papillote touchée et le suivant en lice, jamais la guirlande', () => {
    const vue = vueDeLaPartie(jusquALErreurDAlice(), teinteDe);
    assert.deepEqual(vue, {
      phase: 'erreur',
      manche: 1,
      manches: 3,
      joueur: { id: 0, prenom: 'Alice', teinte: 'or' },
      rang: 1,
      touchee: papilloteDe('or'),
      attendue: papilloteDe('vert'),
      suivant: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
      aRebours: false,
    });
    // La guirlande est « rouge, vert, or » : « rouge », déjà rejouée, n'a pas à reparaître.
    assert.equal(JSON.stringify(vue).includes('"couleur":"rouge"'), false);
  });

  it('avec « À rebours », le dit au passage et pendant le tour, et ne montre après une erreur que les deux papillotes en cause', () => {
    let session = jouer(demarrer({ aRebours: true }), 'rouge');
    session = jouer(session, 'rouge', 'vert');
    const passage = vueDeLaPartie(session, teinteDe);
    assert.equal(passage.phase === 'passage' && passage.aRebours, true);
    const jeu = vueDeLaPartie(jouer(session, 'vert'), teinteDe);
    assert.equal(jeu.phase === 'jeu' && jeu.aRebours, true);

    session = jouer(session, 'vert', 'rouge', 'bleu');
    session = jouer(session, 'bleu', 'rouge');
    assert.deepEqual(vueDeLaPartie(session, teinteDe), {
      phase: 'erreur',
      manche: 1,
      manches: 3,
      joueur: { id: 0, prenom: 'Alice', teinte: 'or' },
      rang: 1,
      touchee: papilloteDe('rouge'),
      attendue: papilloteDe('vert'),
      suivant: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
      aRebours: true,
    });
    assert.equal(
      JSON.stringify(vueDeLaPartie(session, teinteDe)).includes('"couleur":"bleu"'),
      false,
    );
  });

  it('avec « Deux papillotes à la fois », ne montre après une erreur que les deux papillotes en cause', () => {
    let session = jouer(demarrer({ deuxPapillotes: true }), 'rouge', 'vert');
    session = jouer(session, 'rouge', 'vert', 'or', 'bleu');
    session = jouer(session, 'rouge', 'bleu');
    const vue = vueDeLaPartie(session, teinteDe);

    assert.deepEqual(vue, {
      phase: 'erreur',
      manche: 1,
      manches: 3,
      joueur: { id: 2, prenom: 'Chloé', teinte: 'prune' },
      rang: 1,
      touchee: papilloteDe('bleu'),
      attendue: papilloteDe('vert'),
      suivant: { id: 0, prenom: 'Alice', teinte: 'or' },
      aRebours: false,
    });
    assert.equal(JSON.stringify(vue).includes('"couleur":"or"'), false);
    assert.equal(JSON.stringify(vue).includes('"couleur":"rouge"'), false);
  });

  it('après la dernière erreur de la manche : plus de suivant', () => {
    let session = figer(continuer(jusquALErreurDAlice()));
    session = jouer(session, 'rouge', 'vert', 'or', 'bleu');
    session = jouer(session, 'rouge', 'vert', 'bleu');
    const vue = vueDeLaPartie(session, teinteDe);
    assert.equal(vue.phase === 'erreur' && vue.suivant, null);
  });

  it('au bilan : le dernier en lice, les points de chacun et qui ouvre la manche suivante', () => {
    assert.deepEqual(vueDeLaPartie(jusquAuBilan(), teinteDe), {
      phase: 'bilan',
      manche: 1,
      manches: 3,
      dernier: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
      longueur: 4,
      joueurs: [
        { id: 0, prenom: 'Alice', teinte: 'or', justes: 1, bonus: 0, points: 1 },
        { id: 1, prenom: 'Bruno', teinte: 'sapin', justes: 4, bonus: 3, points: 7 },
        { id: 2, prenom: 'Chloé', teinte: 'prune', justes: 4, bonus: 0, points: 4 },
      ],
      derniere: false,
      ouvreur: { id: 1, prenom: 'Bruno', teinte: 'sapin' },
    });
  });

  it('à la fin : du plus de points au moins de points, puis dans l’ordre de la tablée', () => {
    const session = jouerJusquALaFin(figer(mancheSuivante(jusquAuBilan())));
    const vue = vueDeLaPartie(session, teinteDe);
    assert.equal(vue.phase, 'fin');
    if (vue.phase !== 'fin') {
      return;
    }
    assert.deepEqual(
      vue.joueurs.map(({ prenom, points, teinte }) => ({ prenom, points, teinte })),
      [
        { prenom: 'Bruno', points: 10, teinte: 'sapin' },
        { prenom: 'Chloé', points: 7, teinte: 'prune' },
        { prenom: 'Alice', points: 1, teinte: 'or' },
      ],
    );
    assert.deepEqual(vue.gagnants, ['Bruno']);
    assert.equal(vue.manches, 3);
  });
});
