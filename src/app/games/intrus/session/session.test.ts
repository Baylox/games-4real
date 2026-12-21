import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  configuration,
  DONNEES,
  erreurDeCode,
  figer,
  horlogeFigee,
  mulberry32,
  pourChaqueGraine,
  prenoms,
} from '../domaine/aides-test';
import { CONTRAINTES } from '../domaine/contraintes';
import { DUREES_MINUTEUR } from '../domaine/minuteur';
import { calculerPoints } from '../domaine/points';
import { ErreurSession, type CodeErreurSession } from './erreurs';
import {
  contrainteDuTour,
  devinetteEnCours,
  finDeLaDiscussion,
  joueurADistribuer,
  joueurRevele,
  joueursEnJeu,
  ordreDuTour,
  resultatDeLaPartie,
} from './lecture';
import {
  arriverSurLEcran,
  changerDEcran,
  continuerApresRevelation,
  DELAI_ENTRE_DEUX_TOUCHERS,
  demarrerSession,
  eliminer,
  passerAuJoueurSuivant,
  passerAuVote,
  proposerMot,
  rejouer,
  toucherDuPouce,
  toucherTropTot,
  validerDevinette,
  voirMot,
} from './session';
import {
  demarrer,
  deviner,
  distribuerTout,
  eliminerRole,
  enVote,
  idsDeRole,
  raterLaDevinette,
} from './aides-test';
import type { SessionIntrus } from './types';
import { estSessionIntrus } from './validation';

const erreurSession =
  (code: CodeErreurSession) =>
  (erreur: unknown): boolean =>
    erreur instanceof ErreurSession && erreur.code === code;

const IDS_NOEL = ['noel:Sapin/Guirlande', 'noel:Bûche/Gâteau', 'noel:Renne/Traîneau'];

function finCivils(): SessionIntrus {
  const alea = mulberry32(4);
  return figer(raterLaDevinette(eliminerRole(enVote({}, alea), 'intrus'), alea));
}

