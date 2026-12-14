import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, prenoms } from '../domaine/aides-test';
import { demarrer, eliminerRole, enVote } from '../session/aides-test';
import { teinteDuJoueur } from '../../../shared/ui/teintes';
import { continuerApresRevelation, validerDevinette } from '../session/session';
import type { SessionIntrus } from '../session/types';
import { vueDeLaPartie } from './vue-partie';

function sessionAuTourDe(session: SessionIntrus, joueur: number): SessionIntrus {
  return { ...session, etape: { phase: 'distribution', joueur, motVu: false } };
}

describe('vueDeLaPartie', () => {
  it('en distribution, ne contient que le prénom et le mot du joueur courant', () => {
    const session = demarrer({ prenoms: prenoms(6) });
    const autres = new Set([session.partie.paire.motCivil, session.partie.paire.motIntrus]);
    for (const joueur of session.partie.joueurs) {
      const vue = vueDeLaPartie(sessionAuTourDe(session, joueur.id));
      const texte = JSON.stringify(vue);
      for (const mot of autres) {
        assert.equal(texte.includes(mot), mot === joueur.mot, `${joueur.prenom} : ${mot}`);
      }
      for (const autre of session.partie.joueurs.filter((j) => j.id !== joueur.id)) {
        assert.ok(!texte.includes(autre.prenom), `${autre.prenom} visible chez ${joueur.prenom}`);
      }
    }
  });

  it('en distribution, un civil et un intrus obtiennent la même vue hormis le prénom et le mot', () => {
    const session = demarrer();
    const civil = session.partie.joueurs.find((j) => j.role === 'civil' && j.id < 4);
    const intrus = session.partie.joueurs.find((j) => j.role === 'intrus' && j.id < 4);
    assert.ok(civil && intrus, 'graine à changer : il faut un civil et un intrus avant le dernier');
    const neutraliser = (session: SessionIntrus, id: number): string => {
      const joueur = session.partie.joueurs[id];
      return JSON.stringify(vueDeLaPartie(sessionAuTourDe(session, id)))
        .replace(`"id":${id}`, '"id":0')
        .replace(`"teinte":"${teinteDuJoueur(id)}"`, '"teinte":"TEINTE"')
        .replace(joueur.prenom, 'PRENOM')
        .replace(joueur.mot ?? '', 'MOT');
    };
    assert.equal(neutraliser(session, civil.id), neutraliser(session, intrus.id));
  });

  it('en distribution, donne la teinte du joueur qui tient le téléphone', () => {
    const session = demarrer();
    for (const joueur of session.partie.joueurs) {
      const vue = vueDeLaPartie(sessionAuTourDe(session, joueur.id));
      assert.equal(vue.phase === 'distribution' && vue.joueur.teinte, teinteDuJoueur(joueur.id));
    }
  });

  it('attribue à chaque joueur la teinte de sa position, quelle que soit la phase', () => {
    const vote = vueDeLaPartie(enVote());
    assert.equal(vote.phase, 'vote');
    if (vote.phase === 'vote') {
      assert.deepEqual(
        vote.joueurs.map((joueur) => [joueur.prenom, joueur.teinte]),
        [
          ['Alice', 'or'],
          ['Bruno', 'griotte'],
          ['Chloé', 'sapin'],
          ['David', 'givre'],
          ['Emma', 'cuivre'],
        ],
      );
    }
  });

  it('ne présente au vote que les joueurs encore en jeu, avec le numéro du tour', () => {
    const alea = mulberry32(31);
    const revelation = eliminerRole(enVote({}, alea), 'civil');
    const tour2 = continuerApresRevelation(revelation, alea);
    const vue = vueDeLaPartie({ ...tour2, etape: { phase: 'vote' } });
    assert.equal(vue.phase === 'vote' && vue.tour, 2);
    assert.equal(vue.phase === 'vote' && vue.joueurs.length, 4);
  });

  it('en fin de partie, donne le résultat de chaque joueur avec sa teinte, intrus en tête', () => {
    const alea = mulberry32(32);
    const fin = continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
    const vue = vueDeLaPartie(fin);
    assert.equal(vue.phase, 'fin');
    if (vue.phase === 'fin') {
      assert.equal(vue.resultat.vainqueur, 'civils');
      assert.equal(vue.resultat.joueurs.length, 5);
      for (const joueur of vue.resultat.joueurs) {
        assert.equal(joueur.teinte, teinteDuJoueur(joueur.id));
      }
      const intrus = fin.partie.joueurs.filter((joueur) => joueur.role === 'intrus');
      assert.deepEqual(
        vue.resultat.intrus.map((joueur) => joueur.prenom),
        intrus.map((joueur) => joueur.prenom),
      );
      assert.equal(vue.resultat.sansMot, null);
      assert.deepEqual(
        vue.resultat.joueurs.map((joueur) => joueur.role),
        ['intrus', 'civil', 'civil', 'civil', 'civil'],
      );
      const civils = vue.resultat.joueurs.slice(1).map((joueur) => joueur.id);
      assert.deepEqual(
        civils,
        [...civils].sort((a, b) => a - b),
      );
    }
  });

  it('en fin de partie, place le joueur sans mot juste après les intrus', () => {
    const alea = mulberry32(33);
    const revelation = eliminerRole(
      enVote({ prenoms: prenoms(7), nombreIntrus: 1, joueurSansMot: true }, alea),
      'sans-mot',
    );
    const devinette = continuerApresRevelation(revelation, alea);
    const vueDevinette = vueDeLaPartie(devinette);
    assert.equal(vueDevinette.phase, 'devinette');
    if (vueDevinette.phase === 'devinette') {
      assert.equal(vueDevinette.devinette.teinte, teinteDuJoueur(vueDevinette.devinette.id));
    }

    const vue = vueDeLaPartie(validerDevinette(devinette, true, alea));
    assert.equal(vue.phase, 'fin');
    if (vue.phase === 'fin') {
      assert.equal(vue.resultat.vainqueur, 'sans-mot');
      assert.deepEqual(
        vue.resultat.joueurs.map((joueur) => joueur.role),
        ['intrus', 'sans-mot', 'civil', 'civil', 'civil', 'civil', 'civil'],
      );
      assert.equal(vue.resultat.sansMot?.role, 'sans-mot');
      assert.equal(vue.resultat.sansMot?.elimine, true);
      assert.equal(vue.resultat.intrus.length, 1);
    }
  });
});
