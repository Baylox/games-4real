import { ErreurJeu } from './erreurs';
import type { Alea, Theme } from './types';

export interface TirageDeTheme {
  readonly theme: Theme;
  /** L'historique à garder sur l'appareil : les sujets déjà joués, celui du thème tiré compris. */
  readonly themesJoues: readonly string[];
}

/**
 * Tire un thème jamais joué tant qu'il en reste. Quand ils l'ont tous été, l'historique repart
 * de zéro, sans rejouer le tout dernier thème. Un thème se reconnaît à son sujet.
 */
export function tirerTheme(
  themes: readonly Theme[],
  dejaJoues: readonly string[],
  alea: Alea,
): TirageDeTheme {
  if (themes.length === 0) {
    throw new ErreurJeu('AUCUN_THEME');
  }
  const nouveaux = themes.filter((theme) => !dejaJoues.includes(theme.sujet));
  if (nouveaux.length > 0) {
    const theme = auHasard(nouveaux, alea);
    return { theme, themesJoues: [...dejaJoues, theme.sujet] };
  }
  const dernier = dejaJoues[dejaJoues.length - 1];
  const autres = themes.filter((theme) => theme.sujet !== dernier);
  const theme = auHasard(autres.length > 0 ? autres : themes, alea);
  return { theme, themesJoues: [theme.sujet] };
}

function auHasard(themes: readonly Theme[], alea: Alea): Theme {
  return themes[Math.floor(alea() * themes.length)];
}
