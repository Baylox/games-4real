import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_FAMILLES_ECARTEES_COMPLICE, CLE_REGLAGES_COMPLICE } from './cles';
import { FAMILLES_COMPLICE } from './donnees';
import { enregistrerFamillesCochees } from './familles-choisies';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

const JOUEURS = ['Alice', 'Bruno', 'Chloé', 'David'];
const TOUTES = FAMILLES_COMPLICE.map((famille) => famille.id);
const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('réglages du Complice retenus sur l’appareil', () => {
  it('propose 3 manches sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), {
      manches: 3,
      compliceDemasqueRuine: false,
    });
  });

  it('retient le nombre de manches de la partie lancée, sans les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 5 });

    assert.deepEqual(lireReglages(stockage), { manches: 5, compliceDemasqueRuine: false });
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_COMPLICE, null, quelconque), {
      manches: 5,
      compliceDemasqueRuine: false,
    });
  });

  it('retombe sur 3 manches devant une valeur abîmée', () => {
    for (const valeur of [null, 'cinq', [5], { manches: 10 }, { manches: '5' }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_COMPLICE, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 3, compliceDemasqueRuine: false },
        JSON.stringify(valeur),
      );
    }
  });

  it('retient « Complice démasqué, complice ruiné » de la partie lancée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 3, compliceDemasqueRuine: true });

    assert.deepEqual(lireReglages(stockage), { manches: 3, compliceDemasqueRuine: true });
  });

  it('relit sans l’option les réglages retenus avant elle, ou une valeur abîmée', () => {
    for (const valeur of [
      { manches: 5 },
      { manches: 5, compliceDemasqueRuine: 'oui' },
      { manches: 5, compliceDemasqueRuine: 1 },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_COMPLICE, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 5, compliceDemasqueRuine: false },
        JSON.stringify(valeur),
      );
    }
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend les manches retenues, les familles cochées et les joueurs présents', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, {
        prenoms: ['Zoé', 'Yann', 'Xavier', 'Willy'],
        manches: 5,
        compliceDemasqueRuine: true,
      });
      enregistrerFamillesCochees(stockage, ['geographie']);

      assert.deepEqual(configurationRetenue(stockage, JOUEURS), {
        prenoms: JOUEURS,
        manches: 5,
        compliceDemasqueRuine: true,
        familles: ['geographie'],
      });
    });

    it('reprend toutes les familles quand aucune n’est plus cochée', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerFamillesCochees(stockage, []);

      assert.deepEqual(configurationRetenue(stockage, JOUEURS)?.familles, TOUTES);
    });

    it('reprend les familles par défaut sur un appareil qui ne gardait que « Pour les petits »', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_FAMILLES_ECARTEES_COMPLICE, ['pour-tout-le-monde']);

      assert.deepEqual(configurationRetenue(stockage, JOUEURS)?.familles, TOUTES);
    });

    it('part des réglages par défaut sur un appareil neuf', () => {
      assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), JOUEURS), {
        prenoms: JOUEURS,
        manches: 3,
        compliceDemasqueRuine: false,
        familles: TOUTES,
      });
    });

    it('ne monte aucune partie quand les joueurs présents ne permettent pas le jeu', () => {
      const stockage = creerStockageEnMemoire();

      assert.equal(configurationRetenue(stockage, ['Alice', 'Bruno', 'Chloé']), null);
      assert.equal(configurationRetenue(stockage, ['Alice', 'alice', 'Bruno', 'Chloé']), null);
    });
  });
});
