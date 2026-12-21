import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validerConfiguration } from './configuration';
import { resoudreDevinette } from './devinette';
import { eliminerJoueur } from './elimination';
import { ErreurJeu } from './erreurs';
import { creerPartie } from './partie';
import { calculerPoints } from './points';
import {
  configuration,
  construirePartie,
  copieProfonde,
  DONNEES,
  erreurDeCode,
  idsEnJeu,
  jouerAuHasard,
  pourChaqueGraine,
  prenoms,
} from './aides-test';
import type { Alea, Configuration, Joueur, Partie } from './types';

const CONFIGURATIONS: readonly Partial<Configuration>[] = [
  { prenoms: prenoms(6), inseparables: true },
  { prenoms: prenoms(6), joueurSansMot: true, inseparables: true },
  { prenoms: prenoms(6), nombreIntrus: 2, inseparables: true },
  { prenoms: prenoms(6), dindon: true, inseparables: true },
  { prenoms: prenoms(7), joueurSansMot: true, dindon: true, inseparables: true },
  { prenoms: prenoms(12), nombreIntrus: 2, joueurSansMot: true, dindon: true, inseparables: true },
];

function pourChaquePartie(verification: (etapes: Partie[], alea: Alea) => void): void {
  for (const surcharge of CONFIGURATIONS) {
    pourChaqueGraine((alea) => {
      const partie = creerPartie(configuration(surcharge), DONNEES, [], alea);
      verification(jouerAuHasard(partie, alea), alea);
    });
  }
}

function lies(partie: Partie): Joueur[] {
  return partie.joueurs.filter((joueur) => joueur.inseparable !== undefined);
}

function estAcceptee(config: Configuration): boolean {
  try {
    validerConfiguration(config, DONNEES);
    return true;
  } catch (erreur) {
    if (erreur instanceof ErreurJeu) {
      return false;
    }
    throw erreur;
  }
}

describe('inséparables : configuration', () => {
  it('accepte les inséparables à partir de 6 joueurs avec 1 intrus', () => {
    assert.equal(estAcceptee(configuration({ prenoms: prenoms(6), inseparables: true })), true);
    assert.equal(estAcceptee(configuration({ prenoms: prenoms(12), inseparables: true })), true);
  });

  it('refuse les inséparables à moins de 6 joueurs', () => {
    for (const nombre of [3, 4, 5]) {
      assert.throws(
        () => validerConfiguration(configuration({ prenoms: prenoms(nombre), inseparables: true }), DONNEES),
        erreurDeCode('INSEPARABLES_INTERDITS'),
        `${nombre} joueurs`,
      );
    }
  });

  it('vérifie les autres rôles avant les inséparables, et les inséparables avant les catégories', () => {
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(4), dindon: true, inseparables: true }), DONNEES),
      erreurDeCode('DINDON_INTERDIT'),
    );
    assert.throws(
      () => validerConfiguration(configuration({ prenoms: prenoms(5), inseparables: true, categories: [] }), DONNEES),
      erreurDeCode('INSEPARABLES_INTERDITS'),
    );
  });

  it('compte la paire pour un seul civil : 6 joueurs avec un intrus, un joueur sans mot et un provocateur sont refusés', () => {
    assert.throws(
      () =>
        validerConfiguration(
          configuration({ prenoms: prenoms(6), joueurSansMot: true, dindon: true, inseparables: true }),
          DONNEES,
        ),
      erreurDeCode('CIVILS_INSUFFISANTS'),
    );
    assert.equal(
      estAcceptee(configuration({ prenoms: prenoms(7), joueurSansMot: true, dindon: true, inseparables: true })),
      true,
    );
  });

  it('traite des inséparables absents comme des inséparables à false', () => {
    assert.equal(estAcceptee(configuration({ prenoms: prenoms(3), inseparables: false })), true);
    assert.equal(estAcceptee(configuration({ prenoms: prenoms(3), inseparables: undefined })), true);
  });

  it('suit exactement la règle pour chaque combinaison de réglages', () => {
    for (let nombre = 3; nombre <= 12; nombre++) {
      for (const nombreIntrus of [1, 2]) {
        for (const joueurSansMot of [false, true]) {
          for (const dindon of [false, true]) {
            const base = { prenoms: prenoms(nombre), nombreIntrus, joueurSansMot, dindon };
            const adversaires = nombreIntrus + (joueurSansMot ? 1 : 0);
            const civils = nombre - adversaires - (dindon ? 1 : 0);
            assert.equal(
              estAcceptee(configuration({ ...base, inseparables: true })),
              estAcceptee(configuration(base)) && nombre >= 6 && civils - 1 > adversaires,
              `${nombre} joueurs, ${nombreIntrus} intrus, sans mot ${joueurSansMot}, dindon ${dindon}`,
            );
          }
        }
      }
    }
  });
});