describe('session de L’intrus', () => {
  describe('demarrerSession', () => {
    it('commence par la distribution au premier joueur, mot non vu, au tour 1', () => {
      const session = demarrer();
      assert.deepEqual(session.etape, { phase: 'distribution', joueur: 0, motVu: false });
      assert.equal(session.tour, 1);
      assert.equal(session.version, 1);
      assert.deepEqual(session.configuration, configuration());
    });

    it('crée la partie avec le domaine : un joueur par prénom et les rôles demandés', () => {
      const session = demarrer({ prenoms: prenoms(7), nombreIntrus: 2, joueurSansMot: true });
      assert.equal(session.partie.joueurs.length, 7);
      assert.equal(idsDeRole(session, 'intrus').length, 2);
      assert.equal(idsDeRole(session, 'sans-mot').length, 1);
      assert.equal(session.partie.statut, 'en-cours');
    });

    it('ajoute la paire tirée à la fin de l’historique des paires jouées', () => {
      const session = demarrer({}, mulberry32(5), ['cuisine:Poêle/Casserole']);
      assert.deepEqual(session.pairesJouees, [
        'cuisine:Poêle/Casserole',
        session.partie.paire.identifiant,
      ]);
    });

    it('ne tire pas une paire déjà jouée tant qu’il en reste', () => {
      pourChaqueGraine((alea) => {
        const session = demarrer({}, alea, IDS_NOEL.slice(0, 2));
        assert.equal(session.partie.paire.identifiant, IDS_NOEL[2]);
      });
    });

    it('quand toutes les paires ont été jouées, ne redonne pas la dernière et remet à zéro l’historique des catégories choisies', () => {
      pourChaqueGraine((alea) => {
        const session = demarrer({}, alea, ['cuisine:Poêle/Casserole', ...IDS_NOEL]);
        assert.notEqual(session.partie.paire.identifiant, IDS_NOEL[2]);
        assert.deepEqual(session.pairesJouees, [
          'cuisine:Poêle/Casserole',
          session.partie.paire.identifiant,
        ]);
      });
    });

    it('refuse une configuration invalide avec l’erreur du domaine', () => {
      assert.throws(
        () => demarrer({ prenoms: prenoms(2) }),
        erreurDeCode('NOMBRE_JOUEURS_INVALIDE'),
      );
      assert.throws(() => demarrer({ categories: [] }), erreurDeCode('AUCUNE_CATEGORIE'));
    });

    it('ne dépend que de l’alea injecté', () => {
      assert.deepEqual(demarrer({}, mulberry32(9)), demarrer({}, mulberry32(9)));
    });
  });

  describe('distribution', () => {
    it('donne au joueur courant son prénom et son propre mot', () => {
      const session = demarrer();
      assert.deepEqual(joueurADistribuer(session), {
        id: 0,
        prenom: 'Alice',
        mot: session.partie.joueurs[0].mot,
        dindon: false,
        intrus: false,
        enqueteur: false,
        inseparable: null,
        motVu: false,
        dernier: false,
      });
    });

    it('avec « L’intrus le sait », signale son rôle à chaque intrus, et à lui seul', () => {
      pourChaqueGraine((alea) => {
        let session = demarrer(
          { prenoms: prenoms(8), nombreIntrus: 2, joueurSansMot: true, intrusLeSait: true },
          alea,
        );
        while (session.etape.phase === 'distribution') {
          const visible = joueurADistribuer(session);
          const role = session.partie.joueurs[visible.id].role;
          assert.equal(visible.intrus, role === 'intrus');
          session = passerAuJoueurSuivant(voirMot(session), alea);
        }
      });
    });

    it('sans l’option, ne signale son rôle à aucun intrus', () => {
      pourChaqueGraine((alea) => {
        let session = demarrer({ prenoms: prenoms(8), nombreIntrus: 2 }, alea);
        while (session.etape.phase === 'distribution') {
          assert.equal(joueurADistribuer(session).intrus, false);
          session = passerAuJoueurSuivant(voirMot(session), alea);
        }
      });
    });

    it('refuse de passer au joueur suivant tant que le mot n’a pas été vu', () => {
      assert.throws(
        () => passerAuJoueurSuivant(demarrer(), mulberry32(1)),
        erreurSession('MOT_NON_VU'),
      );
    });

    it('marque le mot comme vu, puis passe au joueur suivant dont le mot n’est pas encore vu', () => {
      const vu = figer(voirMot(demarrer()));
      assert.equal(joueurADistribuer(vu).motVu, true);
      const suivante = passerAuJoueurSuivant(vu, mulberry32(1));
      assert.deepEqual(suivante.etape, { phase: 'distribution', joueur: 1, motVu: false });
      assert.equal(joueurADistribuer(suivante).prenom, 'Bruno');
    });

    it('accepte de revoir son mot autant de fois que nécessaire', () => {
      const vu = voirMot(demarrer());
      assert.deepEqual(voirMot(vu), vu);
    });

    it('n’expose que le mot du joueur courant, jamais celui d’un autre', () => {
      pourChaqueGraine((alea) => {
        let session = demarrer({ joueurSansMot: true }, alea);
        while (session.etape.phase === 'distribution') {
          const visible = joueurADistribuer(session);
          const joueur = session.partie.joueurs[visible.id];
          const autresMots = [session.partie.paire.motCivil, session.partie.paire.motIntrus].filter(
            (mot) => mot !== joueur.mot,
          );
          assert.equal(visible.mot, joueur.mot);
          assert.deepEqual(Object.keys(visible).sort(), [
            'dernier',
            'dindon',
            'enqueteur',
            'id',
            'inseparable',
            'intrus',
            'mot',
            'motVu',
            'prenom',
          ]);
          for (const mot of autresMots) {
            assert.ok(
              !JSON.stringify(visible).includes(mot),
              `${mot} visible par ${joueur.prenom}`,
            );
          }
          session = passerAuJoueurSuivant(voirMot(session), alea);
        }
      });
    });

    it('signale le dernier joueur de la distribution', () => {
      let session = demarrer();
      for (let i = 0; i < 4; i++) {
        assert.equal(joueurADistribuer(session).dernier, false);
        session = passerAuJoueurSuivant(voirMot(session), mulberry32(1));
      }
      assert.equal(joueurADistribuer(session).dernier, true);
    });

    it('passe aux indices après le dernier joueur, avec tous les joueurs dans l’ordre de parole', () => {
      const session = distribuerTout(demarrer());
      assert.equal(session.etape.phase, 'indices');
      assert.equal(session.tour, 1);
      assert.deepEqual(
        ordreDuTour(session)
          .map((joueur) => joueur.id)
          .sort(),
        [0, 1, 2, 3, 4],
      );
    });

    it('ne rend plus aucun mot accessible une fois la distribution terminée', () => {
      const alea = mulberry32(7);
      const indices = distribuerTout(demarrer({}, alea), alea);
      const vote = passerAuVote(indices, horlogeFigee());
      const revelation = eliminerRole(vote, 'civil');
      for (const session of [indices, vote, revelation, finCivils()]) {
        assert.throws(() => joueurADistribuer(session), erreurSession('PHASE_INCORRECTE'));
      }
    });

    it('refuse de voir un mot ou de passer au joueur suivant hors de la distribution', () => {
      const indices = distribuerTout(demarrer());
      assert.throws(() => voirMot(indices), erreurSession('PHASE_INCORRECTE'));
      assert.throws(
        () => passerAuJoueurSuivant(indices, mulberry32(1)),
        erreurSession('PHASE_INCORRECTE'),
      );
    });
  });

  describe('indices et vote', () => {
    it('présente l’ordre de parole du tour avec les prénoms', () => {
      const session = distribuerTout(demarrer());
      assert.equal(session.etape.phase, 'indices');
      const ordre = session.etape.phase === 'indices' ? session.etape.ordre : [];
      assert.deepEqual(
        ordreDuTour(session),
        ordre.map((id) => ({ id, prenom: session.partie.joueurs[id].prenom })),
      );
    });

    it('ne fait jamais parler le joueur sans mot en premier', () => {
      pourChaqueGraine((alea) => {
        const session = distribuerTout(demarrer({ joueurSansMot: true }, alea), alea);
        assert.notEqual(ordreDuTour(session)[0].id, idsDeRole(session, 'sans-mot')[0]);
      });
    });

    it('passe des indices au vote', () => {
      assert.deepEqual(enVote().etape, { phase: 'vote' });
    });

    it('refuse de passer au vote ou d’éliminer en dehors du bon moment', () => {
      const indices = distribuerTout(demarrer());
      assert.throws(() => eliminer(indices, 0), erreurSession('PHASE_INCORRECTE'));
      assert.throws(
        () => passerAuVote(enVote(), horlogeFigee()),
        erreurSession('PHASE_INCORRECTE'),
      );
      assert.throws(() => ordreDuTour(enVote()), erreurSession('PHASE_INCORRECTE'));
    });

    it('révèle le joueur éliminé et son rôle', () => {
      const vote = enVote();
      const idIntrus = idsDeRole(vote, 'intrus')[0];
      const revelation = eliminer(vote, idIntrus);
      assert.deepEqual(revelation.etape, { phase: 'revelation', joueur: idIntrus });
      assert.deepEqual(joueurRevele(revelation), {
        id: idIntrus,
        prenom: vote.partie.joueurs[idIntrus].prenom,
        role: 'intrus',
        inseparable: null,
        suite: 'devinette',
      });
    });

    it('refuse d’éliminer un joueur inconnu ou déjà éliminé avec l’erreur du domaine', () => {
      const alea = mulberry32(8);
      const revelation = eliminerRole(enVote({}, alea), 'civil');
      const idElimine = revelation.etape.phase === 'revelation' ? revelation.etape.joueur : -1;
      const nouveauVote = passerAuVote(continuerApresRevelation(revelation, alea), horlogeFigee());
      assert.throws(() => eliminer(nouveauVote, idElimine), erreurDeCode('JOUEUR_DEJA_ELIMINE'));
      assert.throws(() => eliminer(nouveauVote, 42), erreurDeCode('JOUEUR_INCONNU'));
    });

    it('ne propose au vote que les joueurs encore en jeu', () => {
      const alea = mulberry32(10);
      const revelation = eliminerRole(enVote({}, alea), 'civil');
      const idElimine = revelation.etape.phase === 'revelation' ? revelation.etape.joueur : -1;
      const nouveauVote = passerAuVote(continuerApresRevelation(revelation, alea), horlogeFigee());
      const proposes = joueursEnJeu(nouveauVote).map((joueur) => joueur.id);
      assert.equal(proposes.length, 4);
      assert.ok(!proposes.includes(idElimine));
    });
  });

  describe('après la révélation', () => {
    it('lance un nouveau tour sans le joueur éliminé quand la partie continue', () => {
      const alea = mulberry32(11);
      const revelation = eliminerRole(enVote({}, alea), 'civil');
      assert.equal(joueurRevele(revelation).suite, 'tour-suivant');
      const idElimine = joueurRevele(revelation).id;
      const tour2 = continuerApresRevelation(revelation, alea);
      assert.equal(tour2.etape.phase, 'indices');
      assert.equal(tour2.tour, 2);
      const ordre = ordreDuTour(tour2).map((joueur) => joueur.id);
      assert.equal(ordre.length, 4);
      assert.ok(!ordre.includes(idElimine));
    });

    it('termine la partie quand le dernier intrus est éliminé et rate sa devinette', () => {
      const fin = finCivils();
      assert.deepEqual(fin.etape, { phase: 'fin' });
      assert.equal(fin.partie.vainqueur, 'civils');
    });

    it('termine la partie quand les intrus deviennent aussi nombreux que les civils', () => {
      const alea = mulberry32(12);
      let session = eliminerRole(enVote({ prenoms: prenoms(3) }, alea), 'civil');
      assert.equal(joueurRevele(session).suite, 'fin');
      session = continuerApresRevelation(session, alea);
      assert.equal(session.etape.phase, 'fin');
      assert.equal(session.partie.vainqueur, 'intrus');
    });

    it('passe à la devinette quand le joueur sans mot est éliminé', () => {
      const alea = mulberry32(13);
      const revelation = eliminerRole(enVote({ joueurSansMot: true }, alea), 'sans-mot');
      assert.equal(joueurRevele(revelation).suite, 'devinette');
      const devinette = continuerApresRevelation(revelation, alea);
      const idSansMot = idsDeRole(revelation, 'sans-mot')[0];
      assert.deepEqual(devinette.etape, { phase: 'devinette', joueur: idSansMot });
      assert.deepEqual(devinetteEnCours(devinette), {
        id: idSansMot,
        prenom: revelation.partie.joueurs[idSansMot].prenom,
        motCivil: revelation.partie.paire.motCivil,
        role: 'sans-mot',
        verdict: null,
      });
    });

    it('passe aussi à la devinette quand un intrus est éliminé, même le dernier', () => {
      const alea = mulberry32(13);
      const revelation = eliminerRole(enVote({}, alea), 'intrus');
      assert.equal(joueurRevele(revelation).suite, 'devinette');
      const devinette = continuerApresRevelation(revelation, alea);
      const idIntrus = idsDeRole(revelation, 'intrus')[0];
      assert.deepEqual(devinette.etape, { phase: 'devinette', joueur: idIntrus });
      assert.deepEqual(devinetteEnCours(devinette), {
        id: idIntrus,
        prenom: revelation.partie.joueurs[idIntrus].prenom,
        motCivil: revelation.partie.paire.motCivil,
        role: 'intrus',
        verdict: null,
      });
    });

    it('refuse de continuer ou de lire la révélation hors de cette phase', () => {
      const vote = enVote();
      assert.throws(
        () => continuerApresRevelation(vote, mulberry32(1)),
        erreurSession('PHASE_INCORRECTE'),
      );
      assert.throws(() => joueurRevele(vote), erreurSession('PHASE_INCORRECTE'));
    });
  });

  describe('devinette', () => {
    function enDevinette(alea = mulberry32(14)): SessionIntrus {
      const revelation = eliminerRole(enVote({ joueurSansMot: true }, alea), 'sans-mot');
      return figer(continuerApresRevelation(revelation, alea));
    }

    it('retient la réponse proposée et son verdict, juste comme faux', () => {
      const devinette = enDevinette();
      const motCivil = devinette.partie.paire.motCivil;

      const juste = figer(proposerMot(devinette, `  ${motCivil.toUpperCase()} `));
      assert.deepEqual(juste.etape, {
        phase: 'devinette',
        joueur: devinette.etape.phase === 'devinette' ? devinette.etape.joueur : -1,
        reponse: motCivil.toUpperCase(),
      });
      assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(juste))), true);
      assert.deepEqual(devinetteEnCours(juste).verdict, {
        reponse: motCivil.toUpperCase(),
        juste: true,
      });

      const faux = figer(proposerMot(devinette, 'Cornichon'));
      assert.equal(estSessionIntrus(JSON.parse(JSON.stringify(faux))), true);
      assert.deepEqual(devinetteEnCours(faux).verdict, { reponse: 'Cornichon', juste: false });
    });

    it('ne laisse qu’une seule proposition par devinette', () => {
      const proposee = figer(proposerMot(enDevinette(), 'Cornichon'));
      const seconde = proposerMot(proposee, proposee.partie.paire.motCivil);
      assert.equal(seconde, proposee);
      assert.deepEqual(devinetteEnCours(seconde).verdict, { reponse: 'Cornichon', juste: false });
    });

    it('ignore une proposition vide', () => {
      const devinette = enDevinette();
      assert.equal(proposerMot(devinette, '   '), devinette);
      assert.equal(devinetteEnCours(devinette).verdict, null);
    });

    it('refuse de valider une devinette sans réponse proposée', () => {
      assert.throws(
        () => validerDevinette(enDevinette(), mulberry32(1)),
        erreurSession('REPONSE_MANQUANTE'),
      );
    });

    it('tranche d’après la réponse retenue', () => {
      const devinette = enDevinette();
      const juste = proposerMot(devinette, devinette.partie.paire.motCivil);
      assert.equal(validerDevinette(juste, mulberry32(1)).partie.vainqueur, 'sans-mot');
      const fausse = validerDevinette(proposerMot(devinette, 'Cornichon'), mulberry32(1));
      assert.equal(fausse.etape.phase, 'indices');
    });

    it('fait gagner le joueur sans mot s’il a trouvé le mot des civils', () => {
      const fin = deviner(enDevinette(), true, mulberry32(1));
      assert.deepEqual(fin.etape, { phase: 'fin' });
      assert.equal(fin.partie.vainqueur, 'sans-mot');
    });

    it('lance un nouveau tour en cas d’échec s’il reste un intrus', () => {
      const session = enDevinette();
      const suivante = deviner(session, false, mulberry32(1));
      assert.equal(suivante.etape.phase, 'indices');
      assert.equal(suivante.tour, session.tour + 1);
    });

    it('fait gagner les intrus si l’intrus éliminé a trouvé le mot des civils', () => {
      const alea = mulberry32(15);
      const devinette = continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
      const fin = deviner(devinette, true, mulberry32(1));
      assert.deepEqual(fin.etape, { phase: 'fin' });
      assert.equal(fin.partie.vainqueur, 'intrus');
    });

    it('fait gagner les civils si le dernier intrus éliminé s’est trompé', () => {
      const alea = mulberry32(15);
      const devinette = continuerApresRevelation(eliminerRole(enVote({}, alea), 'intrus'), alea);
      const fin = deviner(devinette, false, mulberry32(1));
      assert.deepEqual(fin.etape, { phase: 'fin' });
      assert.equal(fin.partie.vainqueur, 'civils');
    });

    it('lance un nouveau tour si l’intrus éliminé s’est trompé et qu’il en reste un autre', () => {
      const alea = mulberry32(16);
      const vote = enVote({ prenoms: prenoms(7), nombreIntrus: 2 }, alea);
      const devinette = continuerApresRevelation(eliminerRole(vote, 'intrus'), alea);
      const suivante = deviner(devinette, false, mulberry32(1));
      assert.equal(suivante.etape.phase, 'indices');
      assert.equal(suivante.tour, devinette.tour + 1);
    });

    it('refuse de valider une devinette hors de cette phase', () => {
      assert.throws(
        () => validerDevinette(enVote(), mulberry32(1)),
        erreurSession('PHASE_INCORRECTE'),
      );
      assert.throws(() => proposerMot(enVote(), 'Cornichon'), erreurSession('PHASE_INCORRECTE'));
      assert.throws(() => devinetteEnCours(enVote()), erreurSession('PHASE_INCORRECTE'));
    });
  });

  describe('fin', () => {
    it('donne le vainqueur, les deux mots, le rôle et les points de chaque joueur', () => {
      const fin = finCivils();
      const resultat = resultatDeLaPartie(fin);
      const points = calculerPoints(fin.partie);
      assert.equal(resultat.vainqueur, 'civils');
      assert.equal(resultat.motCivil, fin.partie.paire.motCivil);
      assert.equal(resultat.motIntrus, fin.partie.paire.motIntrus);
      assert.equal(resultat.nombreIntrus, 1);
      assert.deepEqual(
        resultat.joueurs,
        fin.partie.joueurs.map((joueur) => ({
          id: joueur.id,
          prenom: joueur.prenom,
          role: joueur.role,
          elimine: joueur.elimine,
          inseparable: false,
          enqueteur: false,
          points: points[joueur.id].points,
        })),
      );
    });

    it('refuse de donner le résultat avant la fin', () => {
      assert.throws(() => resultatDeLaPartie(enVote()), erreurSession('PHASE_INCORRECTE'));
    });
  });

  describe('rejouer', () => {
    it('relance une distribution avec la même configuration et une nouvelle paire', () => {
      const fin = finCivils();
      const nouvelle = rejouer(fin, DONNEES, mulberry32(15));
      assert.deepEqual(nouvelle.configuration, fin.configuration);
      assert.deepEqual(nouvelle.etape, { phase: 'distribution', joueur: 0, motVu: false });
      assert.equal(nouvelle.tour, 1);
      assert.ok(!fin.pairesJouees.includes(nouvelle.partie.paire.identifiant));
      assert.deepEqual(nouvelle.pairesJouees, [
        ...fin.pairesJouees,
        nouvelle.partie.paire.identifiant,
      ]);
    });

    it('enrichit l’historique à chaque partie jusqu’à épuiser les paires', () => {
      let session = finCivils();
      const alea = mulberry32(16);
      for (let partie = 2; partie <= 3; partie++) {
        session = rejouer(session, DONNEES, alea);
        assert.equal(session.pairesJouees.length, partie);
        session = raterLaDevinette(
          eliminerRole(passerAuVote(distribuerTout(session, alea), horlogeFigee()), 'intrus'),
          alea,
        );
      }
      assert.deepEqual([...session.pairesJouees].sort(), [...IDS_NOEL].sort());
    });

    it('refuse de rejouer avant la fin de la partie', () => {
      assert.throws(
        () => rejouer(enVote(), DONNEES, mulberry32(1)),
        erreurSession('PHASE_INCORRECTE'),
      );
    });
  });

  describe('dindon', () => {
    const AVEC_DINDON = { prenoms: prenoms(6), dindon: true } as const;

    it('garde l’option dans la configuration de la session et attribue un provocateur', () => {
      const session = demarrer(AVEC_DINDON);
      assert.equal(session.configuration.dindon, true);
      assert.equal(idsDeRole(session, 'dindon').length, 1);
    });

    it('signale au seul dindon qu’il est le provocateur, avec le mot des civils', () => {
      pourChaqueGraine((alea) => {
        let session = demarrer(
          { prenoms: prenoms(8), nombreIntrus: 2, joueurSansMot: true, dindon: true },
          alea,
        );
        while (session.etape.phase === 'distribution') {
          const visible = joueurADistribuer(session);
          const joueur = session.partie.joueurs[visible.id];
          assert.equal(visible.dindon, joueur.role === 'dindon');
          if (visible.dindon) {
            assert.equal(visible.mot, session.partie.paire.motCivil);
          }
          session = passerAuJoueurSuivant(voirMot(session), alea);
        }
      });
    });

    it('donne au provocateur la même forme de vue qu’aux autres joueurs', () => {
      const session = demarrer(AVEC_DINDON);
      const idDindon = idsDeRole(session, 'dindon')[0];
      const auTourDe = (joueur: number): SessionIntrus => ({
        ...session,
        etape: { phase: 'distribution', joueur, motVu: false },
      });
      const cles = Object.keys(joueurADistribuer(auTourDe(idDindon))).sort();
      for (const joueur of session.partie.joueurs) {
        assert.deepEqual(Object.keys(joueurADistribuer(auTourDe(joueur.id))).sort(), cles);
      }
    });

    it('révèle le provocateur éliminé puis lance le tour suivant', () => {
      const alea = mulberry32(17);
      const vote = enVote(AVEC_DINDON, alea);
      const idDindon = idsDeRole(vote, 'dindon')[0];
      const revelation = eliminerRole(vote, 'dindon');
      assert.deepEqual(joueurRevele(revelation), {
        id: idDindon,
        prenom: vote.partie.joueurs[idDindon].prenom,
        role: 'dindon',
        inseparable: null,
        suite: 'tour-suivant',
      });
      const tour2 = continuerApresRevelation(revelation, alea);
      assert.equal(tour2.etape.phase, 'indices');
      assert.equal(tour2.tour, 2);
      assert.ok(!ordreDuTour(tour2).some((joueur) => joueur.id === idDindon));
    });

    it('termine la partie si l’élimination du provocateur laisse un seul joueur du camp des civils', () => {
      const alea = mulberry32(18);
      let session = enVote({ prenoms: prenoms(5), dindon: true }, alea);
      session = passerAuVote(
        continuerApresRevelation(eliminerRole(session, 'civil'), alea),
        horlogeFigee(),
      );
      session = passerAuVote(
        continuerApresRevelation(eliminerRole(session, 'civil'), alea),
        horlogeFigee(),
      );
      session = eliminerRole(session, 'dindon');
      assert.equal(joueurRevele(session).suite, 'fin');
      const fin = continuerApresRevelation(session, alea);
      assert.equal(fin.partie.vainqueur, 'intrus');
      const dindon = resultatDeLaPartie(fin).joueurs.find((joueur) => joueur.role === 'dindon');
      assert.equal(dindon?.points, 6);
    });

    it('donne en fin de partie 6 points au provocateur éliminé, 0 à celui resté en jeu', () => {
      const alea = mulberry32(19);
      const vote = enVote(AVEC_DINDON, alea);
      const apresDindon = passerAuVote(
        continuerApresRevelation(eliminerRole(vote, 'dindon'), alea),
        horlogeFigee(),
      );
      const finElimine = raterLaDevinette(eliminerRole(apresDindon, 'intrus'), alea);
      const finEnJeu = raterLaDevinette(eliminerRole(vote, 'intrus'), alea);
      for (const [fin, attendu] of [
        [finElimine, 6],
        [finEnJeu, 0],
      ] as const) {
        const resultat = resultatDeLaPartie(fin);
        assert.equal(resultat.vainqueur, 'civils');
        for (const joueur of resultat.joueurs) {
          assert.equal(
            joueur.points,
            joueur.role === 'dindon' ? attendu : joueur.role === 'civil' ? 2 : 0,
          );
        }
      }
    });

    it('rejoue avec un provocateur', () => {
      const alea = mulberry32(20);
      const fin = raterLaDevinette(eliminerRole(enVote(AVEC_DINDON, alea), 'intrus'), alea);
      const nouvelle = rejouer(fin, DONNEES, alea);
      assert.equal(nouvelle.configuration.dindon, true);
      assert.equal(idsDeRole(nouvelle, 'dindon').length, 1);
    });
  });

  it('ne modifie jamais la session reçue (sessions figées à chaque étape)', () => {
    pourChaqueGraine((alea) => {
      let session = figer(
        demarrerSession(configuration({ joueurSansMot: true }), DONNEES, [], alea),
      );
      let garde = 0;
      while (session.etape.phase !== 'fin' && garde++ < 100) {
        switch (session.etape.phase) {
          case 'distribution':
            session = figer(passerAuJoueurSuivant(figer(voirMot(session)), alea));
            break;
          case 'indices':
            session = figer(passerAuVote(session, horlogeFigee()));
            break;
          case 'vote':
            session = figer(eliminer(session, joueursEnJeu(session)[0].id));
            break;
          case 'revelation':
            session = figer(continuerApresRevelation(session, alea));
            break;
          case 'devinette':
            session = figer(deviner(session, false, alea));
            break;
        }
      }
      assert.equal(session.etape.phase, 'fin');
      assert.doesNotThrow(() => rejouer(session, DONNEES, alea));
    });
  });

  it('joue des parties avec dindon jusqu’au bout sans modifier la session reçue', () => {
    let dindonsElimines = 0;
    pourChaqueGraine((alea) => {
      let session = figer(
        demarrerSession(
          configuration({ prenoms: prenoms(7), joueurSansMot: true, dindon: true }),
          DONNEES,
          [],
          alea,
        ),
      );
      let garde = 0;
      while (session.etape.phase !== 'fin' && garde++ < 100) {
        switch (session.etape.phase) {
          case 'distribution':
            session = figer(passerAuJoueurSuivant(figer(voirMot(session)), alea));
            break;
          case 'indices':
            session = figer(passerAuVote(session, horlogeFigee()));
            break;
          case 'vote': {
            const enJeu = joueursEnJeu(session);
            session = figer(eliminer(session, enJeu[Math.floor(alea() * enJeu.length)].id));
            break;
          }
          case 'revelation':
            if (joueurRevele(session).role === 'dindon') {
              dindonsElimines++;
              assert.notEqual(joueurRevele(session).suite, 'devinette');
            }
            session = figer(continuerApresRevelation(session, alea));
            break;
          case 'devinette':
            session = figer(deviner(session, alea() < 0.5, alea));
            break;
        }
      }
      assert.equal(session.etape.phase, 'fin');
      const dindon = resultatDeLaPartie(session).joueurs.find((joueur) => joueur.role === 'dindon');
      assert.equal(dindon?.points, dindon?.elimine ? 6 : 0);
    });
    assert.ok(dindonsElimines > 50, `seulement ${dindonsElimines} dindons éliminés`);
  });
});

