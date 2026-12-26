import { InjectionToken } from '@angular/core';
import type { ThemesAEmporter } from './transfert';

/**
 * Les thèmes de la famille à emporter d'un téléphone à l'autre. Comme pour les mots, c'est le jeu
 * qui gère ces thèmes qui fournit ce jeton, dans la configuration de l'application.
 */
export const THEMES_A_EMPORTER = new InjectionToken<ThemesAEmporter>('THEMES_A_EMPORTER');
