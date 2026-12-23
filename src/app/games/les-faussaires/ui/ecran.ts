import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape et à chaque joueur qui prend le téléphone,
 * mais pas quand on agit dans l'écran (lire son télégramme). La partie s'en sert pour revenir en haut
 * de page à chaque nouvel écran, et pour ignorer un double toucher sur l'écran qui vient d'arriver.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'lecture':
    case 'confiance':
    case 'confirmation':
      return `${vue.phase}:${vue.numero}:${vue.joueur.id}`;
    case 'vote':
      return `vote:${vue.numero}:${vue.votant.id}`;
    case 'fin':
      return 'fin';
    default:
      return `${vue.phase}:${vue.numero}`;
  }
}
