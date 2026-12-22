import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ecranAllumePour } from './ecran-allume';

describe('faut-il garder l’écran allumé pour cette adresse ?', () => {
  it('oui sur l’écran de partie de chaque jeu', () => {
    assert.equal(ecranAllumePour('/intrus/partie'), true);
    assert.equal(ecranAllumePour('/la-bombe/partie'), true);
  });

  it('oui pour un jeu à venir, sans rien avoir à déclarer', () => {
    assert.equal(ecranAllumePour('/les-complices/partie'), true);
    assert.equal(ecranAllumePour('/un-jeu-a-venir/partie'), true);
  });

  it('oui pour un écran rangé sous la partie d’un jeu', () => {
    assert.equal(ecranAllumePour('/la-bombe/partie/manche'), true);
  });

  it('non à l’accueil, chez les joueurs et sur le podium', () => {
    assert.equal(ecranAllumePour('/'), false);
    assert.equal(ecranAllumePour(''), false);
    assert.equal(ecranAllumePour('/joueurs'), false);
    assert.equal(ecranAllumePour('/podium'), false);
  });

  it('non sur la configuration d’un jeu ni sur ses autres écrans', () => {
    assert.equal(ecranAllumePour('/intrus'), false);
    assert.equal(ecranAllumePour('/la-bombe'), false);
    assert.equal(ecranAllumePour('/intrus/mots-de-la-famille'), false);
  });

  it('non quand « partie » n’est pas l’écran d’un jeu', () => {
    assert.equal(ecranAllumePour('/partie'), false);
    assert.equal(ecranAllumePour('/intrus/partie-rapide'), false);
    assert.equal(ecranAllumePour('/intrus/reglages/partie'), false);
  });

  it('ne tient pas compte des paramètres, du fragment ni des barres en trop', () => {
    assert.equal(ecranAllumePour('/intrus/partie?manche=2'), true);
    assert.equal(ecranAllumePour('/intrus/partie#haut'), true);
    assert.equal(ecranAllumePour('/intrus/partie/'), true);
    assert.equal(ecranAllumePour('intrus/partie'), true);
    assert.equal(ecranAllumePour('/intrus?retour=/intrus/partie'), false);
    assert.equal(ecranAllumePour('/joueurs#/intrus/partie'), false);
  });
});
