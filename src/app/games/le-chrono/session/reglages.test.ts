import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_CHRONO } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

const JOUEURS = ['Alice', 'Bruno'];
const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('réglages du Chrono à l’aveugle retenus sur l’appareil', () => {
  it('propose 3 manches et les cibles habituelles sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), {
      manches: 3,
      cibles: 'habituelles',
      sansDepasser: false,
      sansRepere: false,
    });
  });

  it('retient le nombre de manches de la partie lancée, sans les joueurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 5 });

    assert.deepEqual(lireReglages(stockage), {
      manches: 5,
      cibles: 'habituelles',
      sansDepasser: false,
      sansRepere: false,
    });
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_CHRONO, null, quelconque), {
      manches: 5,
      cibles: 'habituelles',
      sansDepasser: false,
      sansRepere: false,
    });
  });

  it('retient les cibles pour les petits', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 3, cibles: 'petits' });

    assert.deepEqual(lireReglages(stockage), {
      manches: 3,
      cibles: 'petits',
      sansDepasser: false,
      sansRepere: false,
    });
  });

  it('retombe sur 3 manches et les cibles habituelles devant une valeur abîmée', () => {
    for (const valeur of [
      null,
      'cinq',
      [5],
      { manches: 10 },
      { manches: '5' },
      { manches: 3, cibles: 'grands' },
      { manches: 3, cibles: 6 },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_CHRONO, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 3, cibles: 'habituelles', sansDepasser: false, sansRepere: false },
        JSON.stringify(valeur),
      );
    }
  });

  it('garde les manches retenues quand seules les cibles sont illisibles', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_CHRONO, { manches: 5, cibles: 'grands' });

    assert.deepEqual(lireReglages(stockage), {
      manches: 5,
      cibles: 'habituelles',
      sansDepasser: false,
      sansRepere: false,
    });
  });

  it('retient l’option « Sans dépasser », décochée par défaut', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 3, sansDepasser: true });

    assert.deepEqual(lireReglages(stockage), {
      manches: 3,
      cibles: 'habituelles',
      sansDepasser: true,
      sansRepere: false,
    });
  });

  it('retombe sur l’option décochée quand elle est illisible, sans perdre le reste', () => {
    for (const sansDepasser of ['oui', 1, null]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_CHRONO, { manches: 5, cibles: 'petits', sansDepasser });

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 5, cibles: 'petits', sansDepasser: false, sansRepere: false },
        String(sansDepasser),
      );
    }
  });

  it('retient l’option « Sans repère », décochée par défaut', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 3, sansRepere: true });

    assert.deepEqual(lireReglages(stockage), {
      manches: 3,
      cibles: 'habituelles',
      sansDepasser: false,
      sansRepere: true,
    });
  });

  it('retombe sur l’option « Sans repère » décochée quand elle est illisible', () => {
    for (const sansRepere of ['oui', 1, null]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_CHRONO, { manches: 5, sansDepasser: true, sansRepere });

      assert.deepEqual(
        lireReglages(stockage),
        { manches: 5, cibles: 'habituelles', sansDepasser: true, sansRepere: false },
        String(sansRepere),
      );
    }
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend l’option « Sans repère » retenue, pour « Rejouer »', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 3, sansRepere: true });

      assert.equal(configurationRetenue(stockage, JOUEURS)?.sansRepere, true);
    });

    it('reprend les manches et les cibles retenues avec les joueurs présents', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, {
        prenoms: ['Zoé', 'Yann', 'Xavier'],
        manches: 5,
        cibles: 'petits',
      });

      assert.deepEqual(configurationRetenue(stockage, JOUEURS), {
        prenoms: JOUEURS,
        manches: 5,
        cibles: 'petits',
        sansDepasser: false,
        sansRepere: false,
      });
    });

    it('reprend l’option « Sans dépasser » retenue, pour « Rejouer »', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, { prenoms: JOUEURS, manches: 3, sansDepasser: true });

      assert.deepEqual(configurationRetenue(stockage, JOUEURS), {
        prenoms: JOUEURS,
        manches: 3,
        cibles: 'habituelles',
        sansDepasser: true,
        sansRepere: false,
      });
    });

    it('part des réglages par défaut sur un appareil neuf', () => {
      assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), JOUEURS), {
        prenoms: JOUEURS,
        manches: 3,
        cibles: 'habituelles',
        sansDepasser: false,
        sansRepere: false,
      });
    });

    it('ne monte aucune partie quand les joueurs présents ne permettent pas le jeu', () => {
      const stockage = creerStockageEnMemoire();

      assert.equal(configurationRetenue(stockage, ['Alice']), null);
      assert.equal(configurationRetenue(stockage, ['Alice', 'alice']), null);
    });
  });
});
