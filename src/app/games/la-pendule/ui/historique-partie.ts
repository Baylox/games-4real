import type { PartieJouee } from '../../../core/historique/historique';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionPendule } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_PENDULE = 'la-pendule';

const NULLE = 'nulle';

/**
 * Ce que l'historique de la soirée retient d'une partie finie : le camp vainqueur (« nulle »
 * sinon), et le perdant, compté comme sorti au premier tour.
 */
export function partiePourHistorique(session: SessionPendule): PartieJouee {
  const { gagnant, joueurs } = resultatDeLaPartie(session);
  return {
    jeu: JEU_PENDULE,
    vainqueur: gagnant === null ? NULLE : joueurs[gagnant.id].camp,
    joueurs: joueurs.map(({ id, prenom, camp }) => ({
      prenom,
      role: camp,
      tourElimination: gagnant === null || gagnant.id === id ? null : 1,
    })),
  };
}
