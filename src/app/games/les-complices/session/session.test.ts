import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { configuration, erreurDeCode, pourChaqueGraine } from '../domaine/aides-test';
import {
  demarrer,
  demarrerAncienne,
  EMMA,
  FAUSSE,
  jouer,
  JUSTE,
  lireLesCartes,
  LIEUX,
  LISTE_DE_QUESTIONS,
  NEUF,
  passerAuDebat,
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

const LISTES = { alibis: LIEUX, questions: LISTE_DE_QUESTIONS };

describe('le début d’une partie des Complices', () => {
  it('tire deux complices, leurs alibis, trois consignes et qui répond en premier', () => {
    pourChaqueGraine((alea) => {
      const session = demarrerSession(configuration(), LISTES, NEUF, alea);
      const [un, deux] = session.complices;
      assert.equal(session.alibis[un], session.alibis[deux]);
      assert.equal(new Set(session.alibis).size, 4);
      assert.equal(session.questions.length, 3);
      assert.equal(new Set(session.questions).size, 3);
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
      { alibis: ['au casino', 'au zoo'], questions: [LISTE_DE_QUESTIONS[0]] },
      Math.random,
    );
    assert.equal(session.alibis.includes('au casino'), false);
    assert.equal(session.alibis.includes('au zoo'), false);
    assert.equal(session.questions.includes(LISTE_DE_QUESTIONS[0]), false);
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
  it('enchaîne trois consignes, le débat, puis le vote', () => {
    const deuxieme = passerALaSuite(lireLesCartes());
    assert.deepEqual(deuxieme.etape, { phase: 'question', numero: 1 });
    const troisieme = passerALaSuite(deuxieme);
    assert.deepEqual(troisieme.etape, { phase: 'question', numero: 2 });
    const debat = passerALaSuite(troisieme);
    assert.deepEqual(debat.etape, { phase: 'debat' });
    assert.deepEqual(passerALaSuite(debat).etape, { phase: 'vote', joueur: 0 });
  });

  it('mène au débat après la seconde question dans une partie d’avant les consignes', () => {
    const seconde = passerALaSuite(lireLesCartes(demarrerAncienne()));
    assert.deepEqual(seconde.etape, { phase: 'question', numero: 1 });
    assert.deepEqual(passerALaSuite(seconde).etape, { phase: 'debat' });
  });

  it('laisse relire une carte, puis revient où l’on en était', () => {
    for (const depart of [lireLesCartes(), passerAuDebat()]) {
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
