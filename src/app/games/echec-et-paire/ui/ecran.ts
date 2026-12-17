import type { VuePartie } from './vue-partie';

/**
 * Identifie l'écran affiché : chaque étape de la découverte des paires, la pendule, le choix de
 * « Fin de partie » (`declaration`), puis l'écran de fin. La pendule reste le même écran du premier
 * au dernier coup, prises et annonces comprises. La partie s'en sert pour revenir en haut à chaque
 * nouvel écran.
 */
export function cleDeLEcran(vue: VuePartie, declaration: boolean): string {
  switch (vue.phase) {
    case 'decouverte':
      return `decouverte-${vue.id}-${vue.enMain ? 'lecture' : 'passage'}`;
    case 'fin':
      return 'fin';
    case 'pendule':
      return declaration ? 'declaration' : 'pendule';
  }
}
