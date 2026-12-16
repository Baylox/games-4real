import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { enregistrerDernierJeu } from '../core/dernier-jeu/dernier-jeu';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import { jeuARejouer, type JeuRelancable } from './rejouer';

/** Un jeu qui se joue à trois au moins, et qui note les joueurs qu'on lui présente. */
function jeuDeTest(id: string): JeuRelancable & { readonly presentes: string[][] } {
  const presentes: string[][] = [];
  return {
    id,
    presentes,
    configurationRetenue: (_stockage: Stockage, prenoms: readonly string[]) => {
      presentes.push([...prenoms]);
      return prenoms.length >= 3 ? { prenoms } : null;
    },
  };
}

const TROIS = ['Alice', 'Bruno', 'Chloé'];

describe('jeu proposé à « Rejouer » depuis l’accueil', () => {
  it('n’en propose aucun sur un appareil neuf', () => {
    const jeux = [jeuDeTest('la-bombe')];

    assert.equal(jeuARejouer(jeux, creerStockageEnMemoire(), TROIS, false), null);
  });

  it('propose le dernier jeu lancé, avec les joueurs présents', () => {
    const stockage = creerStockageEnMemoire();
    const bombe = jeuDeTest('la-bombe');
    enregistrerDernierJeu(stockage, 'la-bombe');

    assert.equal(jeuARejouer([jeuDeTest('intrus'), bombe], stockage, TROIS, false), bombe);
    assert.deepEqual(bombe.presentes, [TROIS]);
  });

  it('s’efface quand une partie est en cours : « Reprendre » passe avant', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerDernierJeu(stockage, 'la-bombe');

    assert.equal(jeuARejouer([jeuDeTest('la-bombe')], stockage, TROIS, true), null);
  });

  it('s’efface quand les joueurs présents ne permettent pas ce jeu', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerDernierJeu(stockage, 'la-bombe');

    assert.equal(jeuARejouer([jeuDeTest('la-bombe')], stockage, ['Alice', 'Bruno'], false), null);
  });

  it('s’efface quand le dernier jeu lancé n’est plus proposé', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerDernierJeu(stockage, 'de-1-a-10');

    assert.equal(jeuARejouer([jeuDeTest('la-bombe')], stockage, TROIS, false), null);
  });
});
