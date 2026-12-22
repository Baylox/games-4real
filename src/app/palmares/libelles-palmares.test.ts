import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { dateEnToutesLettres, libelleDesParties, libelleDesVictoires } from './libelles-palmares';

const TITRES = new Map([
  ['intrus', 'L’intrus'],
  ['la-bombe', 'La bombe'],
  ['le-complice', 'Le complice'],
  ['le-chrono', 'Le chrono à l’aveugle'],
]);

describe('dateEnToutesLettres', () => {
  it('écrit le jour de la semaine, le jour, le mois et l’année', () => {
    assert.equal(
      dateEnToutesLettres(new Date(2026, 11, 24, 23, 30).getTime()),
      'jeudi 24 décembre 2026',
    );
    assert.equal(
      dateEnToutesLettres(new Date(2027, 1, 14, 20, 0).getTime()),
      'dimanche 14 février 2027',
    );
  });

  it('écrit « 1er » le premier du mois', () => {
    assert.equal(
      dateEnToutesLettres(new Date(2027, 0, 1, 0, 45).getTime()),
      'vendredi 1er janvier 2027',
    );
  });
});

describe('libelleDesParties', () => {
  it('nomme le seul jeu joué, au singulier comme au pluriel', () => {
    assert.equal(libelleDesParties([{ jeu: 'intrus', nombre: 1 }], TITRES), '1 partie à L’intrus');
    assert.equal(
      libelleDesParties([{ jeu: 'la-bombe', nombre: 4 }], TITRES),
      '4 parties à La bombe',
    );
  });

  it('donne le total puis le détail de chaque jeu', () => {
    assert.equal(
      libelleDesParties(
        [
          { jeu: 'intrus', nombre: 3 },
          { jeu: 'la-bombe', nombre: 2 },
        ],
        TITRES,
      ),
      '5 parties : 3 à L’intrus et 2 à La bombe',
    );
  });

  it('contracte « à le » en « au » devant un titre en « Le »', () => {
    assert.equal(
      libelleDesParties([{ jeu: 'le-complice', nombre: 2 }], TITRES),
      '2 parties au Complice',
    );
    assert.equal(
      libelleDesParties(
        [
          { jeu: 'intrus', nombre: 3 },
          { jeu: 'le-complice', nombre: 2 },
        ],
        TITRES,
      ),
      '5 parties : 3 à L’intrus et 2 au Complice',
    );
    assert.equal(
      libelleDesParties(
        [
          { jeu: 'le-chrono', nombre: 5 },
          { jeu: 'la-bombe', nombre: 1 },
        ],
        TITRES,
      ),
      '6 parties : 5 au Chrono à l’aveugle et 1 à La bombe',
    );
  });

  it('compte les parties d’un jeu au titre inconnu sans le nommer', () => {
    assert.equal(
      libelleDesParties(
        [
          { jeu: 'de-1-a-10', nombre: 2 },
          { jeu: 'intrus', nombre: 1 },
        ],
        TITRES,
      ),
      '3 parties : 2 à un ancien jeu et 1 à L’intrus',
    );
    assert.equal(
      libelleDesParties([{ jeu: 'de-1-a-10', nombre: 1 }], TITRES),
      '1 partie à un ancien jeu',
    );
  });

  it('ne dit rien quand aucune partie n’a été notée', () => {
    assert.equal(libelleDesParties([], TITRES), '');
  });
});

describe('libelleDesVictoires', () => {
  it('accorde « soirée gagnée » au nombre', () => {
    assert.equal(libelleDesVictoires(1), '1 soirée gagnée');
    assert.equal(libelleDesVictoires(3), '3 soirées gagnées');
  });
});
