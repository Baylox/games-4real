import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape, à chaque manche, à chaque joueur qui prend
 * le téléphone et à chaque question, mais pas quand on agit dans l'écran (afficher son rôle). La
 * partie s'en sert pour revenir en haut de page à chaque nouvel écran, et pour ignorer un double
 * toucher sur l'écran qui vient d'arriver.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'roles':
      return `roles:${vue.manche}:${vue.joueur.id}`;
    case 'quiz':
      return `quiz:${vue.manche}:${vue.joueur.id}:${vue.question?.rang ?? 'passage'}`;
    case 'vote':
      return `vote:${vue.manche}:${vue.votant.id}`;
    case 'fin':
      return 'fin';
    default:
      return `${vue.phase}:${vue.manche}`;
  }
}
