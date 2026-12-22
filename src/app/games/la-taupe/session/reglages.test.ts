import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../../../core/stockage/stockage';
import { AVEC_EMMA, configuration } from '../domaine/aides-test';
import { CLE_REGLAGES_TAUPE } from './cles';
import { configurationRetenue, enregistrerReglages, lireReglages } from './reglages';

describe('réglages retenus de La taupe', () => {
  it('part de 10 minutes par camp, sans places, sur un appareil neuf', () => {
    assert.deepEqual(lireReglages(creerStockageEnMemoire()), { places: [], minutes: 10 });
  });

  it('retient les quatre places et le temps, pas les jurés', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, configuration({ prenoms: AVEC_EMMA, minutes: 15 }));
    assert.deepEqual(lireReglages(stockage), {
      places: ['Léa', 'Bruno', 'Tom', 'Chloé'],
      minutes: 15,
    });
  });

  it('écarte des réglages illisibles, valeur par valeur', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire(CLE_REGLAGES_TAUPE, { places: ['Léa', 3], minutes: 7 });
    assert.deepEqual(lireReglages(stockage), { places: [], minutes: 10 });
  });

  it('remet les quatre joueurs à leur place, les autres présents en jurés', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, configuration({ minutes: 5 }));
    assert.deepEqual(configurationRetenue(stockage, ['Emma', 'Chloé', 'Tom', 'Bruno', 'Léa']), {
      prenoms: AVEC_EMMA,
      minutes: 5,
    });
  });

  it('assoit les quatre premiers présents s’il manque un des joueurs retenus', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerReglages(stockage, configuration({ minutes: 5 }));
    const presents = ['Emma', 'Tom', 'Bruno', 'Léa'];
    assert.deepEqual(configurationRetenue(stockage, presents), { prenoms: presents, minutes: 5 });
  });

  it('ne permet pas le jeu à trois ni à neuf', () => {
    const neuf = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    assert.equal(configurationRetenue(creerStockageEnMemoire(), neuf.slice(0, 3)), null);
    assert.equal(configurationRetenue(creerStockageEnMemoire(), neuf), null);
  });
});
