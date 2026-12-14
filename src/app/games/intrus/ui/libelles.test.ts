import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { ResultatJoueur } from '../session/lecture';
import {
  annonceIntrus,
  annoncesDeFin,
  annonceSansMot,
  consigneAffichage,
  explicationIndisponible,
  libelleModeAffichage,
  libelleNombreIntrus,
  messageConfiguration,
  libelleRole,
  libelleSuite,
  texteRevelation,
  titreRevelation,
  titreVictoire,
} from './libelles';

const joueurs: ResultatJoueur[] = [
  { id: 0, prenom: 'Alice', role: 'civil', elimine: false, points: 0 },
  { id: 1, prenom: 'Bruno', role: 'sans-mot', elimine: true, points: 8 },
];

describe('libellés de L’intrus', () => {
  it('annonce le camp gagnant en accordant le nombre d’intrus', () => {
    assert.equal(
      titreVictoire({ vainqueur: 'civils', nombreIntrus: 1, joueurs }),
      'Les civils gagnent',
    );
    assert.equal(
      titreVictoire({ vainqueur: 'intrus', nombreIntrus: 1, joueurs }),
      'L’intrus gagne',
    );
    assert.equal(
      titreVictoire({ vainqueur: 'intrus', nombreIntrus: 2, joueurs }),
      'Les intrus gagnent',
    );
    assert.equal(
      titreVictoire({ vainqueur: 'sans-mot', nombreIntrus: 1, joueurs }),
      'Bruno gagne la partie',
    );
  });

  it('nomme les rôles', () => {
    assert.deepEqual((['civil', 'intrus', 'sans-mot'] as const).map(libelleRole), [
      'Civil',
      'Intrus',
      'Sans mot',
    ]);
  });

  it('dit en fin de partie qui était l’intrus, en accordant au nombre', () => {
    assert.equal(annonceIntrus(['Camille']), 'L’intrus était Camille');
    assert.equal(annonceIntrus(['Camille', 'Léa']), 'Les intrus étaient Camille et Léa');
  });

  it('nomme le joueur sans mot, et dit s’il a gagné en devinant le mot des civils', () => {
    assert.equal(annonceSansMot('Joris', false), 'Le joueur sans mot était Joris');
    assert.equal(
      annonceSansMot('Joris', true),
      'Le joueur sans mot était Joris, qui a deviné le mot des civils',
    );
  });

  it('révèle le rôle sans genrer le joueur', () => {
    assert.equal(titreRevelation('Alice', 'civil'), 'Alice avait le mot des civils');
    assert.equal(titreRevelation('Alice', 'intrus'), 'Alice avait le mot de l’intrus');
    assert.equal(titreRevelation('Alice', 'sans-mot'), 'Alice n’avait pas de mot');
  });

  it('annonce d’abord les intrus, sauf quand le joueur sans mot gagne', () => {
    const camille = { prenom: 'Camille' };
    const lea = { prenom: 'Léa' };
    const joris = { prenom: 'Joris' };
    assert.deepEqual(annoncesDeFin({ vainqueur: 'civils', intrus: [camille], sansMot: null }), [
      { role: 'intrus', joueurs: [camille], texte: 'L’intrus était Camille' },
    ]);
    assert.deepEqual(
      annoncesDeFin({ vainqueur: 'intrus', intrus: [camille, lea], sansMot: joris }).map(
        (annonce) => annonce.texte,
      ),
      ['Les intrus étaient Camille et Léa', 'Le joueur sans mot était Joris'],
    );
    assert.deepEqual(annoncesDeFin({ vainqueur: 'sans-mot', intrus: [camille], sansMot: joris }), [
      {
        role: 'sans-mot',
        joueurs: [joris],
        texte: 'Le joueur sans mot était Joris, qui a deviné le mot des civils',
      },
      { role: 'intrus', joueurs: [camille], texte: 'L’intrus était Camille' },
    ]);
  });

  it('explique la suite de la révélation et nomme l’action suivante', () => {
    assert.match(texteRevelation('Alice', 'sans-mot', 'devinette'), /Alice/);
    assert.match(texteRevelation('Alice', 'civil', 'tour-suivant'), /continue/);
    // Avec un joueur sans mot encore en jeu, l'élimination du seul intrus ne termine pas la partie.
    assert.doesNotMatch(texteRevelation('Alice', 'intrus', 'tour-suivant'), /intrus/);
    assert.equal(libelleSuite('devinette'), 'Passer à la devinette');
    assert.equal(libelleSuite('fin'), 'Voir les résultats');
    assert.equal(libelleSuite('tour-suivant'), 'Commencer le tour suivant');
  });

  it('écrit le nombre d’intrus en chiffres, pour des choix côte à côte', () => {
    assert.equal(libelleNombreIntrus(1), '1 intrus');
    assert.equal(libelleNombreIntrus(2), '2 intrus');
  });

  it('explique pourquoi une option est indisponible', () => {
    assert.equal(explicationIndisponible(6), 'Possible à partir de 6 joueurs.');
    assert.equal(explicationIndisponible(7, 2), 'Possible à partir de 7 joueurs avec 2 intrus.');
    assert.equal(explicationIndisponible(null, 2), 'Impossible avec 2 intrus.');
  });

  it('adapte la consigne de la papillote au mode d’affichage du mot', () => {
    assert.equal(
      consigneAffichage('maintenir', false),
      'Maintiens le doigt sur ta papillote pour lire ton mot',
    );
    assert.equal(consigneAffichage('maintenir', true), 'Relâche pour cacher ton mot');
    assert.equal(consigneAffichage('toucher', false), 'Touche ta papillote pour lire ton mot');
    assert.equal(consigneAffichage('toucher', true), 'Touche-la encore pour cacher ton mot');
  });

  it('nomme les deux modes d’affichage du mot', () => {
    assert.equal(libelleModeAffichage('maintenir'), 'Maintenir appuyé');
    assert.equal(libelleModeAffichage('toucher'), 'Toucher pour afficher, toucher pour cacher');
  });

  it('dit quoi faire quand la configuration est refusée', () => {
    assert.equal(messageConfiguration('AUCUNE_CATEGORIE'), 'Coche au moins une catégorie.');
    assert.ok(messageConfiguration('CIVILS_INSUFFISANTS').length > 0);
  });
});
