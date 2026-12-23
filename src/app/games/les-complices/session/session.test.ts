import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, pourChaqueGraine } from '../domaine/aides-test';
import {
  demarrer,
  ancienDebat,
  demarrerAncienne,
  EMMA,
  FAUSSE,
  jouer,
  JUSTE,
  lireLesCartes,
  LISTE_DE_QUESTIONS,
  LISTE_DE_RELANCES,
  LISTES,
  NEUF,
  passerAuDebat,
  passerAuPremierDebat,
  passerAuVote,
  toutLeMondeVote,
} from './aides-test';
import {
  choisirLaCarteARelire,
  demarrerSession,
  passerALaSuite,
  passerLaCarte,
  rejouer,
  relireUneCarte,
  reprendreLaDiscussion,
  reveler,
  voirLaCarte,
  voter,
} from './session';

describe('le début d’une partie des Complices', () => {
  it('tire deux complices, leurs alibis, trois consignes et qui répond en premier', () => {
    pourChaqueGraine((alea) => {
      const session = demarrerSession(configuration(), LISTES, NEUF, alea);
      const [un, deux] = session.complices;
      assert.equal(session.alibis[un], session.alibis[deux]);
      assert.equal(new Set(session.alibis).size, 4);
      assert.equal(session.questions.length, 3);
      assert.equal(new Set(session.questions).size, 3);
      assert.ok(session.questions.slice(0, 2).every((q) => LISTE_DE_QUESTIONS.includes(q)));
      assert.ok(LISTE_DE_RELANCES.includes(session.questions[2]));
      assert.equal(new Set(session.premiers).size, 3);
      assert.ok(session.premiers.every((joueur) => joueur >= 0 && joueur < 5));
      assert.deepEqual(session.votes, [null, null, null, null, null]);
      assert.deepEqual(session.etape, { phase: 'cartes', joueur: 0, vu: false });
    });
  });

  it('évite les alibis et les questions déjà passés sur l’appareil', () => {
    const session = demarrerSession(
      configuration(),
      LISTES,
      {
        alibis: ['au casino', 'au zoo'],
        questions: [LISTE_DE_QUESTIONS[0]],
        relances: [LISTE_DE_RELANCES[0]],
      },
      Math.random,
    );
    assert.equal(session.alibis.includes('au casino'), false);
    assert.equal(session.alibis.includes('au zoo'), false);
    assert.equal(session.questions.includes(LISTE_DE_QUESTIONS[0]), false);
    assert.equal(session.questions[2], LISTE_DE_RELANCES[1]);
  });
});

describe('les cartes', () => {
  it('se passent une à une, chacune lue avant d’être passée', () => {
    const debut = demarrer();
    assert.throws(() => passerLaCarte(debut), erreurDeCode('CARTE_PAS_VUE'));
    const lue = voirLaCarte(debut);
    assert.equal(voirLaCarte(lue), lue);
    assert.deepEqual(passerLaCarte(lue).etape, { phase: 'cartes', joueur: 1, vu: false });
  });

  it('mènent à la première consigne', () => {
    assert.deepEqual(lireLesCartes().etape, { phase: 'question', numero: 0 });
  });
});

describe('l’interrogatoire', () => {
  it('enchaîne deux mots, une discussion, le dernier mot, une discussion, puis le vote', () => {
    const etapes = [lireLesCartes()];
    while (etapes[etapes.length - 1].etape.phase !== 'vote') {
      etapes.push(passerALaSuite(etapes[etapes.length - 1]));
    }
    assert.deepEqual(
      etapes.map(({ etape }) => etape),
      [
        { phase: 'question', numero: 0 },
        { phase: 'question', numero: 1 },
        { phase: 'debat', resteUnMot: true },
        { phase: 'question', numero: 2 },
        { phase: 'debat' },
        { phase: 'vote', joueur: 0 },
      ],
    );
  });

  it('mène au vote une partie enregistrée au débat, dans l’ancien ordre', () => {
    assert.deepEqual(passerALaSuite(ancienDebat()).etape, { phase: 'vote', joueur: 0 });
  });

  it('mène au débat après la seconde question dans une partie d’avant les consignes', () => {
    const seconde = passerALaSuite(lireLesCartes(demarrerAncienne()));
    assert.deepEqual(seconde.etape, { phase: 'question', numero: 1 });
    assert.deepEqual(passerALaSuite(seconde).etape, { phase: 'debat' });
  });

  it('laisse relire une carte, puis revient où l’on en était', () => {
    for (const depart of [lireLesCartes(), passerAuPremierDebat(), passerAuDebat()]) {
      const choix = relireUneCarte(depart);
      assert.deepEqual(choix.etape, { phase: 'relecture', retour: depart.etape, joueur: null });
      const carte = choisirLaCarteARelire(choix, EMMA);
      assert.deepEqual(carte.etape, { phase: 'relecture', retour: depart.etape, joueur: EMMA });
      assert.deepEqual(reprendreLaDiscussion(carte).etape, depart.etape);
      assert.deepEqual(reprendreLaDiscussion(choix).etape, depart.etape);
      assert.throws(() => choisirLaCarteARelire(choix, 9), erreurDeCode('CHOIX_INVALIDE'));
    }
  });
});

describe('le vote', () => {
  it('note deux prénoms par joueur, dans l’ordre de la tablée', () => {
    const suivant = voter(passerAuVote(), [EMMA, 1]);
    assert.deepEqual(suivant.votes, [[1, EMMA], null, null, null, null]);
    assert.deepEqual(suivant.etape, { phase: 'vote', joueur: 1 });
  });

  it('refuse deux fois le même prénom, ou un joueur inconnu', () => {
    for (const vote of [
      [2, 2],
      [0, 7],
      [-1, 2],
    ] as const) {
      assert.throws(() => voter(passerAuVote(), vote), erreurDeCode('CHOIX_INVALIDE'));
    }
  });

  it('accepte de se toucher soi-même : l’écran ne dit jamais qui peut le faire', () => {
    assert.doesNotThrow(() => voter(passerAuVote(), [0, 1]));
  });

  it('s’arrête avant la révélation, pour que toute la table regarde', () => {
    const votes = [FAUSSE, JUSTE, FAUSSE, FAUSSE, JUSTE];
    assert.deepEqual(toutLeMondeVote(votes).etape, { phase: 'depouillement' });
    assert.deepEqual(reveler(toutLeMondeVote(votes)).etape, { phase: 'fin' });
  });
});

describe('après la fin', () => {
  it('« Rejouer » repart avec les mêmes joueurs et une nouvelle donne', () => {
    const fin = jouer([FAUSSE, JUSTE, FAUSSE, FAUSSE, JUSTE]);
    const suivante = rejouer(fin, LISTES, NEUF, () => 0.1);
    assert.deepEqual(suivante.configuration, fin.configuration);
    assert.deepEqual(suivante.etape, { phase: 'cartes', joueur: 0, vu: false });
  });

  it('aucun geste d’une autre étape n’est accepté', () => {
    const debut = demarrer();
    for (const geste of [passerALaSuite, relireUneCarte, reprendreLaDiscussion, reveler]) {
      assert.throws(() => geste(debut), erreurDeCode('PHASE_INCORRECTE'));
    }
    assert.throws(() => voter(debut, JUSTE), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => voirLaCarte(lireLesCartes()), erreurDeCode('PHASE_INCORRECTE'));
    assert.throws(() => rejouer(debut, LISTES, NEUF, () => 0), erreurDeCode('PHASE_INCORRECTE'));
  });
});
