export { erreurDeCode, figer } from '../../le-chrono/domaine/aides-test';

export const PRENOMS: readonly string[] = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

/** Assez de questions pour toutes les parties des tests, reconnaissables à leur numéro. */
export const QUESTIONS: readonly string[] = Array.from({ length: 30 }, (_, id) => `Question ${id}`);
