import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { accorderCouleurs } from '../../../core/joueurs/couleurs';
import { teinteDuPrenom, type TeinteDuPrenom } from '../../../shared/ui/teintes';
import { figer, pourChaqueGraine, prenoms } from '../domaine/aides-test';
import {
  auVote,
  demarrer,
  fausse,
  jouerJusquALaFin,
  jouerLaManche,
  lireLesRoles,
  repondreAuQuiz,
  voterTous,
} from '../session/aides-test';
import { commencerLeQuiz, joueurSuivant, repondre, voirRole, voter } from '../session/session';
import type { SessionComplice } from '../session/types';
import { vueDeLaPartie as vueAvecLesTeintes, type VuePartie } from './vue-partie';

/** Chacun garde la couleur reçue à son inscription, dans l'ordre des prénoms de test. */
const COULEURS = accorderCouleurs(prenoms(12), []);
const teinteDe: TeinteDuPrenom = (prenom) => teinteDuPrenom(COULEURS, prenom);
const vueDeLaPartie = (session: SessionComplice): VuePartie => vueAvecLesTeintes(session, teinteDe);

/** La même partie, avec un autre complice. */
const avecLeComplice = (session: SessionComplice, complice: number): SessionComplice =>
  figer({ ...session, complice });

/** Toutes les étapes d'une manche avant la révélation, dans l'ordre où elles s'affichent. */
function etapesAvantLaRevelation(session: SessionComplice): SessionComplice[] {
  const etapes: SessionComplice[] = [];
  let courante = session;
  while (courante.etape.phase !== 'revelation') {
    etapes.push(courante);
    const { etape } = courante;
    switch (etape.phase) {
      case 'roles':
        courante = etape.vu ? joueurSuivant(courante) : voirRole(courante);
        break;
      case 'quiz':
        courante =
          etape.question === null
            ? commencerLeQuiz(courante)
            : repondre(courante, (etape.joueur + etape.question) % 3);
        break;
      case 'scores':
        courante = auVote(courante);
        break;
      case 'vote':
        courante = voter(courante, (etape.joueur + 1) % courante.configuration.prenoms.length);
        break;
      default:
        throw new Error(etape.phase);
    }
    courante = figer(courante);
  }
  return etapes;
}

/** Celui qui tient le téléphone à cette étape, `null` quand l'écran est pour toute la table. */
function tenant(session: SessionComplice): number | null {
  const { etape } = session;
  return 'joueur' in etape ? etape.joueur : null;
}

