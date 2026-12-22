import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PRENOMS } from '../domaine/aides-test';
import {
  auDebat,
  demarrer,
  essayer,
  jouerJusquALaFin,
  jouerLaManche,
  jouerLesEssais,
  lireLesRoles,
} from '../session/aides-test';
import {
  annoncer,
  arreter,
  cEstMoi,
  continuer,
  partir,
  passerAuVote,
  passerLeTelephone,
  voirEcart,
} from '../session/session';
import type { SessionGrain } from '../session/types';
import { vueDeLaPartie, type VuePartie } from './vue-partie';

const vue = (session: SessionGrain): VuePartie => vueDeLaPartie(session, () => 'or');

function vueDe<P extends VuePartie['phase']>(
  session: SessionGrain,
  phase: P,
): Extract<VuePartie, { phase: P }> {
  const rendue = vue(session);
  assert.equal(rendue.phase, phase);
  return rendue as Extract<VuePartie, { phase: P }>;
}

const joueur = (id: number) => ({ id, prenom: PRENOMS[id], teinte: 'or' });

const ECARTS = [1, 1, 6, 2, 2];
const liste = jouerLesEssais(lireLesRoles(), ECARTS);

describe('ce que l’écran sait avant la fin', () => {
  it('ne dépend du saboteur que pour celui qui lit son rôle', () => {
    const parcours = (saboteur: number): VuePartie[] => {
      const roles = lireLesRoles(demarrer(saboteur));
      const chrono = partir(cEstMoi(roles), 0);
      const manche = jouerLaManche(roles, ECARTS, [1, 1, 1, 2, 2]);
      const debat = auDebat(roles);
      return [
        roles,
        cEstMoi(roles),
        chrono,
        arreter(chrono, 9_000),
        essayer(roles, 6),
        jouerLesEssais(roles, ECARTS),
        manche,
        debat,
        passerAuVote(debat),
      ].map(vue);
    };
    // Les questions, seul autre tirage, sont mises à part : le hasard des tests est fixe.
    const sansQuestions = (vues: VuePartie[]): unknown =>
      vues.map((rendue) => (rendue.phase === 'passage' ? { ...rendue, question: '' } : rendue));

    assert.deepEqual(sansQuestions(parcours(0)), sansQuestions(parcours(2)));
  });

  it('donne à chacun son rôle, et le sien seulement', () => {
    const premier = vueDe(demarrer(0), 'roles');
    assert.deepEqual(premier.joueur, joueur(0));
    assert.equal(premier.sabote, true);
    assert.equal(vueDe(demarrer(2), 'roles').sabote, false);
  });

  it('ne garde aucun écart à l’écran quand le téléphone passe au suivant', () => {
    const suivant = passerLeTelephone(voirEcart(essayer(lireLesRoles(), 6)));

    assert.deepEqual(vue(suivant), {
      phase: 'passage',
      manche: 1,
      cible: 8,
      joueur: joueur(1),
      question: suivant.questions[1],
    });
  });

  it('ne dit rien du temps pendant l’essai, ni avant ni après « Stop »', () => {
    const chrono = partir(cEstMoi(lireLesRoles()), 0);

    assert.deepEqual(vue(chrono), {
      phase: 'chrono',
      manche: 1,
      cible: 8,
      joueur: joueur(0),
      arrete: false,
    });
    assert.deepEqual(vue(arreter(chrono, 2_000)), { ...vue(chrono), arrete: true });
  });
});

describe('la question à lire', () => {
  it('change à chaque essai de la partie', () => {
    const manche2 = continuer(jouerLaManche(lireLesRoles(), ECARTS));

    assert.equal(vueDe(manche2, 'passage').question, manche2.questions[5]);
    assert.equal(vueDe(manche2, 'passage').cible, 12);
  });
});

