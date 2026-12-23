import lieux from '../data/alibis.json';
import questions from '../data/questions.json';

/** Les lieux où l'on dit avoir passé la soirée. */
export const ALIBIS: readonly string[] = lieux.alibis;

/** Ce que le téléphone demande pour les deux premiers mots. */
export const QUESTIONS: readonly string[] = questions.questions;

/** Pour le troisième mot, après la première discussion : du concret, qui met une histoire à l'épreuve. */
export const RELANCES: readonly string[] = questions.relances;
