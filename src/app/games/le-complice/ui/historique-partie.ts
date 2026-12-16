import type { PartieJouee } from '../../../core/historique/historique';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionComplice } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_COMPLICE = 'le-complice';

const ROLE_GAGNANT = 'gagnant';
const ROLE_JOUEUR = 'joueur';

/**
 * Ce que l'historique de la soirée retient d'une partie finie : qui a le plus de points. Personne
 * n'est éliminé dans ce jeu.
 */
export function partiePourHistorique(session: SessionComplice): PartieJouee {
  const { joueurs } = resultatDeLaPartie(session);
  return {
    jeu: JEU_COMPLICE,
    vainqueur: ROLE_GAGNANT,
    joueurs: joueurs.map(({ prenom, gagnant }) => ({
      prenom,
      role: gagnant ? ROLE_GAGNANT : ROLE_JOUEUR,
      tourElimination: null,
    })),
  };
}
