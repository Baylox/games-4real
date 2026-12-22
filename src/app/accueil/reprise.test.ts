import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { enregistrerDernierJeu } from '../core/dernier-jeu/dernier-jeu';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { partieEnCours, type JeuReprenable } from './reprise';

/** Un jeu dont la session est « en cours » tant qu’elle n’est pas marquée terminée. */
function jeuDeTest(id: string): JeuReprenable {
  return {
    id,
    cleSession: `${id}:session`,
    partieAReprendre: (session) =>
      typeof session === 'object' && session !== null && !('terminee' in session),
  };
}

const intrus = jeuDeTest('intrus');
const complice = jeuDeTest('le-complice');
const bombe = jeuDeTest('la-bombe');
const JEUX = [intrus, bombe, complice];

function stockageAvecSessions(...ids: string[]): Stockage {
  const stockage = creerStockageEnMemoire();
  for (const id of ids) {
    stockage.ecrire(`${id}:session`, {});
  }
  return stockage;
}

describe('partie à reprendre depuis l’accueil', () => {
  it('n’en propose aucune sur un appareil neuf', () => {
    assert.equal(partieEnCours(JEUX, creerStockageEnMemoire()), undefined);
  });

  it('propose la seule partie en cours, quel que soit le dernier jeu lancé', () => {
    const stockage = stockageAvecSessions('le-complice');
    enregistrerDernierJeu(stockage, 'intrus');

    assert.equal(partieEnCours(JEUX, stockage), complice);
  });

  it('ignore une partie terminée', () => {
    const stockage = creerStockageEnMemoire();
    stockage.ecrire('le-complice:session', { terminee: true });
    enregistrerDernierJeu(stockage, 'le-complice');

    assert.equal(partieEnCours(JEUX, stockage), undefined);
  });

  it('préfère la partie du dernier jeu lancé quand plusieurs sont en cours', () => {
    const stockage = stockageAvecSessions('intrus', 'le-complice');
    enregistrerDernierJeu(stockage, 'le-complice');

    assert.equal(partieEnCours(JEUX, stockage), complice);
  });

  it('revient au premier jeu du registre quand le dernier jeu lancé n’a pas de partie en cours', () => {
    const stockage = stockageAvecSessions('le-complice', 'la-bombe');
    enregistrerDernierJeu(stockage, 'intrus');

    assert.equal(partieEnCours(JEUX, stockage), bombe);
  });

  it('revient au premier jeu du registre sans dernier jeu connu', () => {
    const stockage = stockageAvecSessions('le-complice', 'intrus');

    assert.equal(partieEnCours(JEUX, stockage), intrus);
  });

  it('revient au premier jeu du registre quand le dernier jeu lancé n’est plus proposé', () => {
    const stockage = stockageAvecSessions('le-complice', 'la-bombe');
    enregistrerDernierJeu(stockage, 'de-1-a-10');

    assert.equal(partieEnCours(JEUX, stockage), bombe);
  });
});