describe('contrainte du tour', () => {
  const AVEC_CONTRAINTE = { contrainteDuTour: true } as const;

  it('n’en tire aucune quand la variante n’est pas choisie', () => {
    const indices = distribuerTout(demarrer());

    assert.equal(indices.etape.phase, 'indices');
    assert.equal(indices.contraintes, undefined);
    assert.equal(contrainteDuTour(indices), null);
  });

  it('n’en tire aucune avant le premier tour d’indices', () => {
    assert.equal(demarrer(AVEC_CONTRAINTE).contraintes, undefined);
  });

  it('en tire une en arrivant aux indices du premier tour', () => {
    pourChaqueGraine((alea) => {
      const indices = distribuerTout(demarrer(AVEC_CONTRAINTE, alea), alea);

      assert.equal(indices.contraintes?.length, 1);
      const contrainte = contrainteDuTour(indices);
      assert.ok(contrainte !== null && CONTRAINTES.includes(contrainte));
      assert.equal(contrainte, indices.contraintes?.[0]);
    });
  });

  it('garde le même ordre de parole qu’une partie sans la variante', () => {
    const sans = distribuerTout(demarrer({}, mulberry32(5)), mulberry32(6));
    const avec = distribuerTout(demarrer(AVEC_CONTRAINTE, mulberry32(5)), mulberry32(6));

    assert.deepEqual(ordreDuTour(avec), ordreDuTour(sans));
  });

  it('en change au tour suivant, après une révélation', () => {
    pourChaqueGraine((alea, graine) => {
      const vote = passerAuVote(
        distribuerTout(demarrer(AVEC_CONTRAINTE, alea), alea),
        horlogeFigee(),
      );
      const civil = vote.partie.joueurs.find((joueur) => joueur.role === 'civil');
      assert.ok(civil);
      const tour2 = continuerApresRevelation(eliminer(vote, civil.id), alea);

      assert.equal(tour2.tour, 2);
      assert.equal(tour2.contraintes?.length, 2);
      assert.equal(contrainteDuTour(tour2), tour2.contraintes?.[1]);
      assert.notEqual(tour2.contraintes?.[1], tour2.contraintes?.[0], `graine ${graine}`);
    });
  });

  it('en change aussi après une devinette ratée', () => {
    const alea = mulberry32(8);
    const vote = passerAuVote(
      distribuerTout(
        demarrer({ ...AVEC_CONTRAINTE, prenoms: prenoms(6), nombreIntrus: 2 }, alea),
        alea,
      ),
      horlogeFigee(),
    );
    const intrus = vote.partie.joueurs.find((joueur) => joueur.role === 'intrus');
    assert.ok(intrus);
    const devinette = continuerApresRevelation(eliminer(vote, intrus.id), alea);
    const tour2 = deviner(devinette, false, alea);

    assert.equal(tour2.etape.phase, 'indices');
    assert.equal(tour2.contraintes?.length, 2);
    assert.notEqual(tour2.contraintes?.[1], tour2.contraintes?.[0]);
  });

  it('repart de zéro quand on rejoue, la variante restant choisie', () => {
    const alea = mulberry32(9);
    const vote = passerAuVote(
      distribuerTout(demarrer(AVEC_CONTRAINTE, alea), alea),
      horlogeFigee(),
    );
    const intrus = vote.partie.joueurs.find((joueur) => joueur.role === 'intrus');
    assert.ok(intrus);
    const fin = deviner(continuerApresRevelation(eliminer(vote, intrus.id), alea), false, alea);
    assert.equal(fin.etape.phase, 'fin');

    const nouvelle = rejouer(fin, DONNEES, alea);

    assert.equal(nouvelle.configuration.contrainteDuTour, true);
    assert.equal(nouvelle.contraintes, undefined);
  });
});

