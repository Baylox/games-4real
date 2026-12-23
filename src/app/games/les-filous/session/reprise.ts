import { VERSION_SESSION } from './types';

/**
 * Vrai si la valeur enregistrée est une partie arrêtée en chemin. Une partie terminée reste
 * enregistrée pour « Rejouer », mais l'accueil ne la propose plus à la reprise. Une partie
 * jouée avec d'anciennes règles non plus : ses points ne se compteraient pas.
 *
 * Lecture volontairement légère, sans la validation complète de la session : l'accueil s'en sert
 * avant le chargement du jeu, et l'écran du jeu refait le contrôle complet.
 */
export function partieAReprendre(valeur: unknown): boolean {
  if (typeof valeur !== 'object' || valeur === null) {
    return false;
  }
  const { etape, version } = valeur as { etape?: unknown; version?: unknown };
  if (version !== VERSION_SESSION || typeof etape !== 'object' || etape === null) {
    return false;
  }
  const phase: unknown = (etape as { phase?: unknown }).phase;
  return typeof phase === 'string' && phase !== 'fin';
}
