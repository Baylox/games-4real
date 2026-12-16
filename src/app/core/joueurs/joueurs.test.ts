import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ajouterJoueur,
  basculerPause,
  deplacerJoueur,
  estEnPause,
  estListeDePrenoms,
  fairePasserEnTete,
  joueursPresents,
  lirePauses,
  LONGUEUR_MAXIMALE_PRENOM,
  MAXIMUM_JOUEURS,
  memePrenom,
  nettoyerPrenom,
  peutTirerQuiCommence,
  renommerEnPause,
  renommerJoueur,
  retirerJoueur,
  tirerQuiCommence,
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

  describe('fairePasserEnTete', () => {
    const QUATRE: readonly string[] = Object.freeze(['Alice', 'Bruno', 'Chloé', 'David']);

    it('fait tourner la tablée : le joueur passe en tête, les autres suivent dans l’ordre', () => {
      assert.deepEqual(fairePasserEnTete(QUATRE, 2), ['Chloé', 'David', 'Alice', 'Bruno']);
      assert.deepEqual(fairePasserEnTete(QUATRE, 3), ['David', 'Alice', 'Bruno', 'Chloé']);
      assert.deepEqual(QUATRE, ['Alice', 'Bruno', 'Chloé', 'David']);
    });

    it('ne change rien quand le joueur est déjà en tête', () => {
      assert.deepEqual(fairePasserEnTete(QUATRE, 0), ['Alice', 'Bruno', 'Chloé', 'David']);
    });

    it('refuse une position hors de la liste', () => {
      assert.throws(() => fairePasserEnTete(QUATRE, 4), erreurDeCode('POSITION_INVALIDE'));
      assert.throws(() => fairePasserEnTete(QUATRE, -1), erreurDeCode('POSITION_INVALIDE'));
    });
  });

  describe('tirerQuiCommence', () => {
    const QUATRE: readonly string[] = Object.freeze(['Alice', 'Bruno', 'Chloé', 'David']);

    it('tire un joueur présent et renvoie sa place dans la liste complète', () => {
      assert.equal(
        tirerQuiCommence(QUATRE, [], () => 0),
        0,
      );
      assert.equal(
        tirerQuiCommence(QUATRE, [], () => 0.5),
        2,
      );
      assert.equal(
        tirerQuiCommence(QUATRE, [], () => 0.99),
        3,
      );
    });

    it('ne tire jamais un joueur en pause', () => {
      const tires = new Set<number>();
      for (let i = 0; i < 20; i++) {
        tires.add(tirerQuiCommence(QUATRE, ['bruno', 'David'], () => i / 20) as number);
      }
      assert.deepEqual([...tires].sort(), [0, 2]);
    });

    it('reste dans la liste même si le hasard rend 1', () => {
      assert.equal(
        tirerQuiCommence(QUATRE, ['Bruno'], () => 1),
        3,
      );
    });

    it('ne tire personne à moins de deux joueurs présents', () => {
      assert.equal(
        tirerQuiCommence([], [], () => 0),
        null,
      );
      assert.equal(
        tirerQuiCommence(['Alice'], [], () => 0),
        null,
      );
      assert.equal(
        tirerQuiCommence(QUATRE, ['Alice', 'Bruno', 'Chloé'], () => 0),
        null,
      );
    });
  });

  describe('peutTirerQuiCommence', () => {
    it('demande au moins deux joueurs présents', () => {
      assert.equal(peutTirerQuiCommence(['Alice'], []), false);
      assert.equal(peutTirerQuiCommence(TROIS, ['Alice', 'Bruno']), false);
      assert.equal(peutTirerQuiCommence(TROIS, ['Alice']), true);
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

  describe('estEnPause', () => {
    it('reconnaît un joueur en pause sans tenir compte de la casse', () => {
      assert.equal(estEnPause(['Bruno'], 'bruno'), true);
      assert.equal(estEnPause(['Bruno'], 'Alice'), false);
      assert.equal(estEnPause([], 'Alice'), false);
    });
  });

  describe('joueursPresents', () => {
    it('garde tout le monde, dans l’ordre, quand personne n’est en pause', () => {
      assert.deepEqual(joueursPresents(TROIS, []), ['Alice', 'Bruno', 'Chloé']);
    });

    it('écarte les joueurs en pause sans changer l’ordre des autres ni la liste reçue', () => {
      assert.deepEqual(joueursPresents(TROIS, ['Bruno']), ['Alice', 'Chloé']);
      assert.deepEqual(joueursPresents(TROIS, ['Chloé', 'Alice']), ['Bruno']);
      assert.deepEqual(TROIS, ['Alice', 'Bruno', 'Chloé']);
    });
  });

  describe('basculerPause', () => {
    it('met en pause le joueur à la position donnée', () => {
      assert.deepEqual(basculerPause(TROIS, [], 1), ['Bruno']);
    });

    it('fait reprendre un joueur déjà en pause', () => {
      assert.deepEqual(basculerPause(TROIS, ['Bruno', 'Chloé'], 1), ['Chloé']);
    });

    it('range les joueurs en pause dans l’ordre de la table, sans modifier la liste reçue', () => {
      const enPause: readonly string[] = Object.freeze(['Chloé']);
      assert.deepEqual(basculerPause(TROIS, enPause, 0), ['Alice', 'Chloé']);
      assert.deepEqual(enPause, ['Chloé']);
    });

    it('refuse une position hors de la liste', () => {
      for (const index of [-1, 3, 1.5]) {
        assert.throws(() => basculerPause(TROIS, [], index), erreurDeCode('POSITION_INVALIDE'));
      }
    });
  });

  describe('renommerEnPause', () => {
    it('suit le nouveau prénom d’un joueur en pause', () => {
      assert.deepEqual(renommerEnPause(['Bruno', 'Chloé'], 'Bruno', ' Bruno  B. '), [
        'Bruno B.',
        'Chloé',
      ]);
    });

    it('ne change rien quand le joueur renommé n’est pas en pause', () => {
      assert.deepEqual(renommerEnPause(['Chloé'], 'Bruno', 'Bruno B.'), ['Chloé']);
    });
  });

  describe('lirePauses', () => {
    it('relit les prénoms en pause, écrits comme dans la liste des joueurs et dans son ordre', () => {
      assert.deepEqual(lirePauses(TROIS, ['chloé', 'Alice']), ['Alice', 'Chloé']);
    });

    it('oublie un prénom qui n’est plus dans la liste, par exemple après un retrait', () => {
      assert.deepEqual(lirePauses(['Alice', 'Chloé'], ['Bruno', 'Chloé']), ['Chloé']);
    });

    it('ne garde qu’une fois un prénom répété', () => {
      assert.deepEqual(lirePauses(TROIS, ['Bruno', 'bruno']), ['Bruno']);
    });

    it('ne met personne en pause quand rien n’a été enregistré ou que la forme est inattendue', () => {
      const invalides: unknown[] = [undefined, null, 'Bruno', { 0: 'Bruno' }, ['Bruno', 3], 42];
      for (const valeur of invalides) {
        assert.deepEqual(lirePauses(TROIS, valeur), [], JSON.stringify(valeur));
      }
    });
  });
});