describe('minuteur de discussion', () => {
  const DEBUT = 1_700_000_000_000;

  it('ne garde aucune heure de fin quand la variante n’est pas choisie', () => {
    const vote = enVote({}, mulberry32(3), horlogeFigee(DEBUT));

    assert.deepEqual(vote.etape, { phase: 'vote' });
    assert.equal(finDeLaDiscussion(vote), null);
  });

  it('garde l’heure de fin de la discussion en passant au vote', () => {
    for (const duree of DUREES_MINUTEUR) {
      const vote = enVote({ minuteurDiscussion: duree }, mulberry32(3), horlogeFigee(DEBUT));

      assert.deepEqual(vote.etape, { phase: 'vote', finDiscussion: DEBUT + duree * 60_000 });
      assert.equal(finDeLaDiscussion(vote), DEBUT + duree * 60_000);
    }
  });

  it('ne lit l’heure de fin que pendant le vote', () => {
    const indices = distribuerTout(demarrer({ minuteurDiscussion: 2 }));

    assert.throws(() => finDeLaDiscussion(indices), erreurSession('PHASE_INCORRECTE'));
  });

  it('ne bloque pas le vote, avant comme après la fin de la discussion', () => {
    const vote = enVote({ minuteurDiscussion: 1 }, mulberry32(3), horlogeFigee(DEBUT));

    assert.equal(eliminerRole(vote, 'civil').etape.phase, 'revelation');
  });

  it('relance le minuteur au vote du tour suivant, à partir de la nouvelle heure', () => {
    const alea = mulberry32(12);
    const vote = enVote({ minuteurDiscussion: 2 }, alea, horlogeFigee(DEBUT));
    const tour2 = continuerApresRevelation(eliminerRole(vote, 'civil'), alea);
    const plusTard = DEBUT + 600_000;

    const nouveauVote = passerAuVote(tour2, horlogeFigee(plusTard));

    assert.equal(finDeLaDiscussion(nouveauVote), plusTard + 120_000);
  });

  it('garde le réglage quand on rejoue', () => {
    const alea = mulberry32(9);
    const vote = enVote({ minuteurDiscussion: 3 }, alea, horlogeFigee(DEBUT));
    const fin = raterLaDevinette(eliminerRole(vote, 'intrus'), alea);
    assert.equal(fin.etape.phase, 'fin');

    assert.equal(rejouer(fin, DONNEES, alea).configuration.minuteurDiscussion, 3);
  });
});

