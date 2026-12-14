import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { tirerPaire } from './tirage';
import { copieProfonde, DONNEES, figer, mulberry32, pourChaqueGraine } from './aides-test';
import type { IdentifiantPaire } from './types';

const IDS_NOEL: readonly IdentifiantPaire[] = [
  'noel:Sapin/Guirlande',
  'noel:Bûche/Gâteau',
  'noel:Renne/Traîneau',
];
const IDS_CUISINE: readonly IdentifiantPaire[] = [
  'cuisine:Fourchette/Cuillère',
  'cuisine:Poêle/Casserole',
];

function motsDe(identifiant: IdentifiantPaire): [string, string] {
  const [, mots] = identifiant.split(':');
  const [a, b] = mots.split('/');
  return [a, b];
}

describe('tirerPaire', () => {
  it('renvoie un identifiant au format "idCategorie:premierMot/secondMot" et les deux mots de la paire', () => {
    pourChaqueGraine((alea) => {
      const paire = tirerPaire(DONNEES, ['noel'], [], alea);
      assert.ok(IDS_NOEL.includes(paire.identifiant), paire.identifiant);
      assert.equal(paire.idCategorie, 'noel');
      const mots = motsDe(paire.identifiant);
      assert.deepEqual([paire.motCivil, paire.motIntrus].sort(), [...mots].sort());
      assert.notEqual(paire.motCivil, paire.motIntrus);
    });
  });

  it('ne tire que dans les catégories choisies', () => {
    pourChaqueGraine((alea) => {
      const paire = tirerPaire(DONNEES, ['cuisine'], [], alea);
      assert.ok(IDS_CUISINE.includes(paire.identifiant), paire.identifiant);
      assert.equal(paire.idCategorie, 'cuisine');
    });
  });

  it('peut tirer chaque paire des catégories choisies', () => {
    const vus = new Set<string>();
    pourChaqueGraine((alea) => {
      vus.add(tirerPaire(DONNEES, ['noel', 'cuisine'], [], alea).identifiant);
    });
    assert.deepEqual([...vus].sort(), [...IDS_NOEL, ...IDS_CUISINE].sort());
  });

  it('attribue au hasard le mot des civils : les deux mots de la paire sortent selon les graines', () => {
    const motsCivils = new Set<string>();
    pourChaqueGraine((alea) => {
      const paire = tirerPaire(DONNEES, ['noel'], ['noel:Bûche/Gâteau', 'noel:Renne/Traîneau'], alea);
      assert.equal(paire.identifiant, 'noel:Sapin/Guirlande');
      motsCivils.add(paire.motCivil);
    });
    assert.deepEqual([...motsCivils].sort(), ['Guirlande', 'Sapin']);
  });

  it('évite les paires déjà jouées', () => {
    const dejaJouees = ['noel:Sapin/Guirlande', 'noel:Renne/Traîneau'];
    pourChaqueGraine((alea) => {
      assert.equal(tirerPaire(DONNEES, ['noel'], dejaJouees, alea).identifiant, 'noel:Bûche/Gâteau');
    });
  });

  it('peut tirer chacune des paires restantes', () => {
    const vus = new Set<string>();
    pourChaqueGraine((alea) => {
      const paire = tirerPaire(DONNEES, ['noel', 'cuisine'], ['noel:Sapin/Guirlande'], alea);
      assert.notEqual(paire.identifiant, 'noel:Sapin/Guirlande');
      vus.add(paire.identifiant);
    });
    assert.equal(vus.size, 4);
  });

  it('ignore les identifiants déjà joués qui n’appartiennent pas aux catégories choisies', () => {
    const vus = new Set<string>();
    pourChaqueGraine((alea) => {
      vus.add(tirerPaire(DONNEES, ['cuisine'], [...IDS_NOEL, 'inconnu:A/B'], alea).identifiant);
    });
    assert.deepEqual([...vus].sort(), [...IDS_CUISINE].sort());
  });

  it('repart de l’ensemble complet quand toutes les paires des catégories choisies ont été jouées', () => {
    const vus = new Set<string>();
    pourChaqueGraine((alea) => {
      vus.add(tirerPaire(DONNEES, ['noel'], [...IDS_NOEL, IDS_CUISINE[0]], alea).identifiant);
    });
    assert.deepEqual([...vus].sort(), [...IDS_NOEL].sort());
  });

  it('ne modifie ni les données ni la liste des paires déjà jouées', () => {
    const dejaJouees = figer(['noel:Sapin/Guirlande']);
    const categories = figer(['noel', 'cuisine']);
    const avant = copieProfonde(DONNEES);
    pourChaqueGraine((alea) => {
      tirerPaire(DONNEES, categories, dejaJouees, alea);
    });
    assert.deepEqual(DONNEES, avant);
    assert.deepEqual(dejaJouees, ['noel:Sapin/Guirlande']);
    assert.deepEqual(categories, ['noel', 'cuisine']);
  });

  it('est déterministe pour une même suite aléatoire', () => {
    pourChaqueGraine((_, graine) => {
      assert.deepEqual(
        tirerPaire(DONNEES, ['noel', 'cuisine'], [], mulberry32(graine)),
        tirerPaire(DONNEES, ['noel', 'cuisine'], [], mulberry32(graine)),
      );
    });
  });
});
