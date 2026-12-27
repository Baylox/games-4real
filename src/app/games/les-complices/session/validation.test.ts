import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  demarrer,
  ancienDebat,
  demarrerAncienne,
  FAUSSE,
  jouer,
  JUSTE,
  lireLesCartes,
  passerAuDebat,
  passerAuPremierDebat,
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
      passerAuPremierDebat(),
      relireUneCarte(passerAuPremierDebat()),
      passerALaSuite(passerAuPremierDebat()),
      passerAuDebat(),
      ancienDebat(),
      relireUneCarte(question),
      relecture,
      choisirLaCarteARelire(relecture, 3),
      passerAuVote(),
      voter(passerAuVote(), JUSTE),
      toutLeMondeVote(VOTES),
      jouer(VOTES),
      { ...demarrer(), configuration: { ...demarrer().configuration, avecAlibisFamille: true } },
      { ...jouer(VOTES), configuration: { ...demarrer().configuration, avecAlibisFamille: false } },
    ]) {
      assert.equal(estSessionComplices(relire(session)), true, JSON.stringify(session.etape));
    }
  });

  it('relit une partie d’avant les consignes, à deux questions, jusqu’au débat', () => {
    const ancienne = demarrerAncienne();
    const premiere = lireLesCartes(ancienne);
    for (const session of [ancienne, premiere, passerALaSuite(premiere), passerAuDebat(ancienne)]) {
      assert.equal(estSessionComplices(relire(session)), true, JSON.stringify(session.etape));
    }
    const trop = { ...ancienne, etape: { phase: 'question', numero: 2 } };
    assert.equal(estSessionComplices(relire(trop)), false);
    const sansTroisiemeMot = { ...ancienne, etape: { phase: 'debat', resteUnMot: true } };
    assert.equal(estSessionComplices(relire(sansTroisiemeMot)), false);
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
    const unVote = [JUSTE, null, null, null, null];
    const abimees: unknown[] = [
      { ...debut, version: 99 },
      { ...debut, configuration: { prenoms: ['Alice'] } },
      { ...debut, configuration: { ...debut.configuration, avecAlibisFamille: 'oui' } },
      { ...debut, configuration: { ...debut.configuration, avecAlibisFamille: null } },
      { ...debut, complices: [1] },
      { ...debut, complices: [1, 1] },
      { ...debut, complices: [1, 9] },
      { ...debut, alibis: ['au zoo'] },
      { ...debut, alibis: [1, 2, 3, 4, 5] },
      { ...debut, alibis: ['au zoo', 'au casino', 'au bowling', 'dans un phare', 'à la gare'] },
      { ...debut, questions: ['une seule'] },
      { ...debut, questions: ['a', 'b', 'c', 'd'], premiers: [0, 1, 2, 3] },
      { ...debut, premiers: [0, 1] },
      { ...debut, premiers: [0, 1, 9] },
      { ...debut, votes: [null] },
      { ...debut, etape: { phase: 'cartes', joueur: 5, vu: false } },
      { ...debut, etape: { phase: 'cartes', joueur: 0 } },
      { ...debut, etape: { phase: 'question', numero: 3 } },
      { ...debut, etape: { phase: 'relecture', retour: { phase: 'fin' }, joueur: null } },
      { ...debut, etape: { phase: 'relecture', retour: { phase: 'debat' }, joueur: 8 } },
      { ...debut, etape: { phase: 'debat', resteUnMot: 'oui' } },
      { ...debut, etape: { phase: 'fin' } },
      { ...debut, etape: { phase: 'autre' } },
      { ...vote, votes: [[1, 1], null, null, null, null], etape: { phase: 'vote', joueur: 1 } },
      { ...vote, etape: { phase: 'vote', joueur: 2 } },
      { ...vote, etape: { phase: 'depouillement' } },
      { ...voirLaCarte(debut), votes: unVote },
      { ...lireLesCartes(), votes: unVote },
      { ...passerAuDebat(), votes: unVote },
      { ...relireUneCarte(passerAuDebat()), votes: unVote },
    ];
    for (const abimee of abimees) {
      assert.equal(estSessionComplices(relire(abimee)), false, JSON.stringify(abimee));
    }
  });
});
