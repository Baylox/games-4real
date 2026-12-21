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
  toucheEnSilence: false,
};

const RETENUS = {
  prenoms: ['Léa', 'Bruno'],
  avecPendule: true,
  minutes: [15, 5],
  ajout: 2,
  toucheEnSilence: true,
} as const;

describe('réglages d’Échec et paire retenus sur l’appareil', () => {
  it('propose une partie sans limite de temps, une accusation chacun, sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), NEUF);
  });

  it('retient les joueurs, leurs couleurs et le temps de la partie lancée', () => {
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
      { prenoms: ['Léa'], avecPendule: 'oui', minutes: [4, 5], ajout: 3 },
      { prenoms: ['Léa', 42], minutes: [5, 5, 5] },
      { toucheEnSilence: 'oui' },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_PAIRE, valeur);

      assert.deepEqual(lireReglages(stockage), NEUF, JSON.stringify(valeur));
    }
  });

  it('lit l’option « Touché en silence » décochée dans les réglages d’avant l’option', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_PAIRE, {
      prenoms: ['Léa', 'Bruno'],
      avecPendule: true,
      minutes: [15, 5],
      ajout: 2,
    });

    assert.deepEqual(lireReglages(stockage), { ...RETENUS, toucheEnSilence: false });
  });

  it('lit sans planter les réglages d’avant, qui donnaient deux accusations à un joueur', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_PAIRE, { ...RETENUS, accusations: [2, 1] });

    assert.deepEqual(lireReglages(stockage), RETENUS);
    assert.deepEqual(configurationRetenue(stockage, ['Léa', 'Bruno']), RETENUS);
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend les deux joueurs retenus, leurs couleurs et leurs temps', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, RETENUS);

      assert.deepEqual(configurationRetenue(stockage, ['Maman', 'bruno', 'Tom', 'Léa']), {
        ...RETENUS,
        prenoms: ['Léa', 'bruno'],
      });
    });

    it('prend les deux premiers présents, à 5 minutes chacun, si un joueur manque', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, RETENUS);

      assert.deepEqual(configurationRetenue(stockage, ['Maman', 'Tom', 'Léa']), {
        prenoms: ['Maman', 'Tom'],
        avecPendule: true,
        minutes: [5, 5],
        ajout: 2,
        toucheEnSilence: true,
      });
    });

    it('ne monte aucune partie avec moins de deux joueurs présents', () => {
      assert.equal(configurationRetenue(creerStockageEnMemoire(), ['Léa']), null);
      assert.equal(configurationRetenue(creerStockageEnMemoire(), ['Léa', 'léa']), null);
    });
  });
});
