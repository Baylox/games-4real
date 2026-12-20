import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { enregistrerDernierJeu } from '../core/dernier-jeu/dernier-jeu';
import { creerStockageEnMemoire, type Stockage } from '../core/stockage/stockage';
import {
  dernierJeuARejouer,
  jeuARejouer,
  type ConfigurationRetenue,
  type JeuRelancable,
} from './rejouer';

/** Un jeu qui se joue à trois au moins, et qui note les joueurs qu'on lui présente. */
function jeuDeTest(id: string): JeuRelancable & {
  readonly presentes: string[][];
  readonly configurationRetenue: ConfigurationRetenue;
  chargements: number;
} {
  const presentes: string[][] = [];
  const configurationRetenue = (_stockage: Stockage, prenoms: readonly string[]) => {
    presentes.push([...prenoms]);
    return prenoms.length >= 3 ? { prenoms } : null;
  };
  const jeu = {
    id,
    presentes,
    configurationRetenue,
    chargements: 0,
    chargerConfigurationRetenue: () => {
      jeu.chargements += 1;
      return Promise.resolve(configurationRetenue);
    },
  };
  return jeu;
}

const TROIS = ['Alice', 'Bruno', 'Chloé'];

describe('jeu candidat à « Rejouer » depuis l’accueil', () => {
  it('n’en propose aucun sur un appareil neuf', () => {
    const jeux = [jeuDeTest('la-bombe')];

    assert.equal(dernierJeuARejouer(jeux, creerStockageEnMemoire(), false), null);
  });

  it('retient le dernier jeu lancé, sans charger ses réglages', () => {
    const stockage = creerStockageEnMemoire();
    const intrus = jeuDeTest('intrus');
    const bombe = jeuDeTest('la-bombe');
    enregistrerDernierJeu(stockage, 'la-bombe');

    assert.equal(dernierJeuARejouer([intrus, bombe], stockage, false), bombe);
    assert.equal(intrus.chargements + bombe.chargements, 0);
  });

  it('s’efface quand une partie est en cours : « Reprendre » passe avant', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerDernierJeu(stockage, 'la-bombe');

    assert.equal(dernierJeuARejouer([jeuDeTest('la-bombe')], stockage, true), null);
  });

  it('s’efface quand le dernier jeu lancé n’est plus proposé', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerDernierJeu(stockage, 'de-1-a-10');

    assert.equal(dernierJeuARejouer([jeuDeTest('la-bombe')], stockage, false), null);
  });
});

describe('jeu proposé à « Rejouer » depuis l’accueil', () => {
  it('propose le jeu candidat quand les joueurs présents le permettent', () => {
    const bombe = jeuDeTest('la-bombe');

    assert.equal(
      jeuARejouer(bombe, bombe.configurationRetenue, creerStockageEnMemoire(), TROIS),
      bombe,
    );
    assert.deepEqual(bombe.presentes, [TROIS]);
  });

  it('s’efface quand les joueurs présents ne permettent pas ce jeu', () => {
    const bombe = jeuDeTest('la-bombe');

    assert.equal(
      jeuARejouer(bombe, bombe.configurationRetenue, creerStockageEnMemoire(), ['Alice', 'Bruno']),
      null,
    );
  });

  it('attend que les réglages du jeu soient chargés', () => {
    assert.equal(jeuARejouer(jeuDeTest('la-bombe'), null, creerStockageEnMemoire(), TROIS), null);
  });

  it('ne propose rien sans jeu candidat', () => {
    const bombe = jeuDeTest('la-bombe');

    assert.equal(
      jeuARejouer(null, bombe.configurationRetenue, creerStockageEnMemoire(), TROIS),
      null,
    );
  });
});
