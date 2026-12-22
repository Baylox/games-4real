export function figer<T>(valeur: T): T {
  if (valeur !== null && typeof valeur === 'object' && !Object.isFrozen(valeur)) {
    Object.freeze(valeur);
    for (const cle of Object.keys(valeur)) {
      figer((valeur as Record<string, unknown>)[cle]);
    }
  }
  return valeur;
}

export function erreurDeCode(code: string): (erreur: unknown) => boolean {
  return (erreur) => erreur instanceof Error && (erreur as { code?: unknown }).code === code;
}

export const PRENOMS: readonly string[] = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma'];

/** Assez de questions pour toutes les parties des tests, reconnaissables à leur numéro. */
export const QUESTIONS: readonly string[] = Array.from({ length: 30 }, (_, id) => `Question ${id}`);
