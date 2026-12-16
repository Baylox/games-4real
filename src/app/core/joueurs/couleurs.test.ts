import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  accorderCouleurs,
  couleurDuPrenom,
  couleurLibre,
  estListeDeCouleurs,
  lireCouleurs,
  NOMBRE_DE_COULEURS,
  renommerCouleur,
  type CouleurDuJoueur,
} from './couleurs';

const QUATRE = ['Alice', 'Bruno', 'Chloé', 'David'];

/** Les couleurs dans l'ordre de la table, pour des comparaisons lisibles. */
const couleursDe = (prenoms: readonly string[], couleurs: readonly CouleurDuJoueur[]): number[] =>
  prenoms.map((prenom) => couleurDuPrenom(couleurs, prenom));

describe('couleurLibre', () => {
  it('donne la première couleur qu’aucun joueur ne porte', () => {
    assert.equal(couleurLibre([]), 0);
    assert.equal(couleurLibre([0, 1, 3]), 2);
    assert.equal(couleurLibre([1, 2]), 0);
  });

  it('recommence au-delà de sept joueurs, par la couleur la moins portée', () => {
    const sept = Array.from({ length: NOMBRE_DE_COULEURS }, (_, couleur) => couleur);
    assert.equal(couleurLibre(sept), 0);
    assert.equal(couleurLibre([...sept, 0]), 1);
    assert.equal(couleurLibre([...sept, 0, 1, 2]), 3);
  });
});

describe('accorderCouleurs', () => {
  it('donne aux nouveaux joueurs, dans l’ordre de la table, la première couleur libre', () => {
    const couleurs = accorderCouleurs(QUATRE, []);
    assert.deepEqual(couleursDe(QUATRE, couleurs), [0, 1, 2, 3]);
  });

  it('garde la couleur de chacun quel que soit l’ordre de la table', () => {
    const couleurs = accorderCouleurs(QUATRE, []);
    const tournee = ['Chloé', 'David', 'Alice', 'Bruno'];
    assert.deepEqual(couleursDe(tournee, accorderCouleurs(tournee, couleurs)), [2, 3, 0, 1]);
  });

  it('libère la couleur d’un joueur retiré, que le prochain inscrit reprend', () => {
    const couleurs = accorderCouleurs(QUATRE, []);
    const sansBruno = accorderCouleurs(['Alice', 'Chloé', 'David'], couleurs);
    assert.equal(sansBruno.length, 3);
    const avecEmma = accorderCouleurs(['Alice', 'Chloé', 'David', 'Emma'], sansBruno);
    assert.deepEqual(couleursDe(['Alice', 'Chloé', 'David', 'Emma'], avecEmma), [0, 2, 3, 1]);
  });

  it('retrouve un joueur sans tenir compte de la casse', () => {
    const couleurs: CouleurDuJoueur[] = [{ prenom: 'alice', couleur: 4 }];
    assert.deepEqual(accorderCouleurs(['Alice'], couleurs), [{ prenom: 'Alice', couleur: 4 }]);
  });
});

describe('renommerCouleur', () => {
  it('garde sa couleur au joueur renommé', () => {
    const couleurs = accorderCouleurs(QUATRE, []);
    const renommees = renommerCouleur(couleurs, 'bruno', '  Bruno-Paul ');
    assert.equal(couleurDuPrenom(renommees, 'Bruno-Paul'), 1);
    assert.equal(
      renommees.some((ligne) => ligne.prenom === 'Bruno'),
      false,
    );
  });
});

describe('couleurDuPrenom', () => {
  it('reste définie pour un prénom inconnu', () => {
    const couleur = couleurDuPrenom([], 'Inconnu');
    assert.ok(Number.isInteger(couleur) && couleur >= 0 && couleur < NOMBRE_DE_COULEURS);
  });
});

describe('lireCouleurs', () => {
  it('donne aux joueurs déjà inscrits, au premier chargement, la couleur de leur place', () => {
    const neuf = [...QUATRE, 'Emma', 'Farid', 'Gaël', 'Hugo', 'Inès'];
    assert.deepEqual(couleursDe(neuf, lireCouleurs(neuf, null)), [0, 1, 2, 3, 4, 5, 6, 0, 1]);
  });

  it('relit les couleurs enregistrées, oublie les joueurs partis et colore les inconnus', () => {
    const enregistrees = [
      { prenom: 'Bruno', couleur: 5 },
      { prenom: 'Zoé', couleur: 0 },
      { prenom: 'Alice', couleur: 2 },
    ];
    const couleurs = lireCouleurs(['Alice', 'Bruno', 'Chloé'], enregistrees);
    assert.deepEqual(couleurs, [
      { prenom: 'Alice', couleur: 2 },
      { prenom: 'Bruno', couleur: 5 },
      { prenom: 'Chloé', couleur: 0 },
    ]);
  });

  it('traite une valeur illisible comme un premier chargement', () => {
    for (const valeur of [42, 'or', [{ prenom: 'Alice', couleur: 9 }], [{ prenom: 3 }], {}]) {
      assert.deepEqual(couleursDe(QUATRE, lireCouleurs(QUATRE, valeur)), [0, 1, 2, 3]);
    }
  });
});

describe('estListeDeCouleurs', () => {
  it('n’accepte qu’une liste de prénoms et de couleurs connues', () => {
    assert.equal(estListeDeCouleurs([{ prenom: 'Alice', couleur: 0 }]), true);
    assert.equal(estListeDeCouleurs([]), true);
    assert.equal(estListeDeCouleurs([{ prenom: 'Alice', couleur: NOMBRE_DE_COULEURS }]), false);
    assert.equal(estListeDeCouleurs([{ prenom: 'Alice', couleur: 1.5 }]), false);
    assert.equal(estListeDeCouleurs(null), false);
  });
});
