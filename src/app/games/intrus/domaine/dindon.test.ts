import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie } from './partie';
import { calculerPoints } from './points';
import { configuration, DONNEES, jouerAuHasard, pourChaqueGraine, prenoms } from './aides-test';
import type { Alea, Configuration, Partie, Role } from './types';

const CONFIGURATIONS: readonly Partial<Configuration>[] = [
  { prenoms: prenoms(5), dindon: true },
  { prenoms: prenoms(6), joueurSansMot: true, dindon: true },
  { prenoms: prenoms(6), nombreIntrus: 2, dindon: true },
  { prenoms: prenoms(8), nombreIntrus: 2, joueurSansMot: true, dindon: true },
  { prenoms: prenoms(12), nombreIntrus: 2, joueurSansMot: true, dindon: true },
];

function pourChaquePartie(verification: (etapes: Partie[], alea: Alea) => void): void {
  for (const surcharge of CONFIGURATIONS) {
    pourChaqueGraine((alea) => {
      const partie = creerPartie(configuration(surcharge), DONNEES, [], alea);
      verification(jouerAuHasard(partie, alea), alea);
    });
  }
}

function enJeu(partie: Partie, ...roles: Role[]): number {
  return partie.joueurs.filter((joueur) => !joueur.elimine && roles.includes(joueur.role)).length;
}

describe('dindon, sur des parties jouées au hasard', () => {
  it('compte toujours un seul dindon, qui a le mot des civils', () => {
    pourChaquePartie(([depart]) => {
      const dindons = depart.joueurs.filter((joueur) => joueur.role === 'dindon');
      assert.equal(dindons.length, 1);
      assert.equal(dindons[0].mot, depart.paire.motCivil);
    });
  });

  it('laisse la partie continuer après l’élimination du provocateur, sauf si les intrus ou le joueur sans mot gagnent alors', () => {
    let eliminations = 0;
    pourChaquePartie((etapes) => {
      for (let i = 1; i < etapes.length; i++) {
        const derniere = etapes[i].eliminations.at(-1);
        if (derniere?.role !== 'dindon' || etapes[i].eliminations.length === etapes[i - 1].eliminations.length) {
          continue;
        }
        eliminations++;
        const apres = etapes[i];
        assert.notEqual(apres.statut, 'attente-devinette');
        assert.notEqual(apres.vainqueur, 'civils');
        if (apres.statut === 'terminee') {
          // Le joueur sans mot ne gagne seul ainsi que si plus aucun intrus n'est en jeu.
          assert.equal(apres.vainqueur, enJeu(apres, 'intrus') > 0 ? 'intrus' : 'sans-mot');
          assert.equal(enJeu(apres, 'civil', 'dindon'), 1);
        }
      }
    });
    assert.ok(eliminations > 100, `seulement ${eliminations} éliminations du provocateur`);
  });

  it('termine chaque partie selon les camps, le provocateur comptant comme un civil', () => {
    pourChaquePartie((etapes) => {
      const fin = etapes[etapes.length - 1];
      const campCivil = enJeu(fin, 'civil', 'dindon');
      const adversaires = enJeu(fin, 'intrus', 'sans-mot');
      switch (fin.vainqueur) {
        case 'civils':
          assert.equal(adversaires, 0);
          break;
        case 'intrus':
          // Soit il ne reste qu'un civil face à un intrus en jeu, soit un intrus éliminé a deviné le mot des civils.
          assert.ok(
            (campCivil === 1 && enJeu(fin, 'intrus') > 0) || fin.eliminations.at(-1)?.role === 'intrus',
          );
          break;
        case 'sans-mot':
          // Soit il a deviné le mot des civils, soit il a tenu jusqu'au dernier civil sans intrus en jeu.
          assert.ok(
            fin.eliminations.at(-1)?.role === 'sans-mot' ||
              (campCivil === 1 && enJeu(fin, 'intrus') === 0 && enJeu(fin, 'sans-mot') === 1),
          );
          break;
        case null:
          assert.fail('partie terminée sans vainqueur');
      }
      for (const etape of etapes.slice(0, -1)) {
        assert.ok(enJeu(etape, 'civil', 'dindon') > 1 || etape.statut === 'attente-devinette');
      }
    });
  });

  it('donne 6 points au provocateur s’il a été éliminé, 0 sinon, et ne change pas les points des autres rôles', () => {
    const issues = new Set<string>();
    pourChaquePartie((etapes) => {
      const fin = etapes[etapes.length - 1];
      const points = calculerPoints(fin);
      for (const joueur of fin.joueurs) {
        const gagnes = points[joueur.id].points;
        switch (joueur.role) {
          case 'dindon':
            assert.equal(gagnes, joueur.elimine ? 6 : 0);
            issues.add(`${fin.vainqueur ?? ''}:${joueur.elimine}`);
            break;
          case 'civil':
            assert.equal(gagnes, fin.vainqueur === 'civils' ? 2 : 0);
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
