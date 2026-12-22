import { configuration, figer } from '../domaine/aides-test';
import type { Paire } from '../domaine/types';
import {
  demarrerSession,
  passerALaSuite,
  passerLaCarte,
  reveler,
  voirLaCarte,
  voter,
} from './session';
import type { SessionComplices } from './types';

export const LIEUX: readonly string[] = [
  'au casino',
  'au zoo',
  'au bowling',
  'dans un phare',
  'à la patinoire',
  'en prison',
];
export const LISTE_DE_QUESTIONS: readonly string[] = [
  'Qu’est-ce qui sentait fort\u00a0?',
  'Qui commandait là-bas\u00a0?',
  'Qu’est-ce qui brillait\u00a0?',
];

/** Bruno (1) et Emma (4) sont les complices de toutes les parties de test. */
export const BRUNO = 1;
export const EMMA = 4;
export const JUSTE: Paire = [BRUNO, EMMA];
export const FAUSSE: Paire = [2, 3];

export const NEUF = { alibis: [], questions: [] } as const;

/** Une partie à cinq, au tout début, dont on connaît les complices et les alibis. */
export function demarrer(): SessionComplices {
  const session = demarrerSession(
    configuration(),
    { alibis: LIEUX, questions: LISTE_DE_QUESTIONS },
    NEUF,
    () => 0.4,
  );
  return figer({
    ...session,
    complices: JUSTE,
    alibis: ['au zoo', 'au casino', 'au bowling', 'dans un phare', 'au casino'],
    questions: [LISTE_DE_QUESTIONS[0], LISTE_DE_QUESTIONS[1]] as const,
    premiers: [2, 0] as const,
  });
}

/** Chacun a lu sa carte : la première question est posée. */
export function lireLesCartes(session: SessionComplices = demarrer()): SessionComplices {
  return figer(session.configuration.prenoms.reduce((s) => passerLaCarte(voirLaCarte(s)), session));
}

export function passerAuDebat(): SessionComplices {
  return figer(passerALaSuite(passerALaSuite(lireLesCartes())));
}

export function passerAuVote(): SessionComplices {
  return figer(passerALaSuite(passerAuDebat()));
}

/** Tous les votes sont faits, rien n'est encore révélé. */
export function toutLeMondeVote(votes: readonly Paire[]): SessionComplices {
  return figer(votes.reduce(voter, passerAuVote()));
}

export function jouer(votes: readonly Paire[]): SessionComplices {
  return figer(reveler(toutLeMondeVote(votes)));
}
