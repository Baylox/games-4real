import informateur from '../data/informateur.json';
import type { Listes } from './types';

/** Banales pour qui répond, étranges pour la table qui n'entend que les réponses. */
export const QUESTIONS: readonly string[] = informateur.questions;

/** Posées juste après le tuyau : la table entend une réaction, sans savoir à quoi. */
export const REACTIONS: readonly string[] = informateur.reactions;

/** Demandés aux deux camps : une hésitation ou un regard ne prouvent donc rien. */
export const JEUX_DE_SCENE: readonly string[] = informateur.jeux;

export const LISTES: Listes = {
  questions: QUESTIONS,
  reactions: REACTIONS,
  jeux: JEUX_DE_SCENE,
};