describe('inséparables : tirage', () => {
  it('lie exactement deux civils, l’un à l’autre, qui ont le mot des civils', () => {
    pourChaquePartie(([depart]) => {
      const [premier, second, ...autres] = lies(depart);
      assert.equal(autres.length, 0);
      assert.equal(premier.inseparable, second.id);
      assert.equal(second.inseparable, premier.id);
      for (const joueur of [premier, second]) {
        assert.equal(joueur.role, 'civil');
        assert.equal(joueur.mot, depart.paire.motCivil);
      }
    });
  });

  it('ne lie personne sans l’option, et ne laisse alors aucun champ `inseparable`', () => {
    pourChaqueGraine((alea) => {
      const partie = creerPartie(configuration({ prenoms: prenoms(8), dindon: true }), DONNEES, [], alea);
      assert.equal(
        partie.joueurs.some((joueur) => 'inseparable' in joueur),
        false,
      );
    });
  });

  it('peut tirer n’importe quelle paire de joueurs', () => {
    const paires = new Set<string>();
    pourChaqueGraine((alea) => {
      const partie = creerPartie(configuration({ prenoms: prenoms(6), inseparables: true }), DONNEES, [], alea);
      paires.add(
        lies(partie)
          .map((joueur) => joueur.id)
          .join('-'),
      );
    });
    assert.equal(paires.size, 15);
  });

  it('ne change pas la distribution des rôles ni la paire de mots pour une même graine', () => {
    pourChaqueGraine((alea, graine) => {
      const config = configuration({ prenoms: prenoms(8), nombreIntrus: 2, dindon: true });
      const sans = creerPartie(config, DONNEES, [], alea);
      const avec = creerPartie({ ...config, inseparables: true }, DONNEES, [], pourGraine(graine));
      assert.deepEqual(
        avec.joueurs.map((joueur) => joueur.role),
        sans.joueurs.map((joueur) => joueur.role),
      );
      assert.deepEqual(avec.paire, sans.paire);
    });
  });
});

function pourGraine(graine: number): Alea {
  let alea: Alea | undefined;
  pourChaqueGraine((candidat, candidate) => {
    if (candidate === graine) {
      alea = candidat;
    }
  });
  if (alea === undefined) {
    throw new Error(`graine inconnue : ${graine}`);
  }
  return alea;
}

describe('inséparables : élimination', () => {
  // Alice et Bruno sont inséparables ; Fanny est l'intrus.
  const partie = (): Partie =>
    construirePartie({
      roles: ['civil', 'civil', 'civil', 'civil', 'civil', 'intrus'],
      inseparables: [0, 1],
    });

  it('fait sortir les deux inséparables quand l’un est éliminé, quel que soit celui que le vote désigne', () => {
    for (const [vote, emporte] of [
      [0, 1],
      [1, 0],
    ]) {
      const apres = eliminerJoueur(partie(), vote);
      assert.deepEqual(idsEnJeu(apres), [2, 3, 4, 5]);
      assert.deepEqual(apres.eliminations, [{ joueur: vote, role: 'civil', emporte }]);
      assert.equal(apres.statut, 'en-cours');
      assert.equal(apres.vainqueur, null);
    }
  });

  it('ne note rien de plus pour un joueur sans inséparable', () => {
    const apres = eliminerJoueur(partie(), 2);
    assert.deepEqual(idsEnJeu(apres), [0, 1, 3, 4, 5]);
    assert.deepEqual(apres.eliminations, [{ joueur: 2, role: 'civil' }]);
  });

  it('calcule le vainqueur après les deux sorties : les intrus gagnent s’il ne reste qu’un civil', () => {
    const depart = construirePartie({
      roles: ['civil', 'civil', 'civil', 'civil', 'civil', 'intrus'],
      inseparables: [0, 1],
      elimines: [2, 3],
    });
    const apres = eliminerJoueur(depart, 1);
    assert.deepEqual(idsEnJeu(apres), [4, 5]);
    assert.equal(apres.statut, 'terminee');
    assert.equal(apres.vainqueur, 'intrus');
  });

  it('laisse la partie continuer quand il reste deux civils après la double sortie', () => {
    const depart = construirePartie({
      roles: ['civil', 'civil', 'civil', 'civil', 'civil', 'intrus'],
      inseparables: [0, 1],
      elimines: [2],
    });
    const apres = eliminerJoueur(depart, 0);
    assert.deepEqual(idsEnJeu(apres), [3, 4, 5]);
    assert.equal(apres.statut, 'en-cours');
  });

  it('compte le provocateur dans le camp des civils après la double sortie', () => {
    const depart = construirePartie({
      roles: ['civil', 'civil', 'civil', 'dindon', 'intrus', 'sans-mot', 'civil'],
      inseparables: [0, 1],
      elimines: [6],
    });
    const apres = eliminerJoueur(depart, 0);
    assert.deepEqual(idsEnJeu(apres), [2, 3, 4, 5]);
    assert.equal(apres.statut, 'en-cours');
  });

  it('laisse les inséparables en jeu quand le provocateur, l’intrus ou le joueur sans mot sont éliminés', () => {
    const depart = construirePartie({
      roles: ['civil', 'civil', 'civil', 'dindon', 'intrus', 'sans-mot', 'civil'],
      inseparables: [0, 1],
    });
    const sansDindon = eliminerJoueur(depart, 3);
    assert.deepEqual(sansDindon.eliminations, [{ joueur: 3, role: 'dindon' }]);
    assert.equal(sansDindon.statut, 'en-cours');

    const devinette = eliminerJoueur(sansDindon, 5);
    assert.equal(devinette.statut, 'attente-devinette');
    const suite = eliminerJoueur(resoudreDevinette(devinette, false), 4);
    assert.equal(suite.statut, 'attente-devinette');
    assert.deepEqual(idsEnJeu(suite), [0, 1, 2, 6]);
    assert.equal(resoudreDevinette(suite, false).vainqueur, 'civils');
  });

  it('garde la dernière chance de l’intrus après la sortie des inséparables', () => {
    const sortis = eliminerJoueur(partie(), 0);
    const devinette = eliminerJoueur(sortis, 5);
    assert.equal(devinette.statut, 'attente-devinette');
    assert.deepEqual(devinette.eliminations.at(-1), { joueur: 5, role: 'intrus' });
    assert.equal(resoudreDevinette(devinette, true).vainqueur, 'intrus');
    assert.equal(resoudreDevinette(devinette, false).vainqueur, 'civils');
  });

  it('refuse d’éliminer un inséparable déjà sorti avec l’autre', () => {
    const apres = eliminerJoueur(partie(), 0);
    assert.throws(() => eliminerJoueur(apres, 1), erreurDeCode('JOUEUR_DEJA_ELIMINE'));
  });

  it('ne modifie pas la partie reçue', () => {
    const depart = partie();
    const avant = copieProfonde(depart);
    eliminerJoueur(depart, 0);
    assert.deepEqual(depart, avant);
  });
});

