import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CHEMIN = fileURLToPath(new URL('./paires.json', import.meta.url));

interface CategorieBrute {
  id: unknown;
  nom: unknown;
  paires: unknown;
}

function charger(): { categories: CategorieBrute[] } {
  return JSON.parse(readFileSync(CHEMIN, 'utf8'));
}

function categories(): Array<{ id: string; nom: string; paires: string[][] }> {
  return charger().categories as Array<{ id: string; nom: string; paires: string[][] }>;
}

const normaliser = (mot: string): string => mot.trim().toLocaleLowerCase('fr');

describe('données paires.json', () => {
  it('est un JSON valide de la forme { categories: [...] }', () => {
    const donnees = charger();
    assert.equal(typeof donnees, 'object');
    assert.ok(donnees !== null && !Array.isArray(donnees));
    assert.ok(Array.isArray(donnees.categories));
  });

  it('décrit chaque catégorie par un id, un nom et une liste de paires', () => {
    for (const categorie of charger().categories) {
      assert.equal(typeof categorie.id, 'string');
      assert.ok((categorie.id as string).trim().length > 0, 'id vide');
      assert.equal(typeof categorie.nom, 'string');
      assert.ok((categorie.nom as string).trim().length > 0, `nom vide pour ${String(categorie.id)}`);
      assert.ok(Array.isArray(categorie.paires), `paires absentes pour ${String(categorie.id)}`);
    }
  });

  it('contient au moins 6 catégories', () => {
    assert.ok(categories().length >= 6, `${categories().length} catégories`);
  });

  it('a des ids de catégorie uniques', () => {
    const ids = categories().map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it('contient au moins 15 paires par catégorie', () => {
    for (const categorie of categories()) {
      assert.ok(categorie.paires.length >= 15, `${categorie.id} : ${categorie.paires.length} paires`);
    }
  });

  it('compte au moins 25 paires dans la catégorie Star Wars', () => {
    const starWars = categories().find((c) => c.id === 'star-wars');
    assert.ok(starWars, 'catégorie star-wars absente');
    assert.ok(starWars.paires.length >= 25, `star-wars : ${starWars.paires.length} paires`);
  });

  it('compte de 25 à 30 paires dans la catégorie « Pour les petits »', () => {
    const pourLesPetits = categories().find((c) => c.id === 'pour-les-petits');
    assert.ok(pourLesPetits, 'catégorie pour-les-petits absente');
    assert.equal(pourLesPetits.nom, 'Pour les petits');
    const nombre = pourLesPetits.paires.length;
    assert.ok(nombre >= 25 && nombre <= 30, `pour-les-petits : ${nombre} paires`);
  });

  it('n’a que des mots courts, de trois mots au plus, dans la catégorie « Pour les petits »', () => {
    const pourLesPetits = categories().find((c) => c.id === 'pour-les-petits');
    for (const mot of pourLesPetits?.paires.flat() ?? []) {
      assert.ok(mot.split(/\s+/).length <= 3, `pour-les-petits : ${mot}`);
    }
  });

  it('a des paires d’exactement 2 chaînes non vides, sans espaces superflus', () => {
    for (const categorie of categories()) {
      for (const paire of categorie.paires) {
        const contexte = `${categorie.id} : ${JSON.stringify(paire)}`;
        assert.ok(Array.isArray(paire), contexte);
        assert.equal(paire.length, 2, contexte);
        for (const mot of paire) {
          assert.equal(typeof mot, 'string', contexte);
          assert.ok(mot.length > 0, contexte);
          assert.equal(mot, mot.trim(), contexte);
          assert.doesNotMatch(mot, /\s{2,}/, contexte);
        }
      }
    }
  });

  it('a deux mots différents dans chaque paire, sans tenir compte de la casse', () => {
    for (const categorie of categories()) {
      for (const [a, b] of categorie.paires) {
        assert.notEqual(normaliser(a), normaliser(b), `${categorie.id} : ${a} / ${b}`);
      }
    }
  });

  it('respecte la typographie française : apostrophe courbe, guillemets français', () => {
    for (const categorie of categories()) {
      assert.doesNotMatch(categorie.nom, /['"]/, categorie.nom);
      for (const mot of categorie.paires.flat()) {
        assert.doesNotMatch(mot, /['"]/, `${categorie.id} : ${mot}`);
      }
    }
  });

  it('ne contient aucune paire en double dans tout le fichier, même inversée ou avec une casse différente', () => {
    const vues = new Map<string, string>();
    for (const categorie of categories()) {
      for (const [a, b] of categorie.paires) {
        const cle = [normaliser(a), normaliser(b)].sort().join('|');
        assert.ok(!vues.has(cle), `${categorie.id} : ${a} / ${b} déjà présente dans ${vues.get(cle)}`);
        vues.set(cle, categorie.id);
      }
    }
  });
});
