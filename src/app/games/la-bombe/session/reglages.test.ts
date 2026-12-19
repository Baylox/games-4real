import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_BOMBE } from './cles';
import { FAMILLES_BOMBE } from './donnees';
import { enregistrerFamillesCochees } from './familles-choisies';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

const TROIS = ['Alice', 'Bruno', 'Chloé'];
const TOUTES = FAMILLES_BOMBE.map((famille) => famille.id);
const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('réglages de La bombe retenus sur l’appareil', () => {
  it('propose 5 manches et la mèche normale sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), { manches: 5, meche: 'normale' });
  });

  it('retient le nombre de manches et la mèche de la partie lancée, sans les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, {
      prenoms: TROIS,
      manches: 3,
      meche: 'courte',
      familles: ['voyages'],
    });

    assert.deepEqual(lireReglages(stockage), { manches: 3, meche: 'courte' });
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_BOMBE, null, quelconque), {
      manches: 3,
      meche: 'courte',
    });
  });

  it('retient la mèche normale d’une partie lancée sans mèche', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: TROIS, manches: 10 });

    assert.deepEqual(lireReglages(stockage), { manches: 10, meche: 'normale' });
  });

  it('retombe sur 5 manches et la mèche normale devant une valeur abîmée', () => {
    for (const valeur of [null, 'trois', [3], { manches: 7 }, { manches: '3', meche: 'longue' }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_BOMBE, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 5, meche: 'normale' },
        JSON.stringify(valeur),
      );
    }
  });

  it('garde chaque valeur lisible quand l’autre est abîmée', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3, meche: 12 });
    assert.deepEqual(lireReglages(stockage), { manches: 3, meche: 'normale' });

    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 'dix', meche: 'courte' });
    assert.deepEqual(lireReglages(stockage), { manches: 5, meche: 'courte' });
  });

  it('relit les réglages enregistrés avant la mèche avec la mèche normale', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3 });

    assert.deepEqual(lireReglages(stockage), { manches: 3, meche: 'normale' });
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend les manches retenues, les familles cochées et les joueurs présents', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, {
        prenoms: ['Zoé', 'Yann', 'Xavier'],
        manches: 10,
        meche: 'courte',
      });
      enregistrerFamillesCochees(stockage, ['pour-les-petits']);

      assert.deepEqual(configurationRetenue(stockage, TROIS), {
        prenoms: TROIS,
        manches: 10,
        meche: 'courte',
        familles: ['pour-les-petits'],
      });
    });

    it('part des réglages par défaut sur un appareil neuf', () => {
      assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), TROIS), {
        prenoms: TROIS,
        manches: 5,
        meche: 'normale',
        familles: TOUTES,
      });
    });

    it('reprend toutes les familles quand aucune n’est plus cochée', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerFamillesCochees(stockage, []);

      assert.deepEqual(configurationRetenue(stockage, TROIS)?.familles, TOUTES);
    });

    it('ne monte aucune partie quand les joueurs présents ne permettent pas le jeu', () => {
      const stockage = creerStockageEnMemoire();

      assert.equal(configurationRetenue(stockage, ['Alice', 'Bruno']), null);
      assert.equal(configurationRetenue(stockage, ['Alice', 'alice', 'Bruno']), null);
    });
  });
});
