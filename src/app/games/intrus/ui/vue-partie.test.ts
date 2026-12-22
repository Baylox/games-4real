import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { horlogeFigee, mulberry32, prenoms } from '../domaine/aides-test';
import {
  demarrer,
  deviner,
  distribuerTout,
  eliminerRole,
  enVote,
  raterLaDevinette,
} from '../session/aides-test';
import { accorderCouleurs } from '../../../core/joueurs/couleurs';
import { teinteDuPrenom, type TeinteDuPrenom } from '../../../shared/ui/teintes';
import {
  arriverSurLEcran,
  continuerApresRevelation,
  eliminer,
  passerAuVote,
  lancerLeChrono,
  passerLaParole,
} from '../session/session';
import {
  commencerVoteSecret,
  prendreLeTelephone,
  votants,
  voterEnSecret,
} from '../session/vote-secret';
import { contrainteDuTour } from '../session/lecture';
import type { SessionIntrus } from '../session/types';
import { texteContrainte } from './libelles';
import { vueDeLaPartie as vueAvecLesTeintes, type VuePartie } from './vue-partie';

/** Chacun garde la couleur reçue à son inscription, dans l'ordre des prénoms de test. */
const COULEURS = accorderCouleurs(prenoms(13), []);
const teinteDe: TeinteDuPrenom = (prenom) => teinteDuPrenom(COULEURS, prenom);
const vueDeLaPartie = (session: SessionIntrus): VuePartie => vueAvecLesTeintes(session, teinteDe);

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
        .replace(`"teinte":"${teinteDe(session.partie.joueurs[id].prenom)}"`, '"teinte":"TEINTE"')
        .replace(joueur.prenom, 'PRENOM')
        .replace(joueur.mot ?? '', 'MOT');
    };
    assert.equal(neutraliser(session, civil.id), neutraliser(session, intrus.id));
  });

  it('en distribution, donne la teinte du joueur qui tient le téléphone', () => {
    const session = demarrer();
    for (const joueur of session.partie.joueurs) {
      const vue = vueDeLaPartie(sessionAuTourDe(session, joueur.id));
      assert.equal(vue.phase === 'distribution' && vue.joueur.teinte, teinteDe(joueur.prenom));
    }
  });

  it('donne à chaque joueur la teinte de son prénom, quelle que soit la phase', () => {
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

  it('suit le prénom et non la place dans la partie, quand un joueur est en pause', () => {
    const sansBruno = prenoms(6).filter((prenom) => prenom !== 'Bruno');
    const vote = vueDeLaPartie(enVote({ prenoms: sansBruno }));
    assert.equal(vote.phase, 'vote');
    assert.deepEqual(
      vote.phase === 'vote' && vote.joueurs.map((joueur) => [joueur.prenom, joueur.teinte]),
      [
        ['Alice', 'or'],
        ['Chloé', 'sapin'],
        ['David', 'givre'],
        ['Emma', 'cuivre'],
        ['Fanny', 'prune'],
      ],
    );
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
      inseparables: false,
      intrusLeSait: false,
      minuteurDiscussion: null,
      voteSecret: false,
      indicesChronometres: false,
      enqueteur: false,
    });
  });

  it('aux indices du premier tour, ne compte aucun rôle en option quand la partie n’en a pas', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer()));

    assert.deepEqual(vue.phase === 'indices' && vue.rappel, {
      nombreIntrus: 1,
      joueurSansMot: false,
      dindon: false,
      inseparables: false,
      intrusLeSait: false,
      minuteurDiscussion: null,
      voteSecret: false,
      indicesChronometres: false,
      enqueteur: false,
    });
  });

  it('aux indices du premier tour, rappelle que les intrus savent qu’ils le sont', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer({ intrusLeSait: true })));

    assert.equal(vue.phase === 'indices' && vue.rappel?.intrusLeSait, true);
  });

  it('en distribution, avec « L’intrus le sait », signale son rôle au seul intrus', () => {
    const session = demarrer({ prenoms: prenoms(6), intrusLeSait: true });
    for (const joueur of session.partie.joueurs) {
      const vue = vueDeLaPartie(sessionAuTourDe(session, joueur.id));
      assert.equal(vue.phase === 'distribution' && vue.joueur.intrus, joueur.role === 'intrus');
    }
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
        assert.equal(joueur.teinte, teinteDe(joueur.prenom));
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
      assert.equal(vueDevinette.devinette.teinte, teinteDe(vueDevinette.devinette.prenom));
    }

    const vue = vueDeLaPartie(deviner(devinette, true, alea));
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
          .replace(`"teinte":"${teinteDe(session.partie.joueurs[id].prenom)}"`, '"teinte":"TEINTE"')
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
      const fin = vueDeLaPartie(deviner(devinette, false, alea));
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
      inseparables: false,
      intrusLeSait: false,
      minuteurDiscussion: 3,
      voteSecret: false,
      indicesChronometres: false,
      enqueteur: false,
    });
  });
});

