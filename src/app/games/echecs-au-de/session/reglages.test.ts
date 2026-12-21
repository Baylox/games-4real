import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_ECHECS_AU_DE } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

describe('les réglages retenus d’Échecs au dé', () => {
  it('ne retiennent personne sur un appareil neuf, ni d’après des réglages illisibles', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), { prenoms: [] });
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, { prenoms: ['Léa'] });
    assert.deepEqual(lireReglages(stockage), { prenoms: [] });
  });

  it('retiennent les deux joueurs de la dernière partie, à leurs couleurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: ['Bruno', 'Léa'] });

    assert.deepEqual(lireReglages(stockage), { prenoms: ['Bruno', 'Léa'] });
    assert.deepEqual(configurationRetenue(stockage, ['Tom', 'léa', 'Bruno']), {
      prenoms: ['Bruno', 'léa'],
    });
  });

  it('prennent les deux premiers présents si un joueur retenu n’est pas là', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: ['Bruno', 'Léa'] });

    assert.deepEqual(configurationRetenue(stockage, ['Tom', 'Bruno', 'Zoé']), {
      prenoms: ['Tom', 'Bruno'],
    });
  });

  it('rendent `null` avec moins de deux joueurs présents', () => {
    assert.equal(configurationRetenue(creerStockageEnMemoire(), ['Tom']), null);
  });
});
