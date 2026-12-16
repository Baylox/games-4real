import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import {
  demarrer,
  distribuerTout,
  eliminerRole,
  enVote,
  raterLaDevinette,
} from '../session/aides-test';
import { teinteDuJoueur } from '../../../shared/ui/teintes';
import { continuerApresRevelation, passerAuVote, validerDevinette } from '../session/session';
import { contrainteDuTour } from '../session/lecture';
import type { SessionIntrus } from '../session/types';
import { texteContrainte } from './libelles';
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

  it('aux indices du premier tour, rappelle les rôles en jeu dans la partie', () => {
    const session = distribuerTout(
      demarrer({ prenoms: prenoms(7), nombreIntrus: 1, joueurSansMot: true, dindon: true }),
    );
    const vue = vueDeLaPartie(session);

    assert.equal(vue.phase, 'indices');
    assert.deepEqual(vue.phase === 'indices' && vue.rappel, {
      nombreIntrus: 1,
      joueurSansMot: true,
      dindon: true,
      minuteurDiscussion: null,
    });
  });

  it('aux indices du premier tour, ne compte aucun rôle en option quand la partie n’en a pas', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer()));

    assert.deepEqual(vue.phase === 'indices' && vue.rappel, {
      nombreIntrus: 1,
      joueurSansMot: false,
      dindon: false,
      minuteurDiscussion: null,
    });
  });

  it('aux indices des tours suivants, ne rappelle plus les règles', () => {
    const alea = mulberry32(31);
    const tour2 = continuerApresRevelation(eliminerRole(enVote({}, alea), 'civil'), alea);
    const vue = vueDeLaPartie(tour2);

    assert.equal(vue.phase, 'indices');
    assert.equal(vue.phase === 'indices' && vue.tour, 2);
    assert.equal(vue.phase === 'indices' && vue.rappel, null);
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
    const fin = raterLaDevinette(eliminerRole(enVote({}, alea), 'intrus'), alea);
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

  describe('avec un dindon', () => {
    it('en distribution, signale le dindon au seul dindon', () => {
      const session = demarrer({ prenoms: prenoms(7), joueurSansMot: true, dindon: true });
      for (const joueur of session.partie.joueurs) {
        const vue = vueDeLaPartie(sessionAuTourDe(session, joueur.id));
        assert.equal(vue.phase === 'distribution' && vue.joueur.dindon, joueur.role === 'dindon');
      }
    });

    it('en distribution, le dindon a la même vue qu’un civil, hormis le prénom et la ligne du dindon', () => {
      const session = demarrer({ prenoms: prenoms(6), dindon: true });
      const civil = session.partie.joueurs.find((j) => j.role === 'civil' && j.id < 5);
      const dindon = session.partie.joueurs.find((j) => j.role === 'dindon' && j.id < 5);
      assert.ok(
        civil && dindon,
        'graine à changer : il faut un civil et le dindon avant le dernier',
      );
      const neutraliser = (id: number): string =>
        JSON.stringify(vueDeLaPartie(sessionAuTourDe(session, id)))
          .replace(`"id":${id}`, '"id":0')
          .replace(`"teinte":"${teinteDuJoueur(id)}"`, '"teinte":"TEINTE"')
          .replace(session.partie.joueurs[id].prenom, 'PRENOM')
          .replace('"dindon":true', '"dindon":false');
      assert.equal(neutraliser(dindon.id), neutraliser(civil.id));
    });

    it('en fin de partie, place le dindon après les intrus et le joueur sans mot, avant les civils', () => {
      const alea = mulberry32(34);
      const vote = enVote({ prenoms: prenoms(7), joueurSansMot: true, dindon: true }, alea);
      const tour2 = continuerApresRevelation(eliminerRole(vote, 'dindon'), alea);
      const tour3 = raterLaDevinette(
        eliminerRole(passerAuVote(tour2, horlogeFigee()), 'intrus'),
        alea,
      );
      const devinette = continuerApresRevelation(
        eliminerRole(passerAuVote(tour3, horlogeFigee()), 'sans-mot'),
        alea,
      );
      const fin = vueDeLaPartie(validerDevinette(devinette, false, alea));
      assert.equal(fin.phase, 'fin');
      if (fin.phase === 'fin') {
        assert.equal(fin.resultat.vainqueur, 'civils');
        assert.deepEqual(
          fin.resultat.joueurs.map((joueur) => joueur.role),
          ['intrus', 'sans-mot', 'dindon', 'civil', 'civil', 'civil', 'civil'],
        );
        assert.equal(fin.resultat.dindon?.role, 'dindon');
        assert.equal(fin.resultat.dindon?.elimine, true);
        assert.equal(fin.resultat.dindon?.points, 6);
      }
    });

    it('en fin de partie sans dindon, ne désigne aucun dindon', () => {
      const alea = mulberry32(32);
      const fin = vueDeLaPartie(raterLaDevinette(eliminerRole(enVote({}, alea), 'intrus'), alea));
      assert.equal(fin.phase === 'fin' && fin.resultat.dindon, null);
    });
  });
});

describe('vueDeLaPartie et la contrainte du tour', () => {
  it('n’affiche aucune contrainte quand la variante n’est pas choisie', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer()));

    assert.equal(vue.phase === 'indices' && vue.contrainte, null);
  });

  it('donne la consigne de la contrainte tirée pour le tour', () => {
    const session = distribuerTout(demarrer({ contrainteDuTour: true }));
    const tiree = contrainteDuTour(session);
    assert.ok(tiree !== null);

    const vue = vueDeLaPartie(session);

    assert.equal(vue.phase === 'indices' && vue.contrainte, texteContrainte(tiree));
  });
});

describe('vueDeLaPartie et le minuteur de discussion', () => {
  const DEBUT = 1_700_000_000_000;

  it('ne donne aucune heure de fin au vote quand la variante n’est pas choisie', () => {
    const vue = vueDeLaPartie(enVote());

    assert.equal(vue.phase === 'vote' && vue.finDiscussion, null);
  });

  it('donne au vote l’heure de fin de la discussion gardée dans la session', () => {
    const vue = vueDeLaPartie(
      enVote({ minuteurDiscussion: 2 }, mulberry32(3), horlogeFigee(DEBUT)),
    );

    assert.equal(vue.phase === 'vote' && vue.finDiscussion, DEBUT + 120_000);
  });

  it('rappelle la durée de la discussion aux indices du premier tour', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer({ minuteurDiscussion: 3 })));

    assert.deepEqual(vue.phase === 'indices' && vue.rappel, {
      nombreIntrus: 1,
      joueurSansMot: false,
      dindon: false,
      minuteurDiscussion: 3,
    });
  });
});