describe('vueDeLaPartie et les inséparables', () => {
  const AVEC_INSEPARABLES = { prenoms: prenoms(6), inseparables: true } as const;

  const lies = (session: SessionIntrus): number[] =>
    session.partie.joueurs
      .filter((joueur) => joueur.inseparable !== undefined)
      .map((joueur) => joueur.id);

  it('en distribution, ne donne le prénom de l’inséparable qu’aux deux inséparables', () => {
    const session = demarrer(AVEC_INSEPARABLES);
    for (const joueur of session.partie.joueurs) {
      const vue = vueDeLaPartie(sessionAuTourDe(session, joueur.id));
      const texte = JSON.stringify(vue);
      assert.equal(
        vue.phase === 'distribution' && vue.joueur.inseparable,
        joueur.inseparable === undefined ? null : session.partie.joueurs[joueur.inseparable].prenom,
      );
      for (const autre of session.partie.joueurs.filter((j) => j.id !== joueur.id)) {
        assert.equal(
          texte.includes(autre.prenom),
          autre.id === joueur.inseparable,
          `${autre.prenom} chez ${joueur.prenom}`,
        );
      }
    }
  });

  it('en distribution, un civil ordinaire et un intrus gardent la même vue hormis le prénom et le mot', () => {
    let session = demarrer(AVEC_INSEPARABLES);
    const avant = (role: 'civil' | 'intrus'): number | undefined =>
      session.partie.joueurs.find((j) => j.role === role && j.inseparable === undefined && j.id < 5)
        ?.id;
    for (let graine = 2; avant('civil') === undefined || avant('intrus') === undefined; graine++) {
      session = demarrer(AVEC_INSEPARABLES, mulberry32(graine));
    }
    const neutraliser = (id: number): string => {
      const joueur = session.partie.joueurs[id];
      return JSON.stringify(vueDeLaPartie(sessionAuTourDe(session, id)))
        .replace(`"id":${id}`, '"id":0')
        .replace(`"teinte":"${teinteDe(session.partie.joueurs[id].prenom)}"`, '"teinte":"TEINTE"')
        .replace(joueur.prenom, 'PRENOM')
        .replace(joueur.mot ?? '', 'MOT');
    };
    assert.equal(neutraliser(avant('civil') ?? -1), neutraliser(avant('intrus') ?? -1));
  });

  it('aux indices du premier tour, rappelle que la partie compte des inséparables', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer(AVEC_INSEPARABLES)));

    assert.deepEqual(vue.phase === 'indices' && vue.rappel, {
      nombreIntrus: 1,
      joueurSansMot: false,
      dindon: false,
      inseparables: true,
      intrusLeSait: false,
      minuteurDiscussion: null,
      voteSecret: false,
      indicesChronometres: false,
      enqueteur: false,
    });
  });

  it('à la révélation, donne l’inséparable qui sort avec le joueur éliminé', () => {
    const vote = enVote(AVEC_INSEPARABLES);
    const [elimine, emporte] = lies(vote);
    const vue = vueDeLaPartie(eliminer(vote, elimine));

    assert.equal(vue.phase, 'revelation');
    if (vue.phase === 'revelation') {
      assert.equal(vue.joueur.id, elimine);
      assert.deepEqual(vue.joueur.inseparable, {
        id: emporte,
        prenom: vote.partie.joueurs[emporte].prenom,
        role: 'civil',
      });
    }
    const sans = vueDeLaPartie(eliminerRole(vote, 'intrus'));
    assert.equal(sans.phase === 'revelation' && sans.joueur.inseparable, null);
  });

  it('en fin de partie, désigne les deux inséparables avec leur teinte, dans l’ordre de la table', () => {
    const alea = mulberry32(35);
    const vote = enVote(AVEC_INSEPARABLES, alea);
    const fin = vueDeLaPartie(raterLaDevinette(eliminerRole(vote, 'intrus'), alea));

    assert.equal(fin.phase, 'fin');
    if (fin.phase === 'fin') {
      assert.deepEqual(
        fin.resultat.inseparables.map((joueur) => [joueur.id, joueur.teinte]),
        lies(vote).map((id) => [id, teinteDe(vote.partie.joueurs[id].prenom)]),
      );
    }
  });

  it('en fin de partie sans l’option, ne désigne aucun inséparable', () => {
    const alea = mulberry32(32);
    const fin = vueDeLaPartie(raterLaDevinette(eliminerRole(enVote({}, alea), 'intrus'), alea));
    assert.deepEqual(fin.phase === 'fin' && fin.resultat.inseparables, []);
  });
});

