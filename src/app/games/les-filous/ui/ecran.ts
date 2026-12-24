import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape, à chaque pli et à chaque joueur qui prend le
 * téléphone. La partie s'en sert pour revenir en haut de page, pour refermer ce qui était dévoilé, et
 * pour ignorer un double toucher sur l'écran qui vient d'arriver.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'choix':
    case 'accusation':
    case 'soupcons':
    case 'revelation':
      return `${vue.phase}:${vue.numero}:${vue.joueur.id}`;
    case 'annonces':
      return `annonces:${vue.numero}:${vue.joueur?.id ?? 'notees'}`;
    case 'plis':
      return `plis:${vue.numero}:${vue.pli}`;
    case 'fin':
      return 'fin';
    default:
      return `${vue.phase}:${vue.numero}`;
  }
}