describe('vueDeLaPartie : ce que voit celui qui tient le téléphone', () => {
  it('ne trahit jamais le complice à un autre joueur, ni les réponses des autres, avant la révélation', () => {
    pourChaqueGraine((alea, graine) => {
      const session = demarrer({}, alea);
      for (const etape of etapesAvantLaRevelation(session)) {
        const joueur = tenant(etape);
        // Deux parties identiques, sauf le complice : pour qui n'est complice dans aucune des deux,
        // l'écran est exactement le même.
        for (const complice of [0, 1, 2, 3]) {
          for (const autre of [0, 1, 2, 3]) {
            if (complice === joueur || autre === joueur) {
              continue;
            }
            assert.deepEqual(
              vueDeLaPartie(avecLeComplice(etape, complice)),
              vueDeLaPartie(avecLeComplice(etape, autre)),
              `graine ${graine}, ${JSON.stringify(etape.etape)}`,
            );
          }
        }
      }
    });
  });

  it('donne le nombre de questions de la manche dès le passage du téléphone', () => {
    for (const [nombre, total] of [
      [4, 5],
      [7, 3],
    ]) {
      const vue = vueDeLaPartie(lireLesRoles(demarrer({ prenoms: prenoms(nombre) })));
      assert.equal(vue.phase, 'quiz');
      assert.equal(vue.phase === 'quiz' && vue.question === null && vue.total, total);
    }
  });

  it('ne montre pas les réponses déjà données par les autres pendant le quiz', () => {
    const passage = lireLesRoles(demarrer());
    // Alice a répondu juste partout, ou faux partout : l'écran de Bruno ne change pas.
    const apres = (juste: boolean): SessionComplice => {
      let session = figer(commencerLeQuiz(passage));
      for (const question of session.questions) {
        session = figer(repondre(session, juste ? question.bonne : fausse(question)));
      }
      return session;
    };
    const juste = apres(true);
    const faux = apres(false);
    assert.equal(juste.etape.phase, 'quiz');
    assert.deepEqual(vueDeLaPartie(juste), vueDeLaPartie(faux));
    assert.deepEqual(
      vueDeLaPartie(figer(commencerLeQuiz(juste))),
      vueDeLaPartie(figer(commencerLeQuiz(faux))),
    );
  });

  it('ne montre pas les votes déjà faits par les autres', () => {
    const vote = auVote();
    const bruno = (alice: number): VuePartie => vueDeLaPartie(figer(voter(vote, alice)));
    assert.deepEqual(bruno(2), bruno(3));
  });

  it('ne contient la bonne réponse que pour le complice, pendant le quiz', () => {
    pourChaqueGraine((alea) => {
      for (const etape of etapesAvantLaRevelation(demarrer({}, alea))) {
        const vue = vueDeLaPartie(etape);
        if (vue.phase !== 'quiz' || vue.question === null) {
          continue;
        }
        const complice = vue.joueur.id === etape.complice;
        const question = etape.questions[vue.question.rang];
        assert.equal(vue.question.bonne, complice ? question.bonne : null);
        if (!complice) {
          assert.ok(!JSON.stringify(vue).includes('"bonne":0'));
          assert.ok(!JSON.stringify(vue).includes('"bonne":1'));
          assert.ok(!JSON.stringify(vue).includes('"bonne":2'));
        }
      }
    });
  });

  it('ne dit son rôle qu’à celui qui tient le téléphone, et seulement le sien', () => {
    let session = demarrer();
    while (session.etape.phase === 'roles') {
      const vue = vueDeLaPartie(session);
      assert.equal(vue.phase, 'roles');
      if (vue.phase === 'roles') {
        assert.equal(vue.joueur.complice, vue.joueur.id === session.complice);
        const autres = session.configuration.prenoms.filter((_, id) => id !== vue.joueur.id);
        for (const prenom of autres) {
          assert.ok(!JSON.stringify(vue).includes(prenom), prenom);
        }
      }
      session = figer(joueurSuivant(figer(voirRole(session))));
    }
  });

  it('montre les scores de chacun à toute la table, avec les bonnes réponses', () => {
    const scores = repondreAuQuiz(lireLesRoles(), (joueur, rang, question) =>
      rang < joueur ? fausse(question) : question.bonne,
    );
    const vue = vueDeLaPartie(scores);

    assert.equal(vue.phase, 'scores');
    if (vue.phase === 'scores') {
      assert.deepEqual(
        vue.joueurs.map(({ prenom, bonnesReponses }) => [prenom, bonnesReponses]),
        [
          ['Alice', 5],
          ['Bruno', 4],
          ['Chloé', 3],
          ['David', 2],
        ],
      );
      assert.equal(vue.total, 5);
      assert.deepEqual(
        vue.corrige,
        scores.questions.map(({ question, choix, bonne }) => ({ question, reponse: choix[bonne] })),
      );
    }
  });

  it('propose au votant tous les autres joueurs, avec leur score', () => {
    const vue = vueDeLaPartie(figer(voter(auVote(), 2)));

    assert.equal(vue.phase, 'vote');
    if (vue.phase === 'vote') {
      assert.equal(vue.votant.prenom, 'Bruno');
      assert.deepEqual(
        vue.suspects.map((suspect) => suspect.prenom),
        ['Alice', 'Chloé', 'David'],
      );
      assert.ok(vue.suspects.every((suspect) => suspect.bonnesReponses === 5));
    }
  });

  it('dévoile tout à la révélation : complice, votes et points de chacun', () => {
    const session = figer({ ...lireLesRoles(), complice: 2 });
    const revelation = voterTous(auVote(repondreAuQuiz(session)), (j) => [2, 3, 0, 2][j]);
    const vue = vueDeLaPartie(revelation);

    assert.equal(vue.phase, 'revelation');
    if (vue.phase === 'revelation') {
      assert.equal(vue.complice.prenom, 'Chloé');
      assert.equal(vue.demasque, true);
      assert.deepEqual(
        vue.joueurs.map(({ prenom, suspect, points }) => [prenom, suspect.prenom, points]),
        [
          ['Alice', 'Chloé', 7],
          ['Bruno', 'David', 5],
          ['Chloé', 'Alice', 5],
          ['David', 'Chloé', 7],
        ],
      );
    }
  });

  it('range la fin de partie du plus de points au moins, puis dans l’ordre de la tablée', () => {
    const vue = vueDeLaPartie(jouerJusquALaFin());

    assert.equal(vue.phase, 'fin');
    if (vue.phase === 'fin') {
      const points = vue.joueurs.map((joueur) => joueur.points);
      assert.deepEqual(
        points,
        [...points].sort((a, b) => b - a),
      );
      const meilleur = points[0];
      assert.deepEqual(
        vue.gagnants,
        vue.joueurs
          .filter((joueur) => joueur.points === meilleur)
          .sort((a, b) => a.id - b.id)
          .map((joueur) => joueur.prenom),
      );
    }
  });

  it('donne à chaque joueur sa teinte, la même à chaque écran', () => {
    const vue = vueDeLaPartie(jouerLaManche());
    assert.equal(vue.phase, 'revelation');
    if (vue.phase === 'revelation') {
      assert.deepEqual(
        vue.joueurs.map((joueur) => joueur.teinte),
        ['or', 'griotte', 'sapin', 'givre'],
      );
    }
  });

  it('donne à chacun la teinte de son prénom, et non de sa place dans la partie', () => {
    const sansBruno = ['Alice', 'Chloé', 'David', 'Emma'];
    const vue = vueDeLaPartie(jouerLaManche(demarrer({ prenoms: sansBruno })));
    assert.equal(vue.phase, 'revelation');
    assert.deepEqual(vue.phase === 'revelation' && vue.joueurs.map((joueur) => joueur.teinte), [
      'or',
      'sapin',
      'givre',
      'cuivre',
    ]);
  });
});
