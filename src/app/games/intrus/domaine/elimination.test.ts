import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { eliminerJoueur } from './elimination';
import { construirePartie, copieProfonde, erreurDeCode } from './aides-test';
import type { Role } from './types';

const CINQ: readonly Role[] = ['civil', 'civil', 'intrus', 'civil', 'civil'];
const AVEC_SANS_MOT: readonly Role[] = ['civil', 'civil', 'intrus', 'civil', 'sans-mot'];
const AVEC_DINDON: readonly Role[] = ['civil', 'dindon', 'intrus', 'civil', 'civil'];

describe('eliminerJoueur', () => {
  describe('effets sur la partie', () => {
    it('marque le joueur comme éliminé sans toucher aux autres joueurs', () => {
      const partie = construirePartie({ roles: CINQ });
      const suivante = eliminerJoueur(partie, 1);
      assert.equal(suivante.joueurs[1].elimine, true);
      assert.deepEqual(suivante.joueurs[1], { ...partie.joueurs[1], elimine: true });
      for (const id of [0, 2, 3, 4]) {
        assert.deepEqual(suivante.joueurs[id], partie.joueurs[id]);
      }
      assert.deepEqual(suivante.paire, partie.paire);
    });

    it('révèle le rôle du joueur éliminé en l’ajoutant à la fin des éliminations', () => {
      const partie = construirePartie({ roles: ['civil', 'civil', 'intrus', 'civil', 'intrus', 'civil'], elimines: [0] });
      const suivante = eliminerJoueur(partie, 4);
      assert.deepEqual(suivante.eliminations, [
        { joueur: 0, role: 'civil' },
        { joueur: 4, role: 'intrus' },
      ]);
    });

    it('renvoie une nouvelle partie sans modifier celle reçue', () => {
      const partie = construirePartie({ roles: CINQ });
      const avant = copieProfonde(partie);
      const suivante = eliminerJoueur(partie, 2);
      assert.notEqual(suivante, partie);
      assert.deepEqual(partie, avant);
    });
  });

  describe('refus', () => {
    it('refuse un joueur inexistant', () => {
      const partie = construirePartie({ roles: CINQ });
      for (const id of [-1, 5, 99, 1.5]) {
        assert.throws(() => eliminerJoueur(partie, id), erreurDeCode('JOUEUR_INCONNU'));
      }
    });

    it('refuse un joueur déjà éliminé', () => {
      const partie = construirePartie({ roles: CINQ, elimines: [3] });
      assert.throws(() => eliminerJoueur(partie, 3), erreurDeCode('JOUEUR_DEJA_ELIMINE'));
    });

    it('refuse toute élimination quand la partie est terminée', () => {
      const partie = construirePartie({ roles: CINQ, elimines: [2], statut: 'terminee', vainqueur: 'civils' });
      assert.throws(() => eliminerJoueur(partie, 0), erreurDeCode('PARTIE_TERMINEE'));
    });

    it('refuse toute élimination tant que la devinette du joueur sans mot n’est pas tranchée', () => {
      const partie = construirePartie({ roles: AVEC_SANS_MOT, elimines: [4], statut: 'attente-devinette' });
      assert.throws(() => eliminerJoueur(partie, 0), erreurDeCode('DEVINETTE_EN_ATTENTE'));
    });
  });

  describe('fin de partie évaluée après chaque élimination', () => {
    it('continue la partie après l’élimination d’un civil s’il reste plus d’un civil', () => {
      const suivante = eliminerJoueur(construirePartie({ roles: CINQ }), 0);
      assert.equal(suivante.statut, 'en-cours');
      assert.equal(suivante.vainqueur, null);
    });

    it('met la partie en attente de devinette quand un intrus est éliminé, sans désigner de vainqueur', () => {
      const suivante = eliminerJoueur(construirePartie({ roles: CINQ }), 2);
      assert.equal(suivante.statut, 'attente-devinette');
      assert.equal(suivante.vainqueur, null);
      assert.equal(suivante.joueurs[2].elimine, true);
      assert.deepEqual(suivante.eliminations, [{ joueur: 2, role: 'intrus' }]);
    });

    it('donne sa dernière chance à chaque intrus éliminé, qu’il en reste un autre ou non', () => {
      const partie = construirePartie({ roles: ['intrus', 'civil', 'civil', 'intrus', 'civil', 'civil'] });
      const premiere = eliminerJoueur(partie, 0);
      assert.equal(premiere.statut, 'attente-devinette');
      const seconde = eliminerJoueur({ ...premiere, statut: 'en-cours' }, 3);
      assert.equal(seconde.statut, 'attente-devinette');
      assert.equal(seconde.vainqueur, null);
    });

    it('fait gagner les intrus quand il ne reste plus qu’un civil en jeu', () => {
      const suivante = eliminerJoueur(construirePartie({ roles: ['civil', 'intrus', 'civil'] }), 0);
      assert.equal(suivante.statut, 'terminee');
      assert.equal(suivante.vainqueur, 'intrus');
    });

    it('fait gagner les intrus au bout de plusieurs éliminations de civils', () => {
      let partie = construirePartie({ roles: CINQ });
      partie = eliminerJoueur(partie, 0);
      assert.equal(partie.statut, 'en-cours');
      partie = eliminerJoueur(partie, 1);
      assert.equal(partie.statut, 'en-cours');
      partie = eliminerJoueur(partie, 3);
      assert.equal(partie.statut, 'terminee');
      assert.equal(partie.vainqueur, 'intrus');
    });

    it('fait gagner le camp des intrus avec un intrus éliminé si l’autre est encore en jeu au dernier civil', () => {
      let partie = construirePartie({ roles: ['intrus', 'civil', 'civil', 'intrus', 'civil', 'civil'], elimines: [0] });
      partie = eliminerJoueur(partie, 1);
      partie = eliminerJoueur(partie, 2);
      assert.equal(partie.statut, 'en-cours');
      partie = eliminerJoueur(partie, 4);
      assert.equal(partie.statut, 'terminee');
      assert.equal(partie.vainqueur, 'intrus');
    });

    it('fait gagner seul le joueur sans mot au dernier civil quand tous les intrus sont éliminés', () => {
      let partie = construirePartie({ roles: AVEC_SANS_MOT, elimines: [2] });
      partie = eliminerJoueur(partie, 0);
      assert.equal(partie.statut, 'en-cours');
      partie = eliminerJoueur(partie, 1);
      assert.equal(partie.statut, 'terminee');
      assert.equal(partie.vainqueur, 'sans-mot');
    });

    it('fait gagner le camp des intrus au dernier civil si un intrus est encore en jeu avec le joueur sans mot', () => {
      let partie = construirePartie({
        roles: ['intrus', 'civil', 'civil', 'intrus', 'civil', 'sans-mot', 'civil'],
        elimines: [0],
      });
      partie = eliminerJoueur(partie, 1);
      partie = eliminerJoueur(partie, 2);
      assert.equal(partie.statut, 'en-cours');
      partie = eliminerJoueur(partie, 4);
      assert.equal(partie.statut, 'terminee');
      assert.equal(partie.vainqueur, 'intrus');
    });

    it('met la partie en attente de devinette quand le joueur sans mot est éliminé', () => {
      const suivante = eliminerJoueur(construirePartie({ roles: AVEC_SANS_MOT }), 4);
      assert.equal(suivante.statut, 'attente-devinette');
      assert.equal(suivante.vainqueur, null);
      assert.equal(suivante.joueurs[4].elimine, true);
      assert.deepEqual(suivante.eliminations, [{ joueur: 4, role: 'sans-mot' }]);
    });

    it('met la partie en attente de devinette même si cette élimination ferait gagner les civils', () => {
      const suivante = eliminerJoueur(construirePartie({ roles: AVEC_SANS_MOT, elimines: [2] }), 4);
      assert.equal(suivante.statut, 'attente-devinette');
      assert.equal(suivante.vainqueur, null);
    });
  });

  describe('élimination du provocateur', () => {
    it('révèle le rôle du provocateur et laisse la partie continuer', () => {
      const suivante = eliminerJoueur(construirePartie({ roles: AVEC_DINDON }), 1);
      assert.equal(suivante.statut, 'en-cours');
      assert.equal(suivante.vainqueur, null);
      assert.equal(suivante.joueurs[1].elimine, true);
      assert.deepEqual(suivante.eliminations, [{ joueur: 1, role: 'dindon' }]);
    });

    it('ne met jamais la partie en attente de devinette', () => {
      const partie = construirePartie({ roles: ['civil', 'dindon', 'intrus', 'civil', 'sans-mot', 'civil'] });
      assert.equal(eliminerJoueur(partie, 1).statut, 'en-cours');
    });

    it('fait gagner les intrus si le provocateur était l’avant-dernier du camp des civils en jeu', () => {
      const partie = construirePartie({ roles: AVEC_DINDON, elimines: [0, 3] });
      const suivante = eliminerJoueur(partie, 1);
      assert.equal(suivante.statut, 'terminee');
      assert.equal(suivante.vainqueur, 'intrus');
    });

    it('compte le provocateur comme un civil : éliminer un civil face à un intrus, un civil et le provocateur ne termine pas la partie', () => {
      const suivante = eliminerJoueur(construirePartie({ roles: AVEC_DINDON, elimines: [0] }), 3);
      assert.equal(suivante.statut, 'en-cours');
      const finale = eliminerJoueur(suivante, 4);
      assert.equal(finale.statut, 'terminee');
      assert.equal(finale.vainqueur, 'intrus');
    });

    it('donne aussi sa dernière chance à l’intrus éliminé, dindon en jeu ou non', () => {
      for (const elimines of [[], [1]]) {
        const suivante = eliminerJoueur(construirePartie({ roles: AVEC_DINDON, elimines }), 2);
        assert.equal(suivante.statut, 'attente-devinette');
        assert.equal(suivante.vainqueur, null);
      }
    });
  });
});
