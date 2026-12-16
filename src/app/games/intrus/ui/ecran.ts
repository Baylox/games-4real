import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape, à chaque tour et à chaque joueur qui
 * reçoit le téléphone ou dont le rôle est révélé, mais pas quand on agit dans l'écran. La partie
 * s'en sert pour revenir en haut de page à chaque nouvel écran, sans bouger pendant qu'on lit son
 * mot ou qu'on vote.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'distribution':
    case 'revelation':
      return `${vue.phase}:${vue.joueur.id}`;
    case 'indices':
    case 'vote':
      return `${vue.phase}:${vue.tour}`;
    case 'devinette':
      return `devinette:${vue.devinette.id}`;
    case 'fin':
      return 'fin';
  }
}