describe('vueDeLaPartie et le vote secret', () => {
  const auVote = (): SessionIntrus => enVote({ voteSecret: true }, mulberry32(3));

  it('vote à main levée quand la variante n’est pas choisie', () => {
    const vue = vueDeLaPartie(enVote());

    assert.equal(vue.phase === 'vote' && vue.secret, null);
  });

  it('commence par la discussion quand le vote est secret', () => {
    const vue = vueDeLaPartie(auVote());

    assert.deepEqual(vue.phase === 'vote' && vue.secret, { etape: 'discussion' });
  });

  it('habille le votant et les candidats de leur teinte, sans aucune voix avant le dépouillement', () => {
    const bulletin = prendreLeTelephone(
      voterEnSecret(prendreLeTelephone(commencerVoteSecret(auVote())), 2),
    );

    const vue = vueDeLaPartie(bulletin);
    const secret = vue.phase === 'vote' ? vue.secret : null;
    assert.equal(secret?.etape, 'bulletin');
    if (secret?.etape === 'bulletin') {
      assert.deepEqual(secret.votant, { id: 1, prenom: 'Bruno', teinte: teinteDe('Bruno') });
      assert.deepEqual(
        secret.candidats.map((joueur) => [joueur.prenom, joueur.teinte]),
        ['Alice', 'Chloé', 'David', 'Emma'].map((prenom) => [prenom, teinteDe(prenom)]),
      );
    }
    assert.equal(JSON.stringify(vue).includes('voix'), false);
  });

  it('rappelle aux indices du premier tour que le vote est secret', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer({ voteSecret: true })));

    assert.equal(vue.phase === 'indices' && vue.rappel?.voteSecret, true);
  });
});

describe('vueDeLaPartie et les indices chronométrés', () => {
  const DEBUT = 1_700_000_000_000;
  const avantLeChrono = (): SessionIntrus =>
    distribuerTout(demarrer({ indicesChronometres: true }, mulberry32(7)), mulberry32(8));
  const auxIndices = (): SessionIntrus =>
    arriverSurLEcran(lancerLeChrono(avantLeChrono()), horlogeFigee(DEBUT));

  it('dit que le chrono reste à lancer tant que la table lit l’écran', () => {
    const avant = vueDeLaPartie(avantLeChrono());
    assert.equal(avant.phase === 'indices' && avant.chronoALancer, true);
    assert.equal(avant.phase === 'indices' && avant.parole, null);
    const pendant = vueDeLaPartie(auxIndices());
    assert.equal(pendant.phase === 'indices' && pendant.chronoALancer, false);
  });

  it('ne donne la parole à personne quand la variante n’est pas choisie', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer()));

    assert.equal(vue.phase === 'indices' && vue.parole, null);
  });

  it('donne la parole, habillée des teintes, et le départ du chrono', () => {
    const session = passerLaParole(auxIndices());
    const ordre = session.etape.phase === 'indices' ? session.etape.ordre : [];
    const [parle, suivant] = [ordre[1], ordre[2]].map((id) => session.partie.joueurs[id].prenom);

    const vue = vueDeLaPartie(session);

    assert.deepEqual(vue.phase === 'indices' && vue.parole, {
      joueur: { id: ordre[1], prenom: parle, teinte: teinteDe(parle) },
      suivant: { id: ordre[2], prenom: suivant, teinte: teinteDe(suivant) },
      debut: DEBUT,
    });
  });

  it('rappelle aux indices du premier tour les 10 secondes par indice', () => {
    const vue = vueDeLaPartie(auxIndices());

    assert.equal(vue.phase === 'indices' && vue.rappel?.indicesChronometres, true);
  });
});

describe('vueDeLaPartie et l’enquêteur', () => {
  const CONFIGURATION = { prenoms: prenoms(6), enqueteur: true, voteSecret: true } as const;

  it('rappelle aux indices du premier tour qu’un civil est l’enquêteur', () => {
    const vue = vueDeLaPartie(distribuerTout(demarrer(CONFIGURATION)));

    assert.equal(vue.phase === 'indices' && vue.rappel?.enqueteur, true);
  });

  it('habille de leur teinte les joueurs sur qui l’enquêteur peut enquêter', () => {
    const vote = enVote(CONFIGURATION, mulberry32(9));
    const enqueteur = vote.partie.joueurs.findIndex((joueur) => joueur.enqueteur === true);
    let session = commencerVoteSecret(vote);
    for (const votant of votants(session)) {
      session = prendreLeTelephone(session);
      if (votant === enqueteur) break;
      session = voterEnSecret(session, votants(session).find((id) => id !== votant) ?? -1);
    }

    const vue = vueDeLaPartie(session);
    const secret = vue.phase === 'vote' ? vue.secret : null;
    const enquete = secret?.etape === 'bulletin' ? secret.enquete : null;
    assert.equal(enquete?.etat, 'possible');
    if (enquete?.etat === 'possible') {
      assert.ok(enquete.joueurs.every((joueur) => joueur.teinte === teinteDe(joueur.prenom)));
    }
  });
});
