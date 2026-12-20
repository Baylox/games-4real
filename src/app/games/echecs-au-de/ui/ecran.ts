import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : le dé, le choix de « Fin de partie » (`declaration`), puis l'écran
 * de fin. Le dé reste le même écran du premier au dernier tour, le téléphone posé à côté de
 * l'échiquier. La partie s'en sert pour revenir en haut à chaque nouvel écran.
 */
export function cleDeLEcran(vue: VuePartie, declaration: boolean): string {
  if (vue.phase === 'fin') {
    return 'fin';
  }
  return declaration ? 'declaration' : 'de';
}
