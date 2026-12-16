import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape, à chaque manche et à chaque lecteur, mais
 * pas quand on agit dans l'écran. La partie s'en sert pour revenir en haut de page à chaque
 * nouvel écran, sans bouger pendant qu'on lit son numéro ou qu'on range les joueurs.
 */
export function cleDeLEcran(vue: VuePartie): string {
  if (vue.phase === 'fin') {
    return 'fin';
  }
  const lecteur = vue.phase === 'lecture' ? `:${vue.joueur.id}` : '';
  return `${vue.phase}:${vue.manche}${lecteur}`;
}
