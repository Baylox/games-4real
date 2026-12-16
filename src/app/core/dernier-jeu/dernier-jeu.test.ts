import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../stockage/stockage';
import { CLE_DERNIER_JEU, enregistrerDernierJeu, lireDernierJeu } from './dernier-jeu';

describe('dernier jeu lancé sur l’appareil', () => {
  it('n’en connaît aucun sur un appareil neuf', () => {
    assert.equal(lireDernierJeu(creerStockageEnMemoire()), null);
  });

  it('retient le dernier jeu lancé, à la place du précédent', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerDernierJeu(stockage, 'intrus');
    enregistrerDernierJeu(stockage, 'la-bombe');

    assert.equal(lireDernierJeu(stockage), 'la-bombe');
  });

  it('ignore une valeur abîmée', () => {
    for (const valeur of [3, '', null, ['la-bombe'], { jeu: 'la-bombe' }]) {
      const stockage = creerStockageEnMemoire();
      stockage.ecrire(CLE_DERNIER_JEU, valeur);

      assert.equal(lireDernierJeu(stockage), null, JSON.stringify(valeur));
    }
  });
});
