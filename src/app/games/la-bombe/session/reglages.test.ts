import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_BOMBE, CLE_THEMES_FAMILLE_BOMBE } from './cles';
import { FAMILLES_BOMBE } from './donnees';
import { enregistrerFamillesCochees } from './familles-choisies';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';
import { ID_FAMILLE_THEMES } from './themes-famille';

const TROIS = ['Alice', 'Bruno', 'Chloé'];
const TOUTES = FAMILLES_BOMBE.map((famille) => famille.id);
const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('réglages de La bombe retenus sur l’appareil', () => {
  it('propose 5 manches et la mèche normale sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), {
      manches: 5,
      meche: 'normale',
      derniereMancheExplosive: false,
      demiTour: false,
    });
  });

  it('retient le nombre de manches et la mèche de la partie lancée, sans les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, {
      prenoms: TROIS,
      manches: 3,
      meche: 'courte',
      familles: ['voyages'],
    });

    assert.deepEqual(lireReglages(stockage), {
      manches: 3,
      meche: 'courte',
      derniereMancheExplosive: false,
      demiTour: false,
    });
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_BOMBE, null, quelconque), {
      manches: 3,
      meche: 'courte',
      derniereMancheExplosive: false,
      demiTour: false,
    });
  });

  it('retient la mèche normale d’une partie lancée sans mèche', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: TROIS, manches: 10 });

    assert.deepEqual(lireReglages(stockage), {
      manches: 10,
      meche: 'normale',
      derniereMancheExplosive: false,
      demiTour: false,
    });
  });

  it('retombe sur 5 manches et la mèche normale devant une valeur abîmée', () => {
    for (const valeur of [null, 'trois', [3], { manches: 7 }, { manches: '3', meche: 'longue' }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_BOMBE, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 5, meche: 'normale', derniereMancheExplosive: false, demiTour: false },
        JSON.stringify(valeur),
      );
    }
  });

  it('garde chaque valeur lisible quand l’autre est abîmée', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3, meche: 12 });
    assert.deepEqual(lireReglages(stockage), {
      manches: 3,
      meche: 'normale',
      derniereMancheExplosive: false,
      demiTour: false,
    });

    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 'dix', meche: 'courte' });
    assert.deepEqual(lireReglages(stockage), {
      manches: 5,
      meche: 'courte',
      derniereMancheExplosive: false,
      demiTour: false,
    });
  });

  it('relit les réglages enregistrés avant la mèche avec la mèche normale', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3 });

    assert.deepEqual(lireReglages(stockage), {
      manches: 3,
      meche: 'normale',
      derniereMancheExplosive: false,
      demiTour: false,
    });
  });

  it('retient « Dernière manche explosive » de la partie lancée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: TROIS, manches: 3, derniereMancheExplosive: true });

    assert.equal(lireReglages(stockage).derniereMancheExplosive, true);
    assert.equal(configurationRetenue(stockage, TROIS)?.derniereMancheExplosive, true);
  });

  it('relit sans dernière manche explosive les réglages d’avant l’option ou abîmés', () => {
    for (const derniereMancheExplosive of [undefined, 'oui', 1, null]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3, meche: 'courte', derniereMancheExplosive });

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 3, meche: 'courte', derniereMancheExplosive: false, demiTour: false },
        String(derniereMancheExplosive),
      );
    }
  });

  it('retient « Demi-tour » de la partie lancée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: TROIS, manches: 3, demiTour: true });

    assert.equal(lireReglages(stockage).demiTour, true);
    assert.equal(configurationRetenue(stockage, TROIS)?.demiTour, true);
  });

  it('relit sans demi-tour les réglages d’avant l’option ou abîmés', () => {
    for (const demiTour of [undefined, 'oui', 1, null]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_BOMBE, { manches: 3, meche: 'courte', demiTour });

      assert.equal(lireReglages(stockage).demiTour, false, String(demiTour));
      assert.equal(configurationRetenue(stockage, TROIS)?.demiTour, false, String(demiTour));
    }
  });

  describe('configuration d’une nouvelle partie', () => {
    it('relance avec les familles par défaut de l’appareil neuf après une première partie', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, { prenoms: TROIS, manches: 3 });

      assert.equal(
        configurationRetenue(stockage, TROIS)?.familles?.includes('jeux-de-lettres'),
        false,
      );
    });

    it('reprend les manches retenues, les familles cochées et les joueurs présents', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, {
        prenoms: ['Zoé', 'Yann', 'Xavier'],
        manches: 10,
        meche: 'courte',
      });
      enregistrerFamillesCochees(stockage, ['souvenirs']);

      assert.deepEqual(configurationRetenue(stockage, TROIS), {
        prenoms: TROIS,
        manches: 10,
        meche: 'courte',
        derniereMancheExplosive: false,
        demiTour: false,
        familles: ['souvenirs'],
      });
    });

    it('reprend les familles par défaut sur un appareil qui ne gardait que « Pour les petits »', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire('la-bombe:familles-ecartees', [
        'a-la-maison',
        'nature-et-animaux',
        'a-table',
        'fetes-et-noel',
        'loisirs-et-culture',
        'voyages',
        'jeux-de-lettres',
      ]);

      assert.deepEqual(configurationRetenue(stockage, TROIS)?.familles, TOUTES);
    });

    it('part des réglages par défaut sur un appareil neuf', () => {
      assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), TROIS), {
        prenoms: TROIS,
        manches: 5,
        meche: 'normale',
        derniereMancheExplosive: false,
        demiTour: false,
        familles: TOUTES.filter((id) => id !== 'jeux-de-lettres'),
      });
    });

    it('reprend toutes les familles quand aucune n’est plus cochée', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerFamillesCochees(stockage, []);

      assert.deepEqual(configurationRetenue(stockage, TROIS)?.familles, TOUTES);
    });

    it('reprend « Thèmes de la famille » cochée tant qu’elle a des thèmes', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, ['Une manie de tonton Gérard']);
      enregistrerFamillesCochees(stockage, [ID_FAMILLE_THEMES, 'souvenirs']);

      assert.deepEqual(configurationRetenue(stockage, TROIS)?.familles, [
        ID_FAMILLE_THEMES,
        'souvenirs',
      ]);
    });

    it('reprend toutes les familles du jeu quand seule « Thèmes de la famille », vidée, était cochée', () => {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, ['Une manie de tonton Gérard']);
      enregistrerFamillesCochees(stockage, [ID_FAMILLE_THEMES]);
      stockage.ecrire(CLE_THEMES_FAMILLE_BOMBE, []);

      assert.deepEqual(configurationRetenue(stockage, TROIS)?.familles, TOUTES);
    });

    it('ne monte aucune partie quand les joueurs présents ne permettent pas le jeu', () => {
      const stockage = creerStockageEnMemoire();

      assert.equal(configurationRetenue(stockage, ['Alice', 'Bruno']), null);
      assert.equal(configurationRetenue(stockage, ['Alice', 'alice', 'Bruno']), null);
    });
  });
});
