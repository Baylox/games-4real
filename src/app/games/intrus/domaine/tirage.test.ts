import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { historiqueApresTirage, tirerPaire } from './tirage';
import { copieProfonde, DONNEES, figer, mulberry32, pourChaqueGraine } from './aides-test';
import type { DonneesPaires, IdentifiantPaire } from './types';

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

  it('une fois toutes les paires des catégories choisies jouées, écarte la dernière jouée', () => {
    const vus = new Set<string>();
    pourChaqueGraine((alea) => {
      vus.add(tirerPaire(DONNEES, ['noel'], [IDS_NOEL[1], IDS_NOEL[0], IDS_CUISINE[0], IDS_NOEL[2]], alea).identifiant);
    });
    assert.deepEqual([...vus].sort(), [IDS_NOEL[0], IDS_NOEL[1]].sort());
  });

  it('écarte la dernière paire jouée des catégories choisies, même suivie d’une paire hors catégories', () => {
    pourChaqueGraine((alea) => {
      const paire = tirerPaire(DONNEES, ['cuisine'], [IDS_CUISINE[1], IDS_CUISINE[0], IDS_NOEL[0]], alea);
      assert.equal(paire.identifiant, IDS_CUISINE[1]);
    });
  });

  it('redonne la seule paire possible quand il n’y en a qu’une', () => {
    const donnees: DonneesPaires = { categories: [{ id: 'seule', nom: 'Seule', paires: [['Thé', 'Café']] }] };
    pourChaqueGraine((alea) => {
      assert.equal(tirerPaire(donnees, ['seule'], ['seule:Thé/Café'], alea).identifiant, 'seule:Thé/Café');
    });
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

describe('historiqueApresTirage', () => {
  it('ajoute la paire tirée à la fin de l’historique tant qu’il reste des paires jamais jouées', () => {
    assert.deepEqual(historiqueApresTirage(DONNEES, ['noel'], [IDS_CUISINE[0], IDS_NOEL[0]], IDS_NOEL[1]), [
      IDS_CUISINE[0],
      IDS_NOEL[0],
      IDS_NOEL[1],
    ]);
  });

  it('remet à zéro l’historique des catégories choisies une fois leurs paires toutes jouées, en gardant les autres', () => {
    assert.deepEqual(
      historiqueApresTirage(DONNEES, ['noel'], [IDS_NOEL[0], IDS_CUISINE[0], IDS_NOEL[1], IDS_NOEL[2]], IDS_NOEL[0]),
      [IDS_CUISINE[0], IDS_NOEL[0]],
    );
  });

  it('garde les identifiants inconnus, venus de paires retirées ou modifiées', () => {
    assert.deepEqual(historiqueApresTirage(DONNEES, ['cuisine'], ['inconnu:A/B', ...IDS_CUISINE], IDS_CUISINE[0]), [
      'inconnu:A/B',
      IDS_CUISINE[0],
    ]);
  });

  it('ne modifie pas l’historique reçu', () => {
    const dejaJouees = figer([...IDS_NOEL]);
    historiqueApresTirage(DONNEES, ['noel'], dejaJouees, IDS_NOEL[0]);
    assert.deepEqual(dejaJouees, IDS_NOEL);
  });

  it('enchaîne les parties sans jamais redonner deux fois de suite la même paire, et rejoue toutes les autres avant un retour', () => {
    pourChaqueGraine((alea) => {
      let historique: readonly IdentifiantPaire[] = [IDS_CUISINE[0]];
      const tirees: IdentifiantPaire[] = [];
      for (let partie = 0; partie < 30; partie++) {
        const { identifiant } = tirerPaire(DONNEES, ['noel'], historique, alea);
        tirees.push(identifiant);
        historique = historiqueApresTirage(DONNEES, ['noel'], historique, identifiant);
      }
      for (let i = 1; i < tirees.length; i++) {
        assert.notEqual(tirees[i], tirees[i - 1]);
      }
      for (let debut = 0; debut + IDS_NOEL.length <= tirees.length; debut += IDS_NOEL.length) {
        assert.deepEqual(tirees.slice(debut, debut + IDS_NOEL.length).sort(), [...IDS_NOEL].sort());
      }
      assert.ok(historique.includes(IDS_CUISINE[0]));
    });
  });
});
