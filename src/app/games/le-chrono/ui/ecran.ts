import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque passage du téléphone, essai, départ du chrono,
 * révélation et manche. Il ne dépend jamais du temps : le chrono qui se cache ne change pas
 * d'écran, le bouton « Stop » reste où il est. La partie s'en sert pour revenir en haut de page à
 * chaque nouvel écran, et pour ignorer un double toucher sur l'écran qui vient d'arriver.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'passage':
    case 'essai':
    case 'chrono':
      return `${vue.phase}:${vue.manche}:${vue.joueur.id}`;
    case 'revelation':
      return `revelation:${vue.manche}`;
    case 'fin':
      return 'fin';
  }
}
