import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee, mulberry32 } from './aides-test';
import {
  CHANCE_DE_DEMI_TOUR,
  DELAI_ENTRE_DEUX_TOUCHERS,
  estSens,
  joueurSuivant,
  joueurSuivantParmi,
  SENS_PAR_DEFAUT,
  sensApresPassage,
  toucherTropRapproche,
} from './passage';

describe('passage du téléphone', () => {
  it('passe au voisin, dans l’ordre de la tablée', () => {
    assert.equal(joueurSuivant(0, 4), 1);
    assert.equal(joueurSuivant(1, 4), 2);
    assert.equal(joueurSuivant(2, 4), 3);
  });

  it('revient au premier joueur après le dernier', () => {
    assert.equal(joueurSuivant(3, 4), 0);
    assert.equal(joueurSuivant(11, 12), 0);
  });

  it('fait le tour de la table en autant de passages qu’il y a de joueurs', () => {
    for (let nombre = 3; nombre <= 12; nombre++) {
      const vus: number[] = [];
      let joueur = 0;
      for (let passage = 0; passage < nombre; passage++) {
        vus.push(joueur);
        joueur = joueurSuivant(joueur, nombre);
      }
      assert.equal(joueur, 0);
      assert.equal(new Set(vus).size, nombre);
    }
  });
});

describe('sens du passage', () => {
  it('part dans le sens de la tablée', () => {
    assert.equal(SENS_PAR_DEFAUT, 'tablee');
    assert.equal(joueurSuivant(1, 4, 'tablee'), 2);
  });

  it('passe au voisin précédent dans le sens inverse', () => {
    assert.equal(joueurSuivant(3, 4, 'inverse'), 2);
    assert.equal(joueurSuivant(2, 4, 'inverse'), 1);
    assert.equal(joueurSuivant(1, 4, 'inverse'), 0);
  });

  it('revient au dernier joueur après le premier, dans le sens inverse', () => {
    assert.equal(joueurSuivant(0, 4, 'inverse'), 3);
    assert.equal(joueurSuivant(0, 12, 'inverse'), 11);
  });

  it('fait aussi le tour de la table à l’envers', () => {
    for (let nombre = 3; nombre <= 12; nombre++) {
      const vus = new Set<number>();
      let joueur = 0;
      for (let passage = 0; passage < nombre; passage++) {
        vus.add(joueur);
        joueur = joueurSuivant(joueur, nombre, 'inverse');
      }
      assert.equal(joueur, 0);
      assert.equal(vus.size, nombre);
    }
  });

  it('reconnaît les deux sens et rien d’autre', () => {
    assert.equal(estSens('tablee'), true);
    assert.equal(estSens('inverse'), true);
    for (const valeur of [undefined, null, '', 'avant', 1, -1, true]) {
      assert.equal(estSens(valeur), false, String(valeur));
    }
  });
});

describe('demi-tour', () => {
  const tirage = (valeur: number) => () => valeur;

  it('a une chance sur cinq de se produire', () => {
    assert.equal(CHANCE_DE_DEMI_TOUR, 1 / 5);
  });

  it('inverse le sens quand le tirage tombe sous le seuil', () => {
    for (const valeur of [0, 0.1, 0.199]) {
      assert.equal(sensApresPassage('tablee', true, tirage(valeur)), 'inverse', String(valeur));
      assert.equal(sensApresPassage('inverse', true, tirage(valeur)), 'tablee', String(valeur));
    }
  });

  it('garde le sens quand le tirage tombe au seuil ou au-dessus', () => {
    for (const valeur of [0.2, 0.5, 0.999]) {
      assert.equal(sensApresPassage('tablee', true, tirage(valeur)), 'tablee', String(valeur));
      assert.equal(sensApresPassage('inverse', true, tirage(valeur)), 'inverse', String(valeur));
    }
  });

  it('ne change jamais le sens sans l’option, et ne tire rien', () => {
    const jamais = () => {
      throw new Error('Aucun tirage sans l’option');
    };
    assert.equal(sensApresPassage('tablee', false, jamais), 'tablee');
    assert.equal(sensApresPassage('inverse', false, jamais), 'inverse');
  });

  it('se produit à peu près une fois sur cinq', () => {
    const alea = mulberry32(42);
    let demiTours = 0;
    for (let passage = 0; passage < 10_000; passage++) {
      if (sensApresPassage('tablee', true, alea) === 'inverse') {
        demiTours++;
      }
    }
    assert.ok(demiTours > 1_800 && demiTours < 2_200, String(demiTours));
  });
});

describe('anti double toucher', () => {
  const GESTE = 1_700_000_000_000;

  it('laisse une demi-seconde entre deux touchers', () => {
    assert.equal(DELAI_ENTRE_DEUX_TOUCHERS, 500);
  });

  it('ignore un toucher dans la demi-seconde qui suit le précédent', () => {
    for (const ecart of [0, 1, 120, 499]) {
      assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE + ecart)), true, String(ecart));
    }
  });

  it('accepte un toucher une demi-seconde plus tard, ou davantage', () => {
    for (const ecart of [500, 501, 2_000, 3_600_000]) {
      assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE + ecart)), false, String(ecart));
    }
  });

  it('ne bloque pas la partie si l’horloge de l’appareil a reculé', () => {
    assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE - 1)), false);
    assert.equal(toucherTropRapproche(GESTE, horlogeFigee(GESTE - 3_600_000)), false);
  });
});

describe('passage du téléphone entre les seuls joueurs en lice', () => {
  it('saute ceux qui ne sont pas en lice, dans l’ordre de la tablée', () => {
    assert.equal(joueurSuivantParmi(1, 6, 'tablee', [1, 3, 4]), 3);
    assert.equal(joueurSuivantParmi(3, 6, 'tablee', [1, 3, 4]), 4);
    assert.equal(joueurSuivantParmi(4, 6, 'tablee', [1, 3, 4]), 1);
  });

  it('saute ceux qui ne sont pas en lice, à rebours après un demi-tour', () => {
    assert.equal(joueurSuivantParmi(1, 6, 'inverse', [1, 3, 4]), 4);
    assert.equal(joueurSuivantParmi(4, 6, 'inverse', [1, 3, 4]), 3);
  });

  it('trouve le prochain en lice même depuis un joueur qui ne l’est pas', () => {
    assert.equal(joueurSuivantParmi(0, 6, 'tablee', [2, 5]), 2);
    assert.equal(joueurSuivantParmi(5, 6, 'tablee', [0, 2]), 0);
  });

  it('revient au même joueur quand il est seul en lice', () => {
    assert.equal(joueurSuivantParmi(2, 4, 'tablee', [2]), 2);
  });
});
