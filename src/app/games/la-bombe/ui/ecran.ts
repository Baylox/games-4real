import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape et à chaque manche, mais pas quand le
 * téléphone passe de main en main pendant que la mèche brûle. La partie s'en sert pour revenir en
 * haut de page à chaque nouvel écran, sans bouger sous le pouce de celui qui passe.
 */
export function cleDeLEcran(vue: VuePartie): string {
  return vue.phase === 'fin' ? 'fin' : `${vue.phase}:${vue.manche}`;
}
