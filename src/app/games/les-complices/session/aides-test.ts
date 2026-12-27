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
  'à la gare',
];
export const LISTE_DE_QUESTIONS: readonly string[] = [
  'Un bruit',
  'Une couleur',
  'Une chose ronde',
  'Un vêtement',
];
export const LISTE_DE_RELANCES: readonly string[] = [
  'Un souvenir à rapporter',
  'Une photo à prendre',
];
export const LISTES = {
  alibis: LIEUX,
  questions: LISTE_DE_QUESTIONS,
  relances: LISTE_DE_RELANCES,
} as const;

/** Bruno (1) et Emma (4) sont les complices de toutes les parties de test. */
export const BRUNO = 1;
export const EMMA = 4;
export const JUSTE: Paire = [BRUNO, EMMA];
export const FAUSSE: Paire = [2, 3];

export const NEUF = { alibis: [], questions: [], relances: [] } as const;

/** Une partie à cinq, au tout début, dont on connaît les complices et les alibis. */
export function demarrer(): SessionComplices {
  const session = demarrerSession(configuration(), LISTES, NEUF, () => 0.4);
  return figer({
    ...session,
    complices: JUSTE,
    alibis: ['au zoo', 'au casino', 'au bowling', 'dans un phare', 'au casino'],
    questions: [...LISTE_DE_QUESTIONS.slice(0, 2), LISTE_DE_RELANCES[0]],
    premiers: [2, 0, 3],
  });
}

/** Une partie d'avant les consignes : deux questions, auxquelles on répondait par une phrase. */
export function demarrerAncienne(): SessionComplices {
  return figer({
    ...demarrer(),
    questions: ['Qu’est-ce qui sentait fort\u00a0?', 'De quoi as-tu eu honte\u00a0?'],
    premiers: [2, 0],
  });
}

/** Chacun a lu sa carte : la première consigne est donnée. */
export function lireLesCartes(session: SessionComplices = demarrer()): SessionComplices {
  return figer(session.configuration.prenoms.reduce((s) => passerLaCarte(voirLaCarte(s)), session));
}

/** Deux mots chacun : la première discussion s'ouvre. */
export function passerAuPremierDebat(session: SessionComplices = demarrer()): SessionComplices {
  return figer(passerALaSuite(passerALaSuite(lireLesCartes(session))));
}

/** Le dernier mot est dit : la discussion qui mène au vote. */
export function passerAuDebat(session: SessionComplices = demarrer()): SessionComplices {
  const premier = passerAuPremierDebat(session);
  return session.questions.length === 2 ? premier : figer(passerALaSuite(passerALaSuite(premier)));
}

/** Une partie à trois mots enregistrée quand les trois se demandaient d'affilée. */
export function ancienDebat(): SessionComplices {
  return figer({ ...passerAuDebat(), etape: { phase: 'debat' } });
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

/** Une partie quelconque menée jusqu'à l'écran de fin, chacun votant pour la bonne paire. */
export function jouerJusquALaFin(session: SessionComplices): SessionComplices {
  const vote = passerALaSuite(passerAuDebat(session));
  const complices = session.complices;
  return figer(reveler(session.configuration.prenoms.reduce((s) => voter(s, complices), vote)));
}
