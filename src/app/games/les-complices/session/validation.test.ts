import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  demarrer,
  FAUSSE,
  jouer,
  JUSTE,
  lireLesCartes,
  passerAuDebat,
  passerAuVote,
  toutLeMondeVote,
} from './aides-test';
import {
  choisirLaCarteARelire,
  passerALaSuite,
  relireUneCarte,
  voirLaCarte,
  voter,
} from './session';
import { estSessionComplices } from './validation';

const relire = (session: unknown): unknown => JSON.parse(JSON.stringify(session));
const VOTES = [FAUSSE, JUSTE, FAUSSE, FAUSSE, JUSTE];

describe('estSessionComplices', () => {
  it('relit telle quelle une partie enregistrée, à chaque étape', () => {
    const question = lireLesCartes();
    const relecture = relireUneCarte(passerAuDebat());
    for (const session of [
      demarrer(),
      voirLaCarte(demarrer()),
      question,
      passerALaSuite(question),
      passerAuDebat(),
      relireUneCarte(question),
      relecture,
      choisirLaCarteARelire(relecture, 3),
      passerAuVote(),
      voter(passerAuVote(), JUSTE),
      toutLeMondeVote(VOTES),
      jouer(VOTES),
    ]) {
      assert.equal(estSessionComplices(relire(session)), true, JSON.stringify(session.etape));
    }
  });

  it('refuse ce qui n’est pas une partie, comme une partie de l’ancien quiz', () => {
    for (const valeur of [
      null,
      'vote',
      [],
      {},
      { version: 1 },
      { version: 1, configuration: { prenoms: ['A', 'B', 'C', 'D'] }, etape: { phase: 'quiz' } },
    ]) {
      assert.equal(estSessionComplices(valeur), false);
    }
  });

  it('refuse une partie abîmée', () => {
    const debut = demarrer();
    const vote = passerAuVote();
    const abimees: unknown[] = [
      { ...debut, version: 99 },
      { ...debut, configuration: { prenoms: ['Alice'] } },
      { ...debut, complices: [1] },
      { ...debut, complices: [1, 1] },
      { ...debut, complices: [1, 9] },
      { ...debut, alibis: ['au zoo'] },
      { ...debut, alibis: [1, 2, 3, 4, 5] },
      { ...debut, questions: ['une seule'] },
      { ...debut, premiers: [0, 9] },
      { ...debut, votes: [null] },
      { ...debut, etape: { phase: 'cartes', joueur: 5, vu: false } },
      { ...debut, etape: { phase: 'cartes', joueur: 0 } },
      { ...debut, etape: { phase: 'question', numero: 2 } },
      { ...debut, etape: { phase: 'relecture', retour: { phase: 'fin' }, joueur: null } },
      { ...debut, etape: { phase: 'relecture', retour: { phase: 'debat' }, joueur: 8 } },
      { ...debut, etape: { phase: 'fin' } },
      { ...debut, etape: { phase: 'autre' } },
      { ...vote, votes: [[1, 1], null, null, null, null], etape: { phase: 'vote', joueur: 1 } },
      { ...vote, etape: { phase: 'vote', joueur: 2 } },
      { ...vote, etape: { phase: 'depouillement' } },
    ];
    for (const abimee of abimees) {
      assert.equal(estSessionComplices(relire(abimee)), false, JSON.stringify(abimee));
    }
  });
});
