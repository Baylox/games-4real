import lieux from '../data/alibis.json';
import questions from '../data/questions.json';

/** Les lieux où l'on dit avoir passé la soirée. */
export const ALIBIS: readonly string[] = lieux.alibis;

/** Ce que le téléphone demande à toute la table : chacun répond par un mot. */
export const QUESTIONS: readonly string[] = questions.questions;
