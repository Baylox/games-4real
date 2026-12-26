import donnees from '../data/themes.json';
import { themesDesFamilles, type FamilleDeThemes } from '../domaine/familles';
import type { Configuration } from '../domaine/types';
import { familleDeLaFamille } from './themes-famille';

export const FAMILLES_BOMBE: readonly FamilleDeThemes[] = donnees.familles;

export const THEMES_BOMBE: readonly string[] = FAMILLES_BOMBE.flatMap((famille) => famille.themes);

/** Les familles à cocher : « Thèmes de la famille » en tête dès son premier thème, puis celles du jeu. */
export function famillesProposees(themesFamille: readonly string[]): FamilleDeThemes[] {
  const deLaFamille = familleDeLaFamille(themesFamille);
  return deLaFamille === null ? [...FAMILLES_BOMBE] : [deLaFamille, ...FAMILLES_BOMBE];
}

/**
 * Les thèmes que la partie peut tirer : ceux des familles cochées dans sa configuration, thèmes de
 * la famille compris s'ils sont cochés. Sans famille cochée qui ait encore des thèmes, ceux du jeu
 * reviennent : « Thèmes de la famille » se coche toujours exprès.
 */
export function themesAJouer(
  configuration: Configuration,
  themesFamille: readonly string[],
): string[] {
  return [
    ...new Set(
      themesDesFamilles(famillesProposees(themesFamille), configuration.familles, FAMILLES_BOMBE),
    ),
  ];
}
