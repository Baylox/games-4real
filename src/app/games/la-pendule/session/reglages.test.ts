import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { CLE_REGLAGES_PENDULE } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

const quelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

describe('réglages de La pendule d’échecs retenus sur l’appareil', () => {
  it('propose 5 minutes chacun et aucun ajout sur un appareil neuf, sans joueurs retenus', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), {
      prenoms: [],
      minutes: [5, 5],
      ajout: 0,
      armageddon: false,
    });
  });

  it('retient les deux joueurs, leurs couleurs, leurs temps et l’ajout de la partie lancée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 2 });

    assert.deepEqual(lireReglages(stockage), {
      prenoms: ['Léa', 'Bruno'],
      minutes: [15, 5],
      ajout: 2,
      armageddon: false,
    });
    assert.deepEqual(stockage.lire<unknown>(CLE_REGLAGES_PENDULE, null, quelconque), {
      prenoms: ['Léa', 'Bruno'],
      minutes: [15, 5],
      ajout: 2,
      armageddon: false,
    });
  });

  it('retient l’option « Armageddon » de la partie lancée', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, {
      prenoms: ['Léa', 'Bruno'],
      minutes: [5, 3],
      ajout: 0,
      armageddon: true,
    });

    assert.equal(lireReglages(stockage).armageddon, true);
    assert.equal(configurationRetenue(stockage, ['Léa', 'Bruno'])?.armageddon, true);
    assert.equal(configurationRetenue(stockage, ['Maman', 'Tom'])?.armageddon, true);
  });

  it('remplace chaque valeur illisible par sa valeur par défaut', () => {
    for (const valeur of [
      null,
      'Léa',
      [5],
      { prenoms: ['Léa'], minutes: [4, 5], ajout: 3 },
      { prenoms: 'Léa', minutes: '5', ajout: '2' },
      { prenoms: ['Léa', 42], minutes: [5, 5, 5] },
      { prenoms: ['Léa'], minutes: [5, 5], ajout: 0, armageddon: 'oui' },
    ]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_REGLAGES_PENDULE, valeur);

      assert.deepEqual(
        lireReglages(stockage),
        { prenoms: [], minutes: [5, 5], ajout: 0, armageddon: false },
        JSON.stringify(valeur),
      );
    }
  });

  describe('configuration d’une nouvelle partie', () => {
    it('reprend les deux joueurs retenus, leurs couleurs et leurs temps, quand ils sont présents', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 2 });

      assert.deepEqual(configurationRetenue(stockage, ['Maman', 'bruno', 'Tom', 'Léa']), {
        prenoms: ['Léa', 'bruno'],
        minutes: [15, 5],
        ajout: 2,
        armageddon: false,
      });
    });

    it('prend les deux premiers présents, à 5 minutes chacun, si l’un des joueurs retenus manque', () => {
      const stockage = creerStockageEnMemoire();
      enregistrerReglages(stockage, { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 2 });

      assert.deepEqual(configurationRetenue(stockage, ['Maman', 'Tom', 'Léa']), {
        prenoms: ['Maman', 'Tom'],
        minutes: [5, 5],
        ajout: 2,
        armageddon: false,
      });
    });

    it('part des réglages par défaut sur un appareil neuf', () => {
      assert.deepEqual(configurationRetenue(creerStockageEnMemoire(), ['Léa', 'Bruno', 'Tom']), {
        prenoms: ['Léa', 'Bruno'],
        minutes: [5, 5],
        ajout: 0,
        armageddon: false,
      });
    });

    it('ne monte aucune partie avec moins de deux joueurs présents', () => {
      const stockage = creerStockageEnMemoire();

      assert.equal(configurationRetenue(stockage, ['Léa']), null);
      assert.equal(configurationRetenue(stockage, ['Léa', 'léa']), null);
    });
  });
});
