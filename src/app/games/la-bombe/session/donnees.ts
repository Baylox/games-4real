import donnees from '../data/themes.json';
import { themesDesFamilles, type FamilleDeThemes } from '../domaine/familles';
import type { Configuration } from '../domaine/types';

export const FAMILLES_BOMBE: readonly FamilleDeThemes[] = donnees.familles;

export const THEMES_BOMBE: readonly string[] = FAMILLES_BOMBE.flatMap((famille) => famille.themes);

/** Les thèmes que la partie peut tirer : ceux des familles cochées dans sa configuration. */
export function themesAJouer(configuration: Configuration): string[] {
  return themesDesFamilles(FAMILLES_BOMBE, configuration.familles);
}