describe('les annonces', () => {
  it('montrent la liste sans prénom, puis ce que chacun a dit', () => {
    const debut = vueDe(liste, 'annonces');
    assert.deepEqual(debut.lignes, [
      { ecart: 1, nombre: 2, joueurs: [] },
      { ecart: 2, nombre: 2, joueurs: [] },
      { ecart: 6, nombre: 1, joueurs: [] },
    ]);
    assert.deepEqual(debut.joueur, joueur(0));
    assert.equal(debut.corrigeable, false);

    const une = vueDe(annoncer(liste, 2), 'annonces');
    assert.deepEqual(une.lignes[1].joueurs, [joueur(0)]);
    assert.deepEqual(une.joueur, joueur(1));
    assert.equal(une.corrigeable, true);
  });

  it('n’attendent plus personne une fois toutes données', () => {
    const toutes = [1, 1, 1, 2, 2].reduce((session, ecart) => annoncer(session, ecart), liste);

    assert.equal(vueDe(toutes, 'annonces').joueur, null);
  });
});

describe('le bilan', () => {
  it('compare la liste et les annonces', () => {
    const bilan = vueDe(jouerLaManche(lireLesRoles(), ECARTS, [1, 1, 1, 2, 2]), 'bilan');

    assert.deepEqual(bilan.manche, {
      numero: 1,
      cible: 8,
      propre: false,
      grains: 1,
      lignes: [
        { ecart: 1, nombre: 2, joueurs: [joueur(0), joueur(1), joueur(2)] },
        { ecart: 2, nombre: 2, joueurs: [joueur(3), joueur(4)] },
        { ecart: 6, nombre: 1, joueurs: [] },
      ],
    });
    assert.equal(bilan.suite, 'manche');
  });

  it('dit ce qui suit : une manche, le débat ou la fin', () => {
    const propre = jouerLaManche(lireLesRoles(), [0, 0, 0, 0, 0]);
    assert.equal(vueDe(propre, 'bilan').suite, 'manche');
    assert.equal(vueDe(propre, 'bilan').manche.propre, true);
    assert.equal(vueDe(jouerLaManche(continuer(propre), [0, 0, 0, 0, 0]), 'bilan').suite, 'fin');

    const deux = jouerLaManche(continuer(jouerLaManche(lireLesRoles(), ECARTS)), ECARTS);
    assert.equal(vueDe(jouerLaManche(continuer(deux), ECARTS), 'bilan').suite, 'debat');
  });
});

describe('le débat et le vote', () => {
  it('rappellent les trois manches', () => {
    const debat = vueDe(auDebat(), 'debat');

    assert.deepEqual(
      debat.manches.map(({ numero, cible, grains }) => [numero, cible, grains]),
      [
        [1, 8, 1],
        [2, 12, 1],
        [3, 16, 1],
      ],
    );
  });

  it('proposent tous les autres joueurs', () => {
    const vote = vueDe(passerAuVote(auDebat()), 'vote');

    assert.deepEqual(vote.votant, joueur(0));
    assert.deepEqual(vote.suspects, [1, 2, 3, 4].map(joueur));
  });
});

describe('la fin', () => {
  it('dévoile le saboteur, les voix et les vrais écarts', () => {
    const fin = vueDe(jouerJusquALaFin(), 'fin');

    assert.equal(fin.issue, 'echappe');
    assert.deepEqual(fin.saboteur, joueur(2));
    assert.equal(fin.grains, 2);
    assert.deepEqual(
      fin.joueurs.map(({ voix }) => voix),
      [0, 3, 2, 0, 0],
    );
    assert.deepEqual(fin.joueurs[2].essais, [
      { ecart: 6, annonce: 1 },
      { ecart: 1, annonce: 1 },
      { ecart: 6, annonce: 1 },
    ]);
  });

  it('n’a pas de voix quand la table gagne sans voter', () => {
    const zeros = [0, 0, 0, 0, 0];
    const deux = jouerLaManche(continuer(jouerLaManche(lireLesRoles(), zeros)), zeros);
    const fin = vueDe(continuer(deux), 'fin');

    assert.equal(fin.issue, 'propre');
    assert.equal(fin.aVote, false);
    assert.deepEqual(fin.joueurs[0].essais, [
      { ecart: 0, annonce: null },
      { ecart: 0, annonce: null },
    ]);
  });
});