describe('inséparables, sur des parties jouées au hasard', () => {
  it('fait toujours sortir les deux inséparables au même moment, sans devinette', () => {
    let sorties = 0;
    pourChaquePartie((etapes) => {
      for (let i = 0; i < etapes.length; i++) {
        const [premier, second] = lies(etapes[i]);
        assert.equal(premier.elimine, second.elimine);
        if (i === 0 || !premier.elimine || lies(etapes[i - 1])[0].elimine) {
          continue;
        }
        sorties++;
        const derniere = etapes[i].eliminations.at(-1);
        assert.ok(derniere !== undefined);
        assert.deepEqual(
          [derniere.joueur, derniere.emporte].sort(),
          [premier.id, second.id].sort(),
        );
        assert.equal(derniere.role, 'civil');
        assert.notEqual(etapes[i].statut, 'attente-devinette');
        assert.notEqual(etapes[i].vainqueur, 'civils');
        assert.equal(idsEnJeu(etapes[i - 1]).length - idsEnJeu(etapes[i]).length, 2);
      }
    });
    assert.ok(sorties > 300, `seulement ${sorties} sorties des inséparables`);
  });

  it('ne termine jamais la partie dès la sortie des inséparables au premier vote', () => {
    for (const surcharge of CONFIGURATIONS) {
      pourChaqueGraine((alea) => {
        const depart = creerPartie(configuration(surcharge), DONNEES, [], alea);
        const apres = eliminerJoueur(depart, lies(depart)[0].id);
        assert.equal(apres.statut, 'en-cours');
      });
    }
  });

  it('ne note un joueur emporté que pour les inséparables', () => {
    pourChaquePartie((etapes) => {
      const fin = etapes[etapes.length - 1];
      for (const elimination of fin.eliminations) {
        const joueur = fin.joueurs[elimination.joueur];
        assert.equal(elimination.emporte, joueur.inseparable);
        assert.equal('emporte' in elimination, joueur.inseparable !== undefined);
      }
    });
  });

  it('donne aux inséparables les points des civils, et ne change pas ceux des autres rôles', () => {
    const issues = new Set<string>();
    pourChaquePartie((etapes) => {
      const fin = etapes[etapes.length - 1];
      const points = calculerPoints(fin);
      for (const joueur of fin.joueurs) {
        const gagnes = points[joueur.id].points;
        switch (joueur.role) {
          case 'civil':
            assert.equal(gagnes, fin.vainqueur === 'civils' ? 2 : 0);
            if (joueur.inseparable !== undefined) {
              issues.add(`${fin.vainqueur ?? ''}:${joueur.elimine}`);
            }
            break;
          case 'dindon':
            assert.equal(gagnes, joueur.elimine ? 6 : 0);
            break;
          case 'intrus':
            assert.equal(gagnes, fin.vainqueur === 'intrus' ? 6 : 0);
            break;
          case 'sans-mot':
            assert.equal(
              gagnes,
              fin.vainqueur === 'sans-mot' || (fin.vainqueur === 'intrus' && !joueur.elimine) ? 8 : 0,
            );
            break;
        }
      }
    });
    assert.deepEqual([...issues].sort(), [
      'civils:false',
      'civils:true',
      'intrus:false',
      'intrus:true',
      'sans-mot:false',
      'sans-mot:true',
    ]);
  });
});
