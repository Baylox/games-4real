import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie } from './partie';
import {
  configuration,
  copieProfonde,
  DONNEES,
  erreurDeCode,
  figer,
  idsDeRole,
  mulberry32,
  pourChaqueGraine,
  prenoms,
} from './aides-test';
import type { Configuration, Partie } from './types';

function creer(config: Configuration, alea = mulberry32(42), dejaJouees: readonly string[] = []): Partie {
  return creerPartie(config, DONNEES, dejaJouees, alea);
}

describe('creerPartie', () => {
  it('démarre une partie en cours, sans vainqueur ni élimination', () => {
    const partie = creer(configuration());
    assert.equal(partie.statut, 'en-cours');
    assert.equal(partie.vainqueur, null);
    assert.deepEqual(partie.eliminations, []);
  });

  it('crée un joueur par prénom, dans l’ordre de saisie, avec un id égal à sa position', () => {
    const partie = creer(configuration({ prenoms: prenoms(7) }));
    assert.deepEqual(
      partie.joueurs.map((j) => [j.id, j.prenom]),
      prenoms(7).map((p, i) => [i, p]),
    );
    assert.ok(partie.joueurs.every((j) => j.elimine === false));
  });

  it('enregistre les prénoms débarrassés des espaces de début et de fin', () => {
    const partie = creer(configuration({ prenoms: ['  Alice', 'Bruno  ', ' Chloé '] }));
    assert.deepEqual(partie.joueurs.map((j) => j.prenom), ['Alice', 'Bruno', 'Chloé']);
  });

  it('attribue le bon nombre de chaque rôle', () => {
    const cas: Array<[number, number, boolean]> = [
      [3, 1, false], [4, 1, false], [5, 1, true], [6, 2, false],
      [7, 2, true], [8, 1, true], [12, 2, true], [12, 1, false],
    ];
    for (const [nombre, nombreIntrus, joueurSansMot] of cas) {
      pourChaqueGraine((alea) => {
        const partie = creer(configuration({ prenoms: prenoms(nombre), nombreIntrus, joueurSansMot }), alea);
        assert.equal(partie.joueurs.length, nombre);
        assert.equal(idsDeRole(partie, 'intrus').length, nombreIntrus);
        assert.equal(idsDeRole(partie, 'sans-mot').length, joueurSansMot ? 1 : 0);
        assert.equal(idsDeRole(partie, 'civil').length, nombre - nombreIntrus - (joueurSansMot ? 1 : 0));
      });
    }
  });

  it('donne le mot des civils aux civils, le mot des intrus aux intrus et aucun mot au joueur sans mot', () => {
    pourChaqueGraine((alea) => {
      const partie = creer(configuration({ prenoms: prenoms(8), nombreIntrus: 2, joueurSansMot: true }), alea);
      assert.notEqual(partie.paire.motCivil, partie.paire.motIntrus);
      for (const joueur of partie.joueurs) {
        const attendu =
          joueur.role === 'civil' ? partie.paire.motCivil
          : joueur.role === 'intrus' ? partie.paire.motIntrus
          : null;
        assert.equal(joueur.mot, attendu);
      }
    });
  });

  it('tire la paire parmi les catégories choisies en évitant les paires déjà jouées', () => {
    const dejaJouees = ['noel:Sapin/Guirlande', 'noel:Renne/Traîneau'];
    pourChaqueGraine((alea) => {
      const partie = creer(configuration(), alea, dejaJouees);
      assert.equal(partie.paire.identifiant, 'noel:Bûche/Gâteau');
      assert.equal(partie.paire.idCategorie, 'noel');
      assert.deepEqual([partie.paire.motCivil, partie.paire.motIntrus].sort(), ['Bûche', 'Gâteau']);
    });
  });

  it('ne désigne pas toujours le même joueur comme intrus', () => {
    const intrus = new Set<number>();
    pourChaqueGraine((alea) => {
      intrus.add(idsDeRole(creer(configuration(), alea), 'intrus')[0]);
    });
    assert.deepEqual([...intrus].sort(), [0, 1, 2, 3, 4]);
  });

  it('ne désigne pas toujours le même joueur comme joueur sans mot', () => {
    const sansMot = new Set<number>();
    pourChaqueGraine((alea) => {
      sansMot.add(idsDeRole(creer(configuration({ joueurSansMot: true }), alea), 'sans-mot')[0]);
    });
    assert.deepEqual([...sansMot].sort(), [0, 1, 2, 3, 4]);
  });

  describe('avec un provocateur', () => {
    it('attribue un seul dindon en plus des autres rôles, aux dépens d’un civil', () => {
      const cas: Array<[number, number, boolean]> = [
        [5, 1, false], [6, 1, true], [6, 2, false], [8, 2, true], [12, 2, true], [12, 1, false],
      ];
      for (const [nombre, nombreIntrus, joueurSansMot] of cas) {
        pourChaqueGraine((alea) => {
          const partie = creer(configuration({ prenoms: prenoms(nombre), nombreIntrus, joueurSansMot, dindon: true }), alea);
          assert.equal(partie.joueurs.length, nombre);
          assert.equal(idsDeRole(partie, 'dindon').length, 1);
          assert.equal(idsDeRole(partie, 'intrus').length, nombreIntrus);
          assert.equal(idsDeRole(partie, 'sans-mot').length, joueurSansMot ? 1 : 0);
          assert.equal(idsDeRole(partie, 'civil').length, nombre - nombreIntrus - (joueurSansMot ? 1 : 0) - 1);
        });
      }
    });

    it('n’attribue aucun dindon quand l’option est absente ou décochée', () => {
      pourChaqueGraine((alea) => {
        assert.deepEqual(idsDeRole(creer(configuration({ prenoms: prenoms(8), joueurSansMot: true }), alea), 'dindon'), []);
        assert.deepEqual(idsDeRole(creer(configuration({ prenoms: prenoms(8), dindon: false }), alea), 'dindon'), []);
      });
    });

    it('donne le mot des civils au provocateur', () => {
      pourChaqueGraine((alea) => {
        const partie = creer(configuration({ prenoms: prenoms(8), nombreIntrus: 2, joueurSansMot: true, dindon: true }), alea);
        const dindon = partie.joueurs.find((joueur) => joueur.role === 'dindon');
        assert.equal(dindon?.mot, partie.paire.motCivil);
        for (const joueur of partie.joueurs.filter((j) => j.role === 'civil')) {
          assert.equal(joueur.mot, partie.paire.motCivil);
        }
        for (const joueur of partie.joueurs.filter((j) => j.role === 'intrus')) {
          assert.equal(joueur.mot, partie.paire.motIntrus);
        }
      });
    });

    it('ne désigne pas toujours le même joueur comme dindon', () => {
      const dindons = new Set<number>();
      pourChaqueGraine((alea) => {
        dindons.add(idsDeRole(creer(configuration({ dindon: true }), alea), 'dindon')[0]);
      });
      assert.deepEqual([...dindons].sort(), [0, 1, 2, 3, 4]);
    });

    it('tire la même partie que l’option soit absente ou décochée', () => {
      pourChaqueGraine((_, graine) => {
        const sansOption = creer(configuration({ prenoms: prenoms(7), joueurSansMot: true }), mulberry32(graine));
        const decochee = creer(configuration({ prenoms: prenoms(7), joueurSansMot: true, dindon: false }), mulberry32(graine));
        assert.deepEqual(decochee, sansOption);
      });
    });

    it('lève DINDON_INTERDIT si le nombre de joueurs ne le permet pas', () => {
      assert.throws(() => creer(configuration({ prenoms: prenoms(4), dindon: true })), erreurDeCode('DINDON_INTERDIT'));
      assert.throws(
        () => creer(configuration({ prenoms: prenoms(5), joueurSansMot: true, dindon: true })),
        erreurDeCode('CIVILS_INSUFFISANTS'),
      );
    });
  });

  it('ne modifie ni la configuration, ni les données, ni les paires déjà jouées', () => {
    const config = figer(configuration({ prenoms: [' Alice ', 'Bruno', 'Chloé', 'David', 'Emma', 'Fanny'], nombreIntrus: 2 }));
    const dejaJouees = figer(['noel:Sapin/Guirlande']);
    const avantConfig = copieProfonde(config);
    const avantDonnees = copieProfonde(DONNEES);
    creerPartie(config, DONNEES, dejaJouees, mulberry32(7));
    assert.deepEqual(config, avantConfig);
    assert.deepEqual(DONNEES, avantDonnees);
    assert.deepEqual(dejaJouees, ['noel:Sapin/Guirlande']);
  });

  it('valide la configuration et lève les mêmes erreurs que validerConfiguration', () => {
    assert.throws(() => creer(configuration({ prenoms: prenoms(2) })), erreurDeCode('NOMBRE_JOUEURS_INVALIDE'));
    assert.throws(() => creer(configuration({ nombreIntrus: 2 })), erreurDeCode('NOMBRE_INTRUS_INVALIDE'));
    assert.throws(
      () => creer(configuration({ prenoms: prenoms(4), joueurSansMot: true })),
      erreurDeCode('CIVILS_INSUFFISANTS'),
    );
    assert.throws(() => creer(configuration({ categories: ['inexistante'] })), erreurDeCode('CATEGORIE_INCONNUE'));
  });
});