describe('session de L’intrus avec les inséparables', () => {
  const AVEC_INSEPARABLES = { prenoms: prenoms(6), inseparables: true } as const;

  const idsDesInseparables = (session: SessionIntrus): number[] =>
    session.partie.joueurs
      .filter((joueur) => joueur.inseparable !== undefined)
      .map((joueur) => joueur.id);

  it('garde l’option dans la configuration de la session et lie deux civils', () => {
    const session = demarrer(AVEC_INSEPARABLES);
    assert.equal(session.configuration.inseparables, true);
    assert.equal(idsDesInseparables(session).length, 2);
  });

  it('donne à chaque inséparable le prénom de l’autre, et rien aux autres joueurs', () => {
    pourChaqueGraine((alea) => {
      let session = demarrer(
        { prenoms: prenoms(8), nombreIntrus: 2, dindon: true, inseparables: true },
        alea,
      );
      while (session.etape.phase === 'distribution') {
        const visible = joueurADistribuer(session);
        const joueur = session.partie.joueurs[visible.id];
        assert.equal(
          visible.inseparable,
          joueur.inseparable === undefined
            ? null
            : session.partie.joueurs[joueur.inseparable].prenom,
        );
        if (visible.inseparable !== null) {
          assert.equal(visible.mot, session.partie.paire.motCivil);
          assert.equal(visible.dindon, false);
        }
        session = passerAuJoueurSuivant(voirMot(session), alea);
      }
    });
  });

  it('donne aux inséparables la même forme de vue qu’aux autres joueurs', () => {
    const session = demarrer(AVEC_INSEPARABLES);
    const auTourDe = (joueur: number): SessionIntrus => ({
      ...session,
      etape: { phase: 'distribution', joueur, motVu: false },
    });
    for (const joueur of session.partie.joueurs) {
      assert.deepEqual(Object.keys(joueurADistribuer(auTourDe(joueur.id))).sort(), [
        'dernier',
        'dindon',
        'enqueteur',
        'id',
        'inseparable',
        'intrus',
        'mot',
        'motVu',
        'prenom',
      ]);
    }
  });

  it('révèle les deux inséparables quand le vote en élimine un, puis lance le tour suivant sans eux', () => {
    pourChaqueGraine((alea) => {
      const vote = enVote(AVEC_INSEPARABLES, alea);
      const [elimine, emporte] = idsDesInseparables(vote);
      const revelation = figer(eliminer(vote, elimine));

      assert.deepEqual(revelation.etape, { phase: 'revelation', joueur: elimine });
      assert.deepEqual(joueurRevele(revelation), {
        id: elimine,
        prenom: vote.partie.joueurs[elimine].prenom,
        role: 'civil',
        inseparable: { id: emporte, prenom: vote.partie.joueurs[emporte].prenom, role: 'civil' },
        suite: 'tour-suivant',
      });
      assert.deepEqual(
        joueursEnJeu(revelation).map((joueur) => joueur.id),
        vote.partie.joueurs
          .map((joueur) => joueur.id)
          .filter((id) => id !== elimine && id !== emporte),
      );

      const tour2 = continuerApresRevelation(revelation, alea);
      assert.equal(tour2.etape.phase, 'indices');
      assert.equal(tour2.tour, 2);
      assert.equal(ordreDuTour(tour2).length, 4);
      assert.ok(!ordreDuTour(tour2).some((joueur) => [elimine, emporte].includes(joueur.id)));
    });
  });

  it('ne révèle aucun inséparable pour un joueur qui n’en a pas', () => {
    const vote = enVote(AVEC_INSEPARABLES);
    assert.equal(joueurRevele(eliminerRole(vote, 'intrus')).inseparable, null);
    const seul = vote.partie.joueurs.find(
      (joueur) => joueur.role === 'civil' && joueur.inseparable === undefined,
    );
    assert.ok(seul);
    assert.equal(joueurRevele(eliminer(vote, seul.id)).inseparable, null);
  });

  it('termine la partie quand la double sortie ne laisse qu’un civil', () => {
    const alea = mulberry32(41);
    let session = enVote(AVEC_INSEPARABLES, alea);
    const [inseparable] = idsDesInseparables(session);
    const seuls = session.partie.joueurs.filter(
      (joueur) => joueur.role === 'civil' && joueur.inseparable === undefined,
    );
    assert.equal(seuls.length, 3);
    for (const civil of seuls.slice(0, 2)) {
      session = passerAuVote(
        continuerApresRevelation(eliminer(session, civil.id), alea),
        horlogeFigee(),
      );
    }
    const revelation = eliminer(session, inseparable);
    assert.equal(joueurRevele(revelation).suite, 'fin');
    const fin = continuerApresRevelation(revelation, alea);
    assert.equal(resultatDeLaPartie(fin).vainqueur, 'intrus');
  });

  it('garde la dernière chance de l’intrus : la devinette revient à l’intrus, pas aux inséparables', () => {
    const alea = mulberry32(42);
    const vote = enVote(AVEC_INSEPARABLES, alea);
    const apresPaire = passerAuVote(
      continuerApresRevelation(eliminer(vote, idsDesInseparables(vote)[0]), alea),
      horlogeFigee(),
    );
    const revelation = eliminerRole(apresPaire, 'intrus');
    assert.equal(joueurRevele(revelation).suite, 'devinette');
    assert.equal(joueurRevele(revelation).inseparable, null);
    const devinette = continuerApresRevelation(revelation, alea);
    assert.equal(devinetteEnCours(devinette).role, 'intrus');
    assert.equal(resultatDeLaPartie(deviner(devinette, false, alea)).vainqueur, 'civils');
  });

  it('dit en fin de partie qui étaient les inséparables, et leur donne les points des civils', () => {
    const alea = mulberry32(43);
    const vote = enVote(AVEC_INSEPARABLES, alea);
    const resultat = resultatDeLaPartie(raterLaDevinette(eliminerRole(vote, 'intrus'), alea));
    const inseparables = resultat.joueurs.filter((joueur) => joueur.inseparable);

    assert.deepEqual(
      inseparables.map((joueur) => joueur.id),
      idsDesInseparables(vote),
    );
    for (const joueur of inseparables) {
      assert.equal(joueur.role, 'civil');
      assert.equal(joueur.points, 2);
    }
  });

  it('ne désigne aucun inséparable en fin de partie sans l’option', () => {
    const alea = mulberry32(43);
    const resultat = resultatDeLaPartie(
      raterLaDevinette(eliminerRole(enVote({}, alea), 'intrus'), alea),
    );
    assert.equal(
      resultat.joueurs.some((joueur) => joueur.inseparable),
      false,
    );
  });

  it('rejoue avec des inséparables tirés de nouveau', () => {
    const alea = mulberry32(44);
    const fin = raterLaDevinette(eliminerRole(enVote(AVEC_INSEPARABLES, alea), 'intrus'), alea);
    const nouvelle = rejouer(fin, DONNEES, alea);
    assert.equal(nouvelle.configuration.inseparables, true);
    assert.equal(idsDesInseparables(nouvelle).length, 2);
  });

  it('joue des parties jusqu’au bout sans modifier la session reçue, les inséparables sortant toujours ensemble', () => {
    let doublesSorties = 0;
    pourChaqueGraine((alea) => {
      let session = figer(
        demarrerSession(
          configuration({
            prenoms: prenoms(8),
            joueurSansMot: true,
            dindon: true,
            inseparables: true,
          }),
          DONNEES,
          [],
          alea,
        ),
      );
      let garde = 0;
      while (session.etape.phase !== 'fin' && garde++ < 100) {
        switch (session.etape.phase) {
          case 'distribution':
            session = figer(passerAuJoueurSuivant(figer(voirMot(session)), alea));
            break;
          case 'indices':
            session = figer(passerAuVote(session, horlogeFigee()));
            break;
          case 'vote': {
            const enJeu = joueursEnJeu(session);
            session = figer(eliminer(session, enJeu[Math.floor(alea() * enJeu.length)].id));
            break;
          }
          case 'revelation': {
            const revele = joueurRevele(session);
            if (revele.inseparable !== null) {
              doublesSorties++;
              assert.notEqual(revele.suite, 'devinette');
              const enJeu = joueursEnJeu(session).map((joueur) => joueur.id);
              assert.ok(!enJeu.includes(revele.id) && !enJeu.includes(revele.inseparable.id));
            }
            session = figer(continuerApresRevelation(session, alea));
            break;
          }
          case 'devinette':
            session = figer(deviner(session, alea() < 0.5, alea));
            break;
        }
      }
      assert.equal(session.etape.phase, 'fin');
      assert.deepEqual(JSON.parse(JSON.stringify(session)), session);
    });
    assert.ok(doublesSorties > 50, `seulement ${doublesSorties} doubles sorties`);
  });
});

