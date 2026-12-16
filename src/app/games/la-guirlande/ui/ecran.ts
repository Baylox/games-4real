import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque passage du téléphone, à chaque tour, à chaque
 * erreur, bilan et manche, mais pas quand le joueur touche les papillotes de la guirlande. La partie
 * s'en sert pour revenir en haut de page à chaque nouvel écran, et pour ignorer un double toucher
 * sur l'écran qui vient d'arriver.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'passage':
    case 'jeu':
      return `${vue.phase}:${vue.manche}:${vue.joueur.id}:${vue.longueur}`;
    case 'erreur':
      return `erreur:${vue.manche}:${vue.joueur.id}`;
    case 'bilan':
      return `bilan:${vue.manche}`;
    case 'fin':
      return 'fin';
  }
}
