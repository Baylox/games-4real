import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resoudreDevinette } from './devinette';
import { construirePartie, copieProfonde, erreurDeCode } from './aides-test';
import type { Role } from './types';

const ROLES: readonly Role[] = ['civil', 'civil', 'intrus', 'civil', 'sans-mot'];

function enAttente(elimines: readonly number[]) {
  return construirePartie({ roles: ROLES, elimines, statut: 'attente-devinette' });
}

describe('resoudreDevinette', () => {
  it('fait gagner seul le joueur sans mot s’il a deviné le mot des civils', () => {
    const suivante = resoudreDevinette(enAttente([4]), true);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'sans-mot');
  });

  it('fait gagner le joueur sans mot même si les intrus étaient déjà tous éliminés', () => {
    const suivante = resoudreDevinette(enAttente([2, 4]), true);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'sans-mot');
  });

  it('reprend la partie normalement en cas d’échec s’il reste des intrus', () => {
    const suivante = resoudreDevinette(enAttente([4]), false);
    assert.equal(suivante.statut, 'en-cours');
    assert.equal(suivante.vainqueur, null);
  });

  it('fait gagner les civils en cas d’échec si tous les intrus sont déjà éliminés', () => {
    const suivante = resoudreDevinette(enAttente([2, 4]), false);
    assert.equal(suivante.statut, 'terminee');
    assert.equal(suivante.vainqueur, 'civils');
  });

  it('laisse les joueurs et les éliminations inchangés', () => {
    const partie = enAttente([0, 4]);
    for (const devinee of [true, false]) {
      const suivante = resoudreDevinette(partie, devinee);
      assert.deepEqual(suivante.joueurs, partie.joueurs);
      assert.deepEqual(suivante.eliminations, partie.eliminations);
      assert.deepEqual(suivante.paire, partie.paire);
    }
  });

  it('renvoie une nouvelle partie sans modifier celle reçue', () => {
    const partie = enAttente([4]);
    const avant = copieProfonde(partie);
    const suivante = resoudreDevinette(partie, true);
    assert.notEqual(suivante, partie);
    assert.deepEqual(partie, avant);
  });

  it('refuse une devinette quand aucune n’est attendue', () => {
    const enCours = construirePartie({ roles: ROLES });
    const terminee = construirePartie({ roles: ROLES, elimines: [2, 4], statut: 'terminee', vainqueur: 'civils' });
    for (const partie of [enCours, terminee]) {
      for (const devinee of [true, false]) {
        assert.throws(() => resoudreDevinette(partie, devinee), erreurDeCode('AUCUNE_DEVINETTE_EN_ATTENTE'));
      }
    }
  });

  it('compte le dindon comme un civil quand la devinette échoue', () => {
    const roles: readonly Role[] = ['civil', 'dindon', 'intrus', 'civil', 'sans-mot', 'civil'];
    const civils = resoudreDevinette(construirePartie({ roles, elimines: [2, 4], statut: 'attente-devinette' }), false);
    assert.equal(civils.vainqueur, 'civils');
    const enCours = resoudreDevinette(construirePartie({ roles, elimines: [0, 3, 4], statut: 'attente-devinette' }), false);
    assert.equal(enCours.statut, 'en-cours');
  });
});
