import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ajouterJoueur,
  deplacerJoueur,
  estListeDePrenoms,
  LONGUEUR_MAXIMALE_PRENOM,
  MAXIMUM_JOUEURS,
  memePrenom,
  nettoyerPrenom,
  renommerJoueur,
  retirerJoueur,
  verifierPrenom,
  type CodeErreurJoueurs,
} from './joueurs';

function erreurDeCode(code: CodeErreurJoueurs): (erreur: unknown) => boolean {
  return (erreur) => erreur instanceof Error && (erreur as { code?: unknown }).code === code;
}

const TROIS: readonly string[] = Object.freeze(['Alice', 'Bruno', 'Chloé']);

const douze = (): string[] => Array.from({ length: MAXIMUM_JOUEURS }, (_, i) => `Joueur ${i + 1}`);

describe('joueurs', () => {
  describe('nettoyerPrenom', () => {
    it('retire les espaces de début et de fin et réduit les espaces multiples', () => {
      assert.equal(nettoyerPrenom('  Marie   Claire \t'), 'Marie Claire');
    });
  });

  describe('memePrenom', () => {
    it('compare sans tenir compte de la casse ni des espaces superflus', () => {
      assert.equal(memePrenom('chloé', ' CHLOÉ '), true);
      assert.equal(memePrenom('Chloé', 'Chloe'), false);
    });
  });

  describe('ajouterJoueur', () => {
    it('ajoute le prénom nettoyé en fin de liste sans modifier la liste reçue', () => {
      const resultat = ajouterJoueur(TROIS, '  David ');
      assert.deepEqual(resultat, ['Alice', 'Bruno', 'Chloé', 'David']);
      assert.deepEqual(TROIS, ['Alice', 'Bruno', 'Chloé']);
    });

    it('refuse un prénom vide ou fait uniquement d’espaces', () => {
      for (const prenom of ['', '   ', '\t']) {
        assert.throws(() => ajouterJoueur(TROIS, prenom), erreurDeCode('PRENOM_VIDE'));
      }
    });

    it('refuse un doublon sans tenir compte de la casse', () => {
      assert.throws(() => ajouterJoueur(TROIS, 'alice'), erreurDeCode('PRENOM_EN_DOUBLE'));
      assert.throws(() => ajouterJoueur(TROIS, ' BRUNO '), erreurDeCode('PRENOM_EN_DOUBLE'));
    });

    it('refuse un prénom trop long pour s’afficher correctement', () => {
      const long = 'A'.repeat(LONGUEUR_MAXIMALE_PRENOM + 1);
      assert.throws(() => ajouterJoueur(TROIS, long), erreurDeCode('PRENOM_TROP_LONG'));
      assert.doesNotThrow(() => ajouterJoueur(TROIS, 'A'.repeat(LONGUEUR_MAXIMALE_PRENOM)));
    });

    it('refuse un treizième joueur', () => {
      assert.equal(MAXIMUM_JOUEURS, 12);
      assert.throws(() => ajouterJoueur(douze(), 'Treize'), erreurDeCode('TROP_DE_JOUEURS'));
    });
  });

  describe('verifierPrenom', () => {
    it('renvoie null pour un prénom acceptable, sinon le code de l’erreur', () => {
      assert.equal(verifierPrenom(TROIS, 'David'), null);
      assert.equal(verifierPrenom(TROIS, ' '), 'PRENOM_VIDE');
      assert.equal(verifierPrenom(TROIS, 'CHLOÉ'), 'PRENOM_EN_DOUBLE');
    });

    it('ignore le joueur indiqué, pour qu’un renommage puisse changer la casse', () => {
      assert.equal(verifierPrenom(TROIS, 'alice', 0), null);
      assert.equal(verifierPrenom(TROIS, 'alice', 1), 'PRENOM_EN_DOUBLE');
    });
  });

  describe('retirerJoueur', () => {
    it('retire le joueur à la position donnée', () => {
      assert.deepEqual(retirerJoueur(TROIS, 1), ['Alice', 'Chloé']);
    });

    it('refuse une position hors de la liste', () => {
      for (const index of [-1, 3, 1.5]) {
        assert.throws(() => retirerJoueur(TROIS, index), erreurDeCode('POSITION_INVALIDE'));
      }
    });
  });

  describe('renommerJoueur', () => {
    it('remplace le prénom à la position donnée par sa version nettoyée', () => {
      assert.deepEqual(renommerJoueur(TROIS, 2, '  Chloé B. '), ['Alice', 'Bruno', 'Chloé B.']);
    });

    it('accepte de changer seulement la casse de son propre prénom', () => {
      assert.deepEqual(renommerJoueur(TROIS, 0, 'ALICE'), ['ALICE', 'Bruno', 'Chloé']);
    });

    it('refuse un prénom vide, un doublon ou une position invalide', () => {
      assert.throws(() => renommerJoueur(TROIS, 0, '  '), erreurDeCode('PRENOM_VIDE'));
      assert.throws(() => renommerJoueur(TROIS, 0, 'bruno'), erreurDeCode('PRENOM_EN_DOUBLE'));
      assert.throws(() => renommerJoueur(TROIS, 5, 'David'), erreurDeCode('POSITION_INVALIDE'));
    });
  });

  describe('deplacerJoueur', () => {
    it('déplace un joueur vers une autre position en décalant les autres', () => {
      assert.deepEqual(deplacerJoueur(TROIS, 0, 2), ['Bruno', 'Chloé', 'Alice']);
      assert.deepEqual(deplacerJoueur(TROIS, 2, 1), ['Alice', 'Chloé', 'Bruno']);
      assert.deepEqual(deplacerJoueur(TROIS, 1, 1), ['Alice', 'Bruno', 'Chloé']);
    });

    it('refuse une position de départ ou d’arrivée hors de la liste', () => {
      assert.throws(() => deplacerJoueur(TROIS, 0, 3), erreurDeCode('POSITION_INVALIDE'));
      assert.throws(() => deplacerJoueur(TROIS, -1, 0), erreurDeCode('POSITION_INVALIDE'));
    });
  });

  describe('estListeDePrenoms', () => {
    it('accepte une liste de prénoms valide, y compris vide', () => {
      assert.equal(estListeDePrenoms([]), true);
      assert.equal(estListeDePrenoms(['Alice', 'Bruno']), true);
    });

    it('rejette toute autre forme, les doublons, les vides et les listes trop longues', () => {
      const invalides: unknown[] = [
        null,
        'Alice',
        { 0: 'Alice' },
        ['Alice', 3],
        ['Alice', 'alice'],
        ['Alice', ' '],
        [...douze(), 'Treize'],
      ];
      for (const valeur of invalides) {
        assert.equal(estListeDePrenoms(valeur), false, JSON.stringify(valeur));
      }
    });
  });
});
