import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { determinerVainqueur } from './vainqueur';
import { construirePartie, copieProfonde } from './aides-test';
import type { Role } from './types';

const ROLES: readonly Role[] = ['civil', 'civil', 'intrus', 'civil', 'sans-mot', 'civil', 'intrus', 'civil'];

describe('determinerVainqueur (d’après les seuls joueurs encore en jeu)', () => {
  it('renvoie null quand personne n’a encore gagné', () => {
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES })), null);
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES, elimines: [0, 2, 4] })), null);
  });

  it('renvoie "civils" quand tous les intrus et le joueur sans mot sont éliminés', () => {
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES, elimines: [2, 4, 6] })), 'civils');
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES, elimines: [0, 2, 4, 6] })), 'civils');
  });

  it('renvoie "civils" sans joueur sans mot dans la partie quand tous les intrus sont éliminés', () => {
    assert.equal(determinerVainqueur(construirePartie({ roles: ['civil', 'intrus', 'civil', 'civil'], elimines: [1] })), 'civils');
  });

  it('ne renvoie pas "civils" tant que le joueur sans mot est en jeu', () => {
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES, elimines: [2, 6] })), null);
  });

  it('renvoie "intrus" quand il ne reste qu’un civil en jeu', () => {
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES, elimines: [0, 1, 3, 5] })), 'intrus');
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES, elimines: [0, 1, 2, 3, 5] })), 'intrus');
    assert.equal(determinerVainqueur(construirePartie({ roles: ROLES, elimines: [0, 1, 2, 3, 5, 6] })), 'intrus');
  });

  describe('avec un dindon, compté dans le camp des civils', () => {
    const AVEC_DINDON: readonly Role[] = ['civil', 'dindon', 'intrus', 'civil', 'sans-mot', 'civil'];

    it('renvoie "civils" quand il ne reste que des civils et le dindon', () => {
      assert.equal(determinerVainqueur(construirePartie({ roles: AVEC_DINDON, elimines: [2, 4] })), 'civils');
      assert.equal(determinerVainqueur(construirePartie({ roles: AVEC_DINDON, elimines: [2, 4, 0, 3] })), 'civils');
    });

    it('renvoie "civils" quand le dindon a été éliminé avant les intrus', () => {
      assert.equal(determinerVainqueur(construirePartie({ roles: AVEC_DINDON, elimines: [1, 2, 4] })), 'civils');
    });

    it('ne renvoie pas "intrus" tant qu’il reste un civil et le dindon', () => {
      assert.equal(determinerVainqueur(construirePartie({ roles: AVEC_DINDON, elimines: [0, 3] })), null);
      assert.equal(determinerVainqueur(construirePartie({ roles: AVEC_DINDON, elimines: [0, 3, 4] })), null);
    });

    it('renvoie "intrus" quand le dindon est le dernier du camp des civils en jeu', () => {
      assert.equal(determinerVainqueur(construirePartie({ roles: AVEC_DINDON, elimines: [0, 3, 5] })), 'intrus');
    });

    it('renvoie "intrus" quand le dernier du camp des civils est un civil, le dindon éliminé', () => {
      assert.equal(determinerVainqueur(construirePartie({ roles: AVEC_DINDON, elimines: [1, 0, 3] })), 'intrus');
    });
  });

  it('ne tient pas compte du statut ni du vainqueur déjà enregistrés', () => {
    assert.equal(
      determinerVainqueur(construirePartie({ roles: ROLES, elimines: [4], statut: 'attente-devinette' })),
      null,
    );
    assert.equal(
      determinerVainqueur(construirePartie({ roles: ROLES, elimines: [2, 4, 6], statut: 'terminee', vainqueur: 'sans-mot' })),
      'civils',
    );
  });

  it('ne modifie pas la partie', () => {
    const partie = construirePartie({ roles: ROLES, elimines: [2, 4, 6] });
    const avant = copieProfonde(partie);
    determinerVainqueur(partie);
    assert.deepEqual(partie, avant);
  });
});
