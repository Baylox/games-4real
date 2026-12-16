import { InjectionToken } from '@angular/core';
import type { MotsAEmporter } from './transfert';

/**
 * Les mots de la famille à emporter d'un téléphone à l'autre. Core ne connaît aucun jeu : c'est
 * le jeu qui gère ces mots qui fournit ce jeton, dans la configuration de l'application.
 */
export const MOTS_A_EMPORTER = new InjectionToken<MotsAEmporter>('MOTS_A_EMPORTER');
