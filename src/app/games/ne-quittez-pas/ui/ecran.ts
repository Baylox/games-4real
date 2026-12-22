import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape et à chaque personne qui prend le téléphone,
 * mais pas quand on agit dans l'écran. La partie s'en sert pour revenir en haut de page à chaque
 * nouvel écran, et pour ignorer un double toucher sur l'écran qui vient d'arriver.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'cartes':
    case 'relecture':
    case 'sonnerie':
      return `${vue.phase}:${vue.joueur.id}`;
    case 'appel':
      return `appel:${vue.numero}:${vue.ecran}`;
    case 'recit':
    case 'debat':
    case 'nuit':
      return `${vue.phase}:${vue.numero}`;
    case 'accusation':
    case 'accuses':
      return `${vue.phase}:${vue.tour}`;
    default:
      return vue.phase;
  }
}
