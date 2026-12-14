import { ErreurJeu } from './erreurs';
import { determinerVainqueur } from './vainqueur';
import type { Partie } from './types';

export function resoudreDevinette(partie: Partie, motDevine: boolean): Partie {
  if (partie.statut !== 'attente-devinette') {
    throw new ErreurJeu('AUCUNE_DEVINETTE_EN_ATTENTE');
  }
  const vainqueur = motDevine ? 'sans-mot' : determinerVainqueur(partie);
  return vainqueur === null
    ? { ...partie, statut: 'en-cours' }
    : { ...partie, statut: 'terminee', vainqueur };
}
