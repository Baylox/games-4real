import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validerConfiguration } from './configuration';
import { ErreurJeu } from './erreurs';
import { configuration, copieProfonde, DONNEES, erreurDeCode, figer, prenoms } from './aides-test';
import type { CodeErreur, Configuration } from './types';

function attendreRefus(config: Configuration, code: CodeErreur): void {
  assert.throws(() => validerConfiguration(config, DONNEES), erreurDeCode(code));
}

function attendreAcceptation(config: Configuration): void {
  assert.doesNotThrow(() => validerConfiguration(config, DONNEES));
}

function validerSansErreur(config: Configuration): boolean {
  try {
    validerConfiguration(config, DONNEES);
    return true;
  } catch (erreur) {
    assert.ok(erreur instanceof ErreurJeu);
    return false;
  }
}

describe('validerConfiguration', () => {
  it('accepte une configuration valide sans rien renvoyer', () => {
    assert.equal(validerConfiguration(configuration(), DONNEES), undefined);
  });

  it('lève une ErreurJeu (sous-classe de Error) portant un code', () => {
    try {
      validerConfiguration(configuration({ prenoms: prenoms(2) }), DONNEES);
      assert.fail('une erreur était attendue');
    } catch (erreur) {
      assert.ok(erreur instanceof Error);
      assert.ok(erreur instanceof ErreurJeu);
      assert.equal(erreur.code, 'NOMBRE_JOUEURS_INVALIDE');
    }
  });

  it('ne modifie ni la configuration ni les données', () => {
    const config = figer(configuration({ prenoms: prenoms(7), nombreIntrus: 2, joueurSansMot: true }));
    const avant = copieProfonde(config);
    validerConfiguration(config, DONNEES);
    assert.deepEqual(config, avant);
  });

  describe('nombre de joueurs', () => {
    it('refuse moins de 3 joueurs', () => {
      attendreRefus(configuration({ prenoms: [] }), 'NOMBRE_JOUEURS_INVALIDE');
      attendreRefus(configuration({ prenoms: prenoms(2) }), 'NOMBRE_JOUEURS_INVALIDE');
    });

    it('accepte de 3 à 12 joueurs', () => {
      for (let n = 3; n <= 12; n++) {
        attendreAcceptation(configuration({ prenoms: prenoms(n) }));
      }
    });

    it('refuse plus de 12 joueurs', () => {
      attendreRefus(configuration({ prenoms: prenoms(13) }), 'NOMBRE_JOUEURS_INVALIDE');
    });
  });

  describe('prénoms', () => {
    it('refuse un prénom vide', () => {
      attendreRefus(configuration({ prenoms: ['Alice', '', 'Chloé', 'David'] }), 'PRENOM_VIDE');
    });

    it('refuse un prénom composé uniquement d’espaces', () => {
      attendreRefus(configuration({ prenoms: ['Alice', '   ', 'Chloé', 'David'] }), 'PRENOM_VIDE');
    });

    it('refuse deux prénoms identiques', () => {
      attendreRefus(configuration({ prenoms: ['Alice', 'Bruno', 'Alice', 'David'] }), 'PRENOM_EN_DOUBLE');
    });

    it('compare les prénoms sans tenir compte de la casse', () => {
      attendreRefus(configuration({ prenoms: ['Alice', 'Bruno', 'ALICE', 'David'] }), 'PRENOM_EN_DOUBLE');
    });

    it('compare les prénoms sans tenir compte des espaces de début et de fin', () => {
      attendreRefus(configuration({ prenoms: ['Alice', 'Bruno', '  alice ', 'David'] }), 'PRENOM_EN_DOUBLE');
    });

    it('accepte des prénoms entourés d’espaces s’ils restent distincts', () => {
      attendreAcceptation(configuration({ prenoms: [' Alice', 'Bruno ', ' Chloé ', 'David'] }));
    });
  });

  describe('nombre d’intrus', () => {
    it('refuse 0 intrus', () => {
      attendreRefus(configuration({ nombreIntrus: 0 }), 'NOMBRE_INTRUS_INVALIDE');
    });

    it('refuse 3 intrus ou plus, même avec 12 joueurs', () => {
      attendreRefus(configuration({ prenoms: prenoms(12), nombreIntrus: 3 }), 'NOMBRE_INTRUS_INVALIDE');
    });

    it('refuse un nombre d’intrus non entier', () => {
      attendreRefus(configuration({ prenoms: prenoms(8), nombreIntrus: 1.5 }), 'NOMBRE_INTRUS_INVALIDE');
    });

    it('accepte 1 intrus dès 3 joueurs', () => {
      attendreAcceptation(configuration({ prenoms: prenoms(3), nombreIntrus: 1 }));
    });

    it('refuse 2 intrus avec moins de 6 joueurs', () => {
      attendreRefus(configuration({ prenoms: prenoms(5), nombreIntrus: 2 }), 'NOMBRE_INTRUS_INVALIDE');
      attendreRefus(configuration({ prenoms: prenoms(3), nombreIntrus: 2 }), 'NOMBRE_INTRUS_INVALIDE');
    });

    it('accepte 2 intrus à partir de 6 joueurs', () => {
      attendreAcceptation(configuration({ prenoms: prenoms(6), nombreIntrus: 2 }));
      attendreAcceptation(configuration({ prenoms: prenoms(12), nombreIntrus: 2 }));
    });
  });

  describe('joueur sans mot', () => {
    it('refuse le joueur sans mot à 3 joueurs (ce code prime sur CIVILS_INSUFFISANTS)', () => {
      attendreRefus(configuration({ prenoms: prenoms(3), joueurSansMot: true }), 'SANS_MOT_INTERDIT');
    });

    it('accepte le joueur sans mot à partir de 5 joueurs avec 1 intrus', () => {
      attendreAcceptation(configuration({ prenoms: prenoms(5), joueurSansMot: true }));
    });
  });

  describe('civils strictement plus nombreux que les intrus et le joueur sans mot réunis', () => {
    it('refuse 4 joueurs avec 1 intrus et un joueur sans mot (2 civils contre 2)', () => {
      attendreRefus(configuration({ prenoms: prenoms(4), joueurSansMot: true }), 'CIVILS_INSUFFISANTS');
    });

    it('refuse 6 joueurs avec 2 intrus et un joueur sans mot (3 civils contre 3)', () => {
      attendreRefus(
        configuration({ prenoms: prenoms(6), nombreIntrus: 2, joueurSansMot: true }),
        'CIVILS_INSUFFISANTS',
      );
    });

    it('accepte 7 joueurs avec 2 intrus et un joueur sans mot (4 civils contre 3)', () => {
      attendreAcceptation(configuration({ prenoms: prenoms(7), nombreIntrus: 2, joueurSansMot: true }));
    });

    it('accepte 3 joueurs avec 1 intrus (2 civils contre 1)', () => {
      attendreAcceptation(configuration({ prenoms: prenoms(3) }));
    });
  });

  describe('dindon', () => {
    it('accepte le provocateur à partir de 5 joueurs avec 1 intrus', () => {
      attendreAcceptation(configuration({ prenoms: prenoms(5), dindon: true }));
      attendreAcceptation(configuration({ prenoms: prenoms(12), nombreIntrus: 2, joueurSansMot: true, dindon: true }));
    });

    it('refuse le provocateur à 4 joueurs, même si les civils restent assez nombreux', () => {
      attendreRefus(configuration({ prenoms: prenoms(4), dindon: true }), 'DINDON_INTERDIT');
    });

    it('refuse le provocateur à 3 joueurs (ce code prime sur CIVILS_INSUFFISANTS)', () => {
      attendreRefus(configuration({ prenoms: prenoms(3), dindon: true }), 'DINDON_INTERDIT');
    });

    it('vérifie le nombre d’intrus et le joueur sans mot avant le provocateur', () => {
      attendreRefus(configuration({ prenoms: prenoms(4), nombreIntrus: 2, dindon: true }), 'NOMBRE_INTRUS_INVALIDE');
      attendreRefus(configuration({ prenoms: prenoms(3), joueurSansMot: true, dindon: true }), 'SANS_MOT_INTERDIT');
    });

    it('vérifie les joueurs avant le provocateur', () => {
      attendreRefus(configuration({ prenoms: prenoms(2), dindon: true }), 'NOMBRE_JOUEURS_INVALIDE');
      attendreRefus(configuration({ prenoms: ['Alice', 'Bruno', 'Alice', 'David'], dindon: true }), 'PRENOM_EN_DOUBLE');
    });

    it('vérifie le provocateur avant les catégories', () => {
      attendreRefus(configuration({ prenoms: prenoms(4), dindon: true, categories: [] }), 'DINDON_INTERDIT');
    });

    it('ne compte pas le provocateur parmi les civils : 5 joueurs avec un intrus, un joueur sans mot et un provocateur sont refusés (2 civils contre 2)', () => {
      attendreRefus(configuration({ prenoms: prenoms(5), joueurSansMot: true, dindon: true }), 'CIVILS_INSUFFISANTS');
      attendreAcceptation(configuration({ prenoms: prenoms(6), joueurSansMot: true, dindon: true }));
    });

    it('ne compte pas le provocateur parmi les civils avec 2 intrus et un joueur sans mot (3 civils contre 3 à 7 joueurs)', () => {
      attendreRefus(
        configuration({ prenoms: prenoms(7), nombreIntrus: 2, joueurSansMot: true, dindon: true }),
        'CIVILS_INSUFFISANTS',
      );
      attendreAcceptation(configuration({ prenoms: prenoms(8), nombreIntrus: 2, joueurSansMot: true, dindon: true }));
      attendreAcceptation(configuration({ prenoms: prenoms(6), nombreIntrus: 2, dindon: true }));
    });

    it('ne modifie pas une configuration avec dindon', () => {
      const config = figer(configuration({ prenoms: prenoms(8), nombreIntrus: 2, joueurSansMot: true, dindon: true }));
      const avant = copieProfonde(config);
      validerConfiguration(config, DONNEES);
      assert.deepEqual(config, avant);
    });

    it('traite un provocateur absent comme un provocateur à false', () => {
      attendreAcceptation(configuration({ prenoms: prenoms(3), dindon: false }));
      attendreAcceptation(configuration({ prenoms: prenoms(4), joueurSansMot: false, dindon: undefined }));
    });

    it('suit exactement la règle pour chaque combinaison de réglages', () => {
      for (let nombre = 3; nombre <= 12; nombre++) {
        for (const nombreIntrus of [1, 2]) {
          for (const joueurSansMot of [false, true]) {
            const adversaires = nombreIntrus + (joueurSansMot ? 1 : 0);
            const sansDindon = validerSansErreur(configuration({ prenoms: prenoms(nombre), nombreIntrus, joueurSansMot }));
            const avecDindon = validerSansErreur(
              configuration({ prenoms: prenoms(nombre), nombreIntrus, joueurSansMot, dindon: true }),
            );
            assert.equal(avecDindon, sansDindon && nombre >= 5 && nombre - adversaires - 1 > adversaires, `${nombre} joueurs, ${nombreIntrus} intrus, sans mot ${joueurSansMot}`);
          }
        }
      }
    });
  });

  describe('catégories', () => {
    it('refuse une sélection vide', () => {
      attendreRefus(configuration({ categories: [] }), 'AUCUNE_CATEGORIE');
    });

    it('refuse une catégorie inconnue', () => {
      attendreRefus(configuration({ categories: ['inexistante'] }), 'CATEGORIE_INCONNUE');
    });

    it('refuse une catégorie inconnue même accompagnée d’une catégorie valide', () => {
      attendreRefus(configuration({ categories: ['noel', 'inexistante'] }), 'CATEGORIE_INCONNUE');
    });

    it('refuse une catégorie choisie qui ne contient aucune paire', () => {
      attendreRefus(configuration({ categories: ['vide'] }), 'CATEGORIE_VIDE');
      attendreRefus(configuration({ categories: ['noel', 'vide'] }), 'CATEGORIE_VIDE');
    });

    it('accepte plusieurs catégories existantes et non vides', () => {
      attendreAcceptation(configuration({ categories: ['noel', 'cuisine'] }));
    });
  });
});
