import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape et à chaque joueur qui prend le téléphone,
 * mais pas quand on agit dans l'écran (lire sa carte). La partie s'en sert pour revenir en haut de
 * page à chaque nouvel écran, et pour ignorer un double toucher sur l'écran qui vient d'arriver.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'cartes':
    case 'relecture':
      return `${vue.phase}:${vue.joueur.id}`;
    case 'question':
      return `question:${vue.numero}`;
    case 'debat':
      return vue.resteUnMot ? 'debat:premier' : 'debat:dernier';
    case 'vote':
      return `vote:${vue.votant.id}`;
    default:
      return vue.phase;
  }
}
