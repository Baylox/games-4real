import { InjectionToken } from '@angular/core';
import type { AlibisAEmporter } from './transfert';

/**
 * Les alibis de la famille à emporter d'un téléphone à l'autre. Comme pour les mots et les thèmes,
 * c'est le jeu qui gère ces alibis qui fournit ce jeton, dans la configuration de l'application.
 */
export const ALIBIS_A_EMPORTER = new InjectionToken<AlibisAEmporter>('ALIBIS_A_EMPORTER');
