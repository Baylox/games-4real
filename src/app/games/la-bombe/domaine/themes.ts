import { ErreurJeu } from './erreurs';
import type { Alea } from './types';

export interface TirageDeTheme {
  readonly theme: string;
  /** L'historique à garder sur l'appareil, thème tiré compris. */
  readonly themesJoues: readonly string[];
}

/**
 * Tire un thème jamais joué tant qu'il en reste. Quand ils l'ont tous été, l'historique repart
 * de zéro, sans rejouer le tout dernier thème.
 */
export function tirerTheme(
  themes: readonly string[],
  dejaJoues: readonly string[],
  alea: Alea,
): TirageDeTheme {
  if (themes.length === 0) {
    throw new ErreurJeu('AUCUN_THEME');
  }
  const nouveaux = themes.filter((theme) => !dejaJoues.includes(theme));
  if (nouveaux.length > 0) {
    const theme = auHasard(nouveaux, alea);
    return { theme, themesJoues: [...dejaJoues, theme] };
  }
  const dernier = dejaJoues[dejaJoues.length - 1];
  const autres = themes.filter((theme) => theme !== dernier);
  const theme = auHasard(autres.length > 0 ? autres : themes, alea);
  return { theme, themesJoues: [theme] };
}

function auHasard(themes: readonly string[], alea: Alea): string {
  return themes[Math.floor(alea() * themes.length)];
}
