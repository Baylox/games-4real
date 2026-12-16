import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : la pendule, le choix de « Fin de partie » (`declaration`), puis
 * l'écran de fin. Il ne dépend jamais du temps ni du joueur au trait : la pendule reste le même
 * écran du premier au dernier coup. La partie s'en sert pour revenir en haut à chaque nouvel écran.
 */
export function cleDeLEcran(vue: VuePartie, declaration: boolean): string {
  if (vue.phase === 'fin') {
    return 'fin';
  }
  return declaration ? 'declaration' : 'pendule';
}
