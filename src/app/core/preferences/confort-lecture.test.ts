import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerStockageEnMemoire } from '../stockage/stockage';
import {
  attributsDeConfort,
  CLE_FORT_CONTRASTE,
  CLE_GRAND_TEXTE,
  enregistrerChoixFortContraste,
  enregistrerGrandTexte,
  fortContrasteEffectif,
  lireChoixFortContraste,
  lireGrandTexte,
  resumeDuConfort,
} from './confort-lecture';

const VALEURS_ABIMEES = ['oui', 1, 0, null, { actif: true }, []];

describe('grand texte', () => {
  it('est éteint tant que rien n’est enregistré', () => {
    assert.equal(lireGrandTexte(creerStockageEnMemoire()), false);
  });

  it('relit le réglage enregistré', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerGrandTexte(stockage, true);
    assert.equal(lireGrandTexte(stockage), true);
    enregistrerGrandTexte(stockage, false);
    assert.equal(lireGrandTexte(stockage), false);
  });

  it('ignore une valeur inconnue ou abîmée dans le stockage', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of VALEURS_ABIMEES) {
      stockage.ecrire(CLE_GRAND_TEXTE, valeur);
      assert.equal(lireGrandTexte(stockage), false, JSON.stringify(valeur));
    }
  });
});

describe('choix du fort contraste', () => {
  it('est absent tant que le joueur n’a rien choisi', () => {
    assert.equal(lireChoixFortContraste(creerStockageEnMemoire()), null);
  });

  it('relit le choix enregistré, dans les deux sens', () => {
    const stockage = creerStockageEnMemoire();
    enregistrerChoixFortContraste(stockage, true);
    assert.equal(lireChoixFortContraste(stockage), true);
    enregistrerChoixFortContraste(stockage, false);
    assert.equal(lireChoixFortContraste(stockage), false);
  });

  it('prend une valeur inconnue ou abîmée pour une absence de choix', () => {
    const stockage = creerStockageEnMemoire();
    for (const valeur of VALEURS_ABIMEES) {
      stockage.ecrire(CLE_FORT_CONTRASTE, valeur);
      assert.equal(lireChoixFortContraste(stockage), null, JSON.stringify(valeur));
    }
  });
});

describe('fortContrasteEffectif', () => {
  it('suit la préférence du système tant que le joueur n’a rien choisi', () => {
    assert.equal(fortContrasteEffectif(null, true), true);
    assert.equal(fortContrasteEffectif(null, false), false);
  });

  it('laisse le choix du joueur l’emporter dans les deux sens', () => {
    assert.equal(fortContrasteEffectif(true, false), true);
    assert.equal(fortContrasteEffectif(false, true), false);
    assert.equal(fortContrasteEffectif(true, true), true);
    assert.equal(fortContrasteEffectif(false, false), false);
  });
});

describe('attributsDeConfort', () => {
  it('ne pose aucun attribut sur la page avec les réglages habituels', () => {
    assert.deepEqual(attributsDeConfort({ grandTexte: false, fortContraste: false }), {
      'data-grand-texte': null,
      'data-contraste': null,
    });
  });

  it('pose un attribut par réglage actif', () => {
    assert.deepEqual(attributsDeConfort({ grandTexte: true, fortContraste: false }), {
      'data-grand-texte': 'oui',
      'data-contraste': null,
    });
    assert.deepEqual(attributsDeConfort({ grandTexte: false, fortContraste: true }), {
      'data-grand-texte': null,
      'data-contraste': 'fort',
    });
  });
});

describe('resumeDuConfort', () => {
  it('résume les réglages actifs en quelques mots', () => {
    assert.equal(
      resumeDuConfort({ grandTexte: false, fortContraste: false }),
      'Affichage habituel',
    );
    assert.equal(resumeDuConfort({ grandTexte: true, fortContraste: false }), 'Grand texte');
    assert.equal(resumeDuConfort({ grandTexte: false, fortContraste: true }), 'Fort contraste');
    assert.equal(
      resumeDuConfort({ grandTexte: true, fortContraste: true }),
      'Grand texte et fort contraste',
    );
  });
});
