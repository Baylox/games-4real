import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_ECHECS_AU_DE } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

/** Un appareil neuf : personne, sans limite de temps, les temps de La pendule d’échecs prêts. */
const PAR_DEFAUT = { prenoms: [], avecPendule: false, minutes: [5, 5], ajout: 0 };

describe('les réglages retenus d’Échecs au dé', () => {
  it('ne retiennent personne sur un appareil neuf, ni d’après des réglages illisibles : sans limite de temps', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), PAR_DEFAUT);
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, {
      prenoms: ['Léa'],
      avecPendule: 'oui',
      minutes: [4, 5],
      ajout: 3,
    });
    assert.deepEqual(lireReglages(stockage), PAR_DEFAUT);
  });

  it('reviennent aux temps par défaut si les temps enregistrés ne sont pas au nombre de deux', () => {
    for (const minutes of [[], [15], [15, 5, 3]]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, { prenoms: ['Bruno', 'Léa'], minutes });

      assert.deepEqual(lireReglages(stockage).minutes, [5, 5], JSON.stringify(minutes));
    }
  });

  it('relisent sans la pendule des réglages enregistrés avant l’option', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_ECHECS_AU_DE, { prenoms: ['Bruno', 'Léa'] });

    assert.deepEqual(lireReglages(stockage), { ...PAR_DEFAUT, prenoms: ['Bruno', 'Léa'] });
  });

  it('retiennent les deux joueurs de la dernière partie, à leurs couleurs', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: ['Bruno', 'Léa'] });

    assert.deepEqual(lireReglages(stockage), { ...PAR_DEFAUT, prenoms: ['Bruno', 'Léa'] });
    assert.deepEqual(configurationRetenue(stockage, ['Tom', 'léa', 'Bruno']), {
      ...PAR_DEFAUT,
      prenoms: ['Bruno', 'léa'],
    });
  });

  it('retiennent la pendule, le temps de chacun et l’ajout, pour la fois suivante', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, {
      prenoms: ['Bruno', 'Léa'],
      avecPendule: true,
      minutes: [15, 5],
      ajout: 2,
    });

    assert.deepEqual(configurationRetenue(stockage, ['Léa', 'Bruno']), {
      prenoms: ['Bruno', 'Léa'],
      avecPendule: true,
      minutes: [15, 5],
      ajout: 2,
    });
  });

  it('prennent les deux premiers présents si un joueur retenu n’est pas là, à 5 minutes chacun', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, {
      prenoms: ['Bruno', 'Léa'],
      avecPendule: true,
      minutes: [15, 5],
      ajout: 2,
    });

    assert.deepEqual(configurationRetenue(stockage, ['Tom', 'Bruno', 'Zoé']), {
      prenoms: ['Tom', 'Bruno'],
      avecPendule: true,
      minutes: [5, 5],
      ajout: 2,
    });
  });

  it('rendent `null` avec moins de deux joueurs présents', () => {
    assert.equal(configurationRetenue(creerStockageEnMemoire(), ['Tom']), null);
  });
});
