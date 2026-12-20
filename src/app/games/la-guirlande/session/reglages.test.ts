import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_GUIRLANDE } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

const JOUEURS = ['Alice', 'Bruno'];
const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('réglages de La guirlande retenus sur l’appareil', () => {
  it('propose 3 manches, une papillote par tour, sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), {
      manches: 3,
      deuxPapillotes: false,
      aRebours: false,
    });
  });

  it('retient « Deux papillotes à la fois »', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, {
      prenoms: JOUEURS,
      manches: 3,
      deuxPapillotes: true,
      aRebours: false,
    });

    assert.deepEqual(lireReglages(stockage), { manches: 3, deuxPapillotes: true, aRebours: false });
    assert.deepEqual(configurationRetenue(stockage, JOUEURS), {
      prenoms: JOUEURS,
      manches: 3,
      deuxPapillotes: true,
      aRebours: false,
    });
  });

  it('retient « À rebours »', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 5, aRebours: true });

    assert.deepEqual(lireReglages(stockage), { manches: 5, deuxPapillotes: false, aRebours: true });
    assert.deepEqual(configurationRetenue(stockage, JOUEURS), {
      prenoms: JOUEURS,
      manches: 5,
      deuxPapillotes: false,
      aRebours: true,
    });
  });

  it('lit des réglages retenus avant l’option comme une papillote par tour', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_GUIRLANDE, { manches: 5 });

    assert.deepEqual(lireReglages(stockage), {
      manches: 5,
      deuxPapillotes: false,
      aRebours: false,
    });
  });

  it('retient le nombre de manches de la partie lancée, sans les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 5 });

    assert.deepEqual(lireReglages(stockage), {
      manches: 5,
      deuxPapillotes: false,
      aRebours: false,
    });
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_GUIRLANDE, null, quelconque), {
      manches: 5,
      deuxPapillotes: false,
      aRebours: false,
    });
  });

  it('retombe sur 3 manches devant une valeur abîmée', () => {
    for (const valeur of [
      null,
      'cinq',
      [5],
      { manches: 10 },
      { manches: '5' },
      { manches: 3, deuxPapillotes: 'oui' },
      { manches: 3, aRebours: 'oui' },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_GUIRLANDE, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 3, deuxPapillotes: false, aRebours: false },
        JSON.stringify(valeur),
      );
    }
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend les manches retenues avec les joueurs présents', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, { prenoms: ['Zoé', 'Yann', 'Xavier'], manches: 5 });

      assert.deepEqual(configurationRetenue(stockage, JOUEURS), {
        prenoms: JOUEURS,
        manches: 5,
        deuxPapillotes: false,
        aRebours: false,
      });
    });

    it('part des réglages par défaut sur un appareil neuf', () => {
      assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), JOUEURS), {
        prenoms: JOUEURS,
        manches: 3,
        deuxPapillotes: false,
        aRebours: false,
      });
    });

    it('ne monte aucune partie quand les joueurs présents ne permettent pas le jeu', () => {
      const stockage = creerStockageEnMemoire();

      assert.equal(configurationRetenue(stockage, ['Alice']), null);
      assert.equal(configurationRetenue(stockage, ['Alice', 'alice']), null);
    });
  });
});