describe('double toucher', () => {
  const ARRIVEE = 10_000;
  const alea = mulberry32(31);

  interface Geste {
    readonly nom: string;
    readonly session: SessionIntrus;
    readonly transition: (session: SessionIntrus) => SessionIntrus;
  }

  /** Chaque geste du pouce, depuis l'écran où il se fait, arrivé à l'instant `ARRIVEE`. */
  function gestes(): Geste[] {
    const indices = distribuerTout(demarrer({ contrainteDuTour: true }, mulberry32(3)));
    const revelation = eliminerRole(enVote({}, mulberry32(3)), 'civil');
    const devinette = continuerApresRevelation(
      eliminerRole(enVote({ joueurSansMot: true }, mulberry32(3)), 'sans-mot'),
      alea,
    );
    const { motIntrus } = devinette.partie.paire;
    const depuisChaqueEcran: Geste[] = [
      {
        nom: 'Joueur suivant',
        session: voirMot(demarrer()),
        transition: (session) => passerAuJoueurSuivant(session, alea),
      },
      {
        nom: 'Passer au vote',
        session: indices,
        transition: (session) => passerAuVote(session, horlogeFigee()),
      },
      {
        nom: 'Continuer',
        session: revelation,
        transition: (session) => continuerApresRevelation(session, alea),
      },
      {
        nom: 'la validation de la devinette',
        session: proposerMot(devinette, motIntrus),
        transition: (session) => validerDevinette(session, alea),
      },
    ];
    return depuisChaqueEcran.map((geste) => ({
      ...geste,
      session: figer(arriverSurLEcran(geste.session, horlogeFigee(ARRIVEE))),
    }));
  }

  it('ignore un geste qui arrive moins de 500 ms après l’arrivée de l’écran', () => {
    assert.equal(DELAI_ENTRE_DEUX_TOUCHERS, 500);
    for (const { nom, session, transition } of gestes()) {
      for (const ecart of [0, 1, 250, 499]) {
        assert.equal(
          toucherDuPouce(session, transition, horlogeFigee(ARRIVEE + ecart)),
          session,
          `${nom} à ${ecart} ms`,
        );
      }
    }
  });

  it('applique le geste à 500 ms ou plus, et retient l’arrivée du nouvel écran', () => {
    for (const { nom, session, transition } of gestes()) {
      for (const ecart of [500, 501, 5_000]) {
        const suivante = toucherDuPouce(session, transition, horlogeFigee(ARRIVEE + ecart));
        assert.notEqual(suivante.etape, session.etape, `${nom} à ${ecart} ms`);
        assert.equal(suivante.arriveeEcran, ARRIVEE + ecart, nom);
      }
    }
  });

  it('ne bloque rien sur une session enregistrée sans l’instant d’arrivée, ni quand l’horloge a reculé', () => {
    for (const { nom, session, transition } of gestes()) {
      const ancienne: SessionIntrus = { ...session, arriveeEcran: undefined };
      assert.notEqual(
        toucherDuPouce(figer(ancienne), transition, horlogeFigee(0)).etape,
        session.etape,
        nom,
      );
      assert.notEqual(
        toucherDuPouce(session, transition, horlogeFigee(ARRIVEE - 1)).etape,
        session.etape,
        nom,
      );
    }
  });

  it('dit si un toucher arrive trop tôt, sans changer d’écran : c’est la garde de « Retour à l’accueil »', () => {
    const [{ session }] = gestes();
    assert.equal(toucherTropTot(session, horlogeFigee(ARRIVEE)), true);
    assert.equal(toucherTropTot(session, horlogeFigee(ARRIVEE + 499)), true);
    assert.equal(toucherTropTot(session, horlogeFigee(ARRIVEE + 500)), false);
    assert.equal(toucherTropTot(session, horlogeFigee(ARRIVEE - 1)), false);
    assert.equal(toucherTropTot({ ...session, arriveeEcran: undefined }, horlogeFigee(0)), false);
  });

  it('empêche « Passer aux indices » puis « Passer au vote » d’un même double toucher', () => {
    let distribution = demarrer();
    while (distribution.etape.phase === 'distribution' && distribution.etape.joueur < 4) {
      distribution = passerAuJoueurSuivant(voirMot(distribution), alea);
    }
    const avantIndices = figer(arriverSurLEcran(voirMot(distribution), horlogeFigee(0)));
    const indices = toucherDuPouce(
      avantIndices,
      (session) => passerAuJoueurSuivant(session, alea),
      horlogeFigee(1_000),
    );
    assert.equal(indices.etape.phase, 'indices');
    const second = toucherDuPouce(
      indices,
      (session) => passerAuVote(session, horlogeFigee()),
      horlogeFigee(1_100),
    );
    assert.equal(second, indices);
    const vote = toucherDuPouce(
      indices,
      (session) => passerAuVote(session, horlogeFigee()),
      horlogeFigee(1_500),
    );
    assert.equal(vote.etape.phase, 'vote');
  });

  it('retient l’arrivée de chaque nouvel écran, sans garde pour un geste qui n’est pas du pouce', () => {
    const vote = figer(arriverSurLEcran(enVote(), horlogeFigee(ARRIVEE)));
    const cible = joueursEnJeu(vote)[0].id;
    const revelation = changerDEcran(
      vote,
      (session) => eliminer(session, cible),
      horlogeFigee(ARRIVEE + 1),
    );
    assert.equal(revelation.etape.phase, 'revelation');
    assert.equal(revelation.arriveeEcran, ARRIVEE + 1);
    assert.equal(
      changerDEcran(revelation, (session) => session, horlogeFigee(ARRIVEE + 2)),
      revelation,
    );
  });
});
