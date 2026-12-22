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
      return `${vue.phase}:${vue.tour}${vue.parole === null ? '' : ':chrono'}`;
    case 'vote':
      return `vote:${vue.tour}${etapeDuVoteSecret(vue.secret)}`;
    case 'devinette':
      return `devinette:${vue.devinette.id}${vue.devinette.verification === null ? '' : ':verification'}`;
    case 'fin':
      return 'fin';
  }
}

/** Au vote secret, chaque passage de main, chaque bulletin et le dépouillement sont des écrans à part. */
function etapeDuVoteSecret(secret: Extract<VuePartie, { phase: 'vote' }>['secret']): string {
  switch (secret?.etape) {
    case undefined:
    case 'discussion':
      return '';
    case 'passage':
    case 'bulletin':
      return `:${secret.etape}:${secret.revote ? 'revote' : 'vote'}:${secret.votant.id}`;
    case 'depouillement':
      return ':depouillement';
  }
}
