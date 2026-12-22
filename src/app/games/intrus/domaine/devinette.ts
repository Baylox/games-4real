import { ErreurJeu } from './erreurs';
import { determinerVainqueur } from './vainqueur';
import type { Partie, Vainqueur } from './types';

export function resoudreDevinette(partie: Partie, motDevine: boolean): Partie {
  if (partie.statut !== 'attente-devinette') {
    throw new ErreurJeu('AUCUNE_DEVINETTE_EN_ATTENTE');
  }
  const vainqueur = motDevine ? campDuDevineur(partie) : determinerVainqueur(partie);
  return vainqueur === null
    ? { ...partie, statut: 'en-cours' }
    : { ...partie, statut: 'terminee', vainqueur };
}

/** La devinette revient au dernier éliminé : un intrus fait gagner son camp, le joueur sans mot gagne seul. */
function campDuDevineur(partie: Partie): Vainqueur {
  return partie.eliminations.at(-1)?.role === 'intrus' ? 'intrus' : 'sans-mot';
}

/**
 * Vrai si toute la table peut voir le mot des civils pour trancher : la partie s'arrête là, quelle
 * que soit la réponse. Sinon, un autre joueur aura peut-être à le deviner plus tard, et seul
 * l'éliminé le regarde.
 */
export function motMontrableATous(partie: Partie): boolean {
  return determinerVainqueur(partie) !== null;
}
