import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { ResultatJoueur } from '../session/lecture';
import {
  explicationIndisponible,
  libelleMotIntrus,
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

  it('nomme les rôles et le mot des intrus', () => {
    assert.deepEqual((['civil', 'intrus', 'sans-mot'] as const).map(libelleRole), [
      'Civil',
      'Intrus',
      'Sans mot',
    ]);
    assert.equal(libelleMotIntrus(1), 'Mot de l’intrus');
    assert.equal(libelleMotIntrus(2), 'Mot des intrus');
  });

  it('révèle le rôle sans genrer le joueur', () => {
    assert.equal(titreRevelation('Alice', 'civil'), 'Alice avait le mot des civils');
    assert.equal(titreRevelation('Alice', 'intrus'), 'Alice avait le mot de l’intrus');
    assert.equal(titreRevelation('Alice', 'sans-mot'), 'Alice n’avait pas de mot');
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

  it('écrit le nombre d’intrus en toutes lettres', () => {
    assert.equal(libelleNombreIntrus(1), 'un intrus');
    assert.equal(libelleNombreIntrus(2), 'deux intrus');
  });

  it('explique pourquoi une option est indisponible', () => {
    assert.equal(explicationIndisponible(6), 'Possible à partir de 6 joueurs.');
    assert.equal(explicationIndisponible(7, 2), 'Possible à partir de 7 joueurs avec deux intrus.');
    assert.equal(explicationIndisponible(null, 2), 'Impossible avec deux intrus.');
  });

  it('dit quoi faire quand la configuration est refusée', () => {
    assert.equal(messageConfiguration('AUCUNE_CATEGORIE'), 'Coche au moins une catégorie.');
    assert.ok(messageConfiguration('CIVILS_INSUFFISANTS').length > 0);
  });
});
