import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_PAIRE } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

const NEUF = {
  prenoms: [],
  avecPendule: false,
  minutes: [5, 5],
  ajout: 0,
  accusations: [1, 1],
};

const RETENUS = {
  prenoms: ['Léa', 'Papi'],
  avecPendule: true,
  minutes: [15, 5],
  ajout: 2,
  accusations: [1, 2],
} as const;

describe('réglages d’Échec et paire retenus sur l’appareil', () => {
  it('propose une partie sans limite de temps, une accusation chacun, sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), NEUF);
  });

  it('retient les joueurs, leurs couleurs, le temps et les accusations de la partie lancée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, RETENUS);

    assert.deepEqual(lireReglages(stockage), RETENUS);
    assert.ok(
      stockage.lire<unknown>(
        CLE_REGLAGES_PAIRE,
        null,
        (valeur): valeur is unknown => valeur !== undefined,
      ),
    );
  });

  it('remplace chaque valeur illisible par sa valeur par défaut', () => {
    for (const valeur of [
      null,
      'Léa',
      { prenoms: ['Léa'], avecPendule: 'oui', minutes: [4, 5], ajout: 3, accusations: [2, 2] },
      { prenoms: ['Léa', 42], minutes: [5, 5, 5], accusations: 1 },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_PAIRE, valeur);

      assert.deepEqual(lireReglages(stockage), NEUF, JSON.stringify(valeur));
    }
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend les deux joueurs retenus, leurs couleurs, leurs temps et leurs accusations', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, RETENUS);

      assert.deepEqual(configurationRetenue(stockage, ['Maman', 'papi', 'Tom', 'Léa']), {
        ...RETENUS,
        prenoms: ['Léa', 'papi'],
      });
    });

    it('prend les deux premiers présents, temps et accusations par défaut, si un joueur manque', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, RETENUS);

      assert.deepEqual(configurationRetenue(stockage, ['Maman', 'Tom', 'Léa']), {
        prenoms: ['Maman', 'Tom'],
        avecPendule: true,
        minutes: [5, 5],
        ajout: 2,
        accusations: [1, 1],
      });
    });

    it('ne monte aucune partie avec moins de deux joueurs présents', () => {
      assert.equal(configurationRetenue(creerStockageEnMemoire(), ['Léa']), null);
      assert.equal(configurationRetenue(creerStockageEnMemoire(), ['Léa', 'léa']), null);
    });
  });
});
