import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : il change à chaque étape et à chaque joueur qui prend le téléphone,
 * mais pas quand on agit dans l'écran (lire son écart, toucher « Stop », annoncer). La partie s'en
 * sert pour revenir en haut de page à chaque nouvel écran.
 */
export function cleDeLEcran(vue: VuePartie): string {
  switch (vue.phase) {
    case 'roles':
      return `roles:${vue.joueur.id}`;
    case 'passage':
    case 'essai':
    case 'chrono':
    case 'ecart':
      return `${vue.phase}:${vue.manche}:${vue.joueur.id}`;
    case 'annonces':
      return `annonces:${vue.manche}`;
    case 'bilan':
      return `bilan:${vue.manche.numero}`;
    case 'vote':
      return `vote:${vue.votant.id}`;
    default:
      return vue.phase;
  }
}

/**
 * Change à chaque fois que les mêmes boutons servent à autre chose : à l'écran, et à celui qui
 * annonce. Un toucher trop rapproché de ce changement est un double toucher.
 */
export function cleDuToucher(vue: VuePartie): string {
  return vue.phase === 'annonces'
    ? `${cleDeLEcran(vue)}:${vue.joueur?.id ?? 'toutes'}`
    : cleDeLEcran(vue);
}
