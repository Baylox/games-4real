import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculerPoints } from './points';
import { construirePartie, copieProfonde, erreurDeCode } from './aides-test';
import type { DescriptionPartie } from './aides-test';
import type { Role } from './types';

const ROLES: readonly Role[] = ['civil', 'intrus', 'civil', 'sans-mot', 'civil', 'intrus', 'civil', 'civil'];

function points(description: DescriptionPartie): number[] {
  const resultat = calculerPoints(construirePartie(description));
  assert.deepEqual(resultat.map((p) => p.joueur), description.roles.map((_, id) => id));
  return resultat.map((p) => p.points);
}

describe('calculerPoints', () => {
  it('renvoie une entrée { joueur, points } par joueur, dans l’ordre des joueurs', () => {
    const resultat = calculerPoints(
      construirePartie({ roles: ['civil', 'intrus', 'civil'], elimines: [1], statut: 'terminee', vainqueur: 'civils' }),
    );
    assert.deepEqual(resultat, [
      { joueur: 0, points: 2 },
      { joueur: 1, points: 0 },
      { joueur: 2, points: 2 },
    ]);
  });

  describe('victoire des civils', () => {
    it('donne 2 points à chaque civil, éliminé ou non, et 0 aux autres', () => {
      assert.deepEqual(
        points({ roles: ROLES, elimines: [0, 1, 3, 5], statut: 'terminee', vainqueur: 'civils' }),
        [2, 0, 2, 0, 2, 0, 2, 2],
      );
    });
  });

  describe('victoire des intrus', () => {
    it('donne 6 points à chaque intrus, éliminé ou non, 8 au joueur sans mot encore en jeu et 0 aux civils', () => {
      assert.deepEqual(
        points({ roles: ROLES, elimines: [0, 1, 2, 4, 6], statut: 'terminee', vainqueur: 'intrus' }),
        [0, 6, 0, 8, 0, 6, 0, 0],
      );
    });

    it('donne 0 au joueur sans mot s’il a été éliminé avant la victoire des intrus', () => {
      assert.deepEqual(
        points({ roles: ROLES, elimines: [3, 0, 2, 4, 6], statut: 'terminee', vainqueur: 'intrus' }),
        [0, 6, 0, 0, 0, 6, 0, 0],
      );
    });

    it('donne 6 points à l’intrus dans une partie sans joueur sans mot', () => {
      assert.deepEqual(
        points({ roles: ['civil', 'intrus', 'civil'], elimines: [0], statut: 'terminee', vainqueur: 'intrus' }),
        [0, 6, 0],
      );
    });
  });

  describe('victoire du joueur sans mot resté en jeu face au dernier civil, les intrus éliminés', () => {
    it('donne 8 points au joueur sans mot et rien aux intrus éliminés ni aux civils', () => {
      assert.deepEqual(
        points({ roles: ROLES, elimines: [1, 5, 0, 2, 4, 6], statut: 'terminee', vainqueur: 'sans-mot' }),
        [0, 0, 0, 8, 0, 0, 0, 0],
      );
    });
  });

  describe('victoire du joueur sans mot par devinette', () => {
    it('donne 8 points au seul joueur sans mot et 0 à tous les autres', () => {
      assert.deepEqual(
        points({ roles: ROLES, elimines: [0, 3], statut: 'terminee', vainqueur: 'sans-mot' }),
        [0, 0, 0, 8, 0, 0, 0, 0],
      );
    });
  });

  describe('dindon', () => {
    const AVEC_DINDON: readonly Role[] = ['civil', 'intrus', 'civil', 'sans-mot', 'dindon', 'civil', 'civil'];

    it('donne 6 points au provocateur éliminé quand les civils gagnent, sans les 2 points des civils', () => {
      assert.deepEqual(
        points({ roles: AVEC_DINDON, elimines: [4, 1, 3], statut: 'terminee', vainqueur: 'civils' }),
        [2, 0, 2, 0, 6, 2, 2],
      );
    });

    it('donne 0 au provocateur resté en jeu quand les civils gagnent', () => {
      assert.deepEqual(
        points({ roles: AVEC_DINDON, elimines: [1, 3], statut: 'terminee', vainqueur: 'civils' }),
        [2, 0, 2, 0, 0, 2, 2],
      );
    });

    it('donne 6 points au provocateur éliminé quand les intrus gagnent, même si son élimination les fait gagner', () => {
      assert.deepEqual(
        points({ roles: AVEC_DINDON, elimines: [0, 2, 5, 4], statut: 'terminee', vainqueur: 'intrus' }),
        [0, 6, 0, 8, 6, 0, 0],
      );
    });

    it('donne 0 au provocateur resté en jeu quand les intrus gagnent', () => {
      assert.deepEqual(
        points({ roles: AVEC_DINDON, elimines: [0, 2, 5, 6], statut: 'terminee', vainqueur: 'intrus' }),
        [0, 6, 0, 8, 0, 0, 0],
      );
    });

    it('donne 6 points au provocateur éliminé quand le joueur sans mot gagne, et 0 s’il est resté en jeu', () => {
      assert.deepEqual(
        points({ roles: AVEC_DINDON, elimines: [4, 3], statut: 'terminee', vainqueur: 'sans-mot' }),
        [0, 0, 0, 8, 6, 0, 0],
      );
      assert.deepEqual(
        points({ roles: AVEC_DINDON, elimines: [3], statut: 'terminee', vainqueur: 'sans-mot' }),
        [0, 0, 0, 8, 0, 0, 0],
      );
    });
  });

  it('refuse de compter les points d’une partie non terminée', () => {
    for (const statut of ['en-cours', 'attente-devinette'] as const) {
      assert.throws(
        () => calculerPoints(construirePartie({ roles: ROLES, elimines: [3], statut })),
        erreurDeCode('PARTIE_NON_TERMINEE'),
      );
    }
  });

  it('ne modifie pas la partie', () => {
    const partie = construirePartie({ roles: ROLES, elimines: [1, 5], statut: 'terminee', vainqueur: 'civils' });
    const avant = copieProfonde(partie);
    calculerPoints(partie);
    assert.deepEqual(partie, avant);
  });
});
