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

  it('contient au moins 20 paires par catégorie', () => {
    for (const categorie of categories()) {
      assert.ok(categorie.paires.length >= 20, `${categorie.id} : ${categorie.paires.length} paires`);
    }
  });

  it('propose les clichés français, les années 80 à 2000 et les situations de la vie', () => {
    const noms = new Map(categories().map((c) => [c.id, c.nom]));
    assert.equal(noms.get('la-france-et-ses-cliches'), 'La France et ses clichés');
    assert.equal(noms.get('annees-80-a-2000'), 'Années 80 à 2000');
    assert.equal(noms.get('situations-de-la-vie'), 'Situations de la vie');
  });

  it('compte au moins 34 paires dans les catégories générales les plus anciennes', () => {
    const generales = ['noel-et-fetes', 'a-table', 'vie-de-famille-et-maison', 'loisirs-et-jeux', 'cinema-tele-et-musique', 'animaux-et-nature', 'voyages-et-lieux', 'vie-quotidienne-et-objets', 'boulot-et-paperasse'];
    for (const id of generales) {
      const categorie = categories().find((c) => c.id === id);
      assert.ok(categorie, `catégorie ${id} absente`);
      assert.ok(categorie.paires.length >= 34, `${id} : ${categorie.paires.length} paires`);
    }
  });

  it('ne reprend aucun mot dans plus de deux paires', () => {
    const compte = new Map<string, number>();
    for (const mot of categories().flatMap((c) => c.paires.flat())) {
      compte.set(normaliser(mot), (compte.get(normaliser(mot)) ?? 0) + 1);
    }
    assert.deepEqual([...compte].filter(([, fois]) => fois > 2), []);
  });

  it('compte au moins 25 paires dans la catégorie Star Wars', () => {
    const starWars = categories().find((c) => c.id === 'star-wars');
    assert.ok(starWars, 'catégorie star-wars absente');
    assert.ok(starWars.paires.length >= 25, `star-wars : ${starWars.paires.length} paires`);
  });

  it('n’a plus de catégorie « Pour les petits » : on joue entre adultes', () => {
    for (const categorie of categories()) {
      assert.notEqual(categorie.id, 'pour-les-petits');
      assert.doesNotMatch(categorie.nom, /petits/i, categorie.nom);
    }
  });

  it('compte au moins 25 paires dans la catégorie « Boulot et paperasse »', () => {
    const boulot = categories().find((c) => c.id === 'boulot-et-paperasse');
    assert.ok(boulot, 'catégorie boulot-et-paperasse absente');
    assert.equal(boulot.nom, 'Boulot et paperasse');
    assert.ok(boulot.paires.length >= 25, `boulot-et-paperasse : ${boulot.paires.length} paires`);
  });

  it('ne garde aucun mot de la chambre d’enfant ou de la cour de récré', () => {
    const enfantins = ['tétine', 'doudou', 'couche', 'bavoir', 'cache-cache', 'chat perché', 'marelle', 'corde à sauter', 'pinocchio', 'peter pan', 'les minions', 'mickey', 'bugs bunny'];
    for (const categorie of categories()) {
      for (const mot of categorie.paires.flat()) {
        assert.ok(!enfantins.includes(normaliser(mot)), `${categorie.id} : ${mot}`);
      }
    }
  });

  it('ne garde aucun mot de conte, de livre d’images ou de coffre à jouets', () => {
    const enfantins = new Set(['lutin', 'nain de jardin', 'bonhomme de neige', 'igloo', 'traîneau', 'carrosse', 'vive le vent', 'petit papa noël', 'saint nicolas', 'père noël', 'sabot', 'mamie', 'tonton', 'nounou', 'argent de poche', 'lit superposé', 'berceau', 'luge', 'puzzle', 'lego', 'uno', 'mille bornes', 'jeu de l’oie', 'petits chevaux', 'cerf-volant', 'frisbee', 'mario', 'blanche-neige', 'cendrillon', 'le roi lion', 'tarzan', 'shrek', 'tintin', 'astérix', 'lucky luke', 'zorro', 'disneyland', 'zoo', 'crayon', 'moufles', 'licorne', 'pégase', 'fée', 'ogre', 'tapis volant', 'lion', 'tigre', 'renard', 'poule', 'canard', 'vache', 'cochon', 'âne', 'papillon', 'grenouille', 'souris', 'hamster', 'écureuil', 'hérisson', 'girafe', 'zèbre', 'dinosaure', 'kangourou', 'lapin', 'koala', 'panda', 'hibou', 'pingouin', 'arc-en-ciel']);
    for (const categorie of categories()) {
      for (const mot of categorie.paires.flat()) {
        assert.ok(!enfantins.has(normaliser(mot)), `${categorie.id} : ${mot}`);
      }
    }
  });

  it('a des mots de trois mots et 30 caractères au plus', () => {
    for (const categorie of categories()) {
      for (const mot of categorie.paires.flat()) {
        assert.ok(mot.split(/\s+/).length <= 3 && mot.length <= 30, `${categorie.id} : ${mot}`);
      }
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
