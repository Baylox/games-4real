import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : un par lecteur et par votant ; la pendule reste le même écran du
 * premier au dernier coup. La partie s'en sert pour revenir en haut à chaque nouvel écran.
 */
export function cleDeLEcran(vue: VuePartie, declaration: boolean): string {
  switch (vue.phase) {
    case 'roles':
      return `roles-${vue.joueur.id}`;
    case 'pendule':
      return declaration ? 'declaration' : 'pendule';
    case 'question':
      return vue.orateur === null ? 'question' : 'question-parole';
    case 'vote':
      return `vote-${vue.votant.id}`;
    default:
      return vue.phase;
  }
}
