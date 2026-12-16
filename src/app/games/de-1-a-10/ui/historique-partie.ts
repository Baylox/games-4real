import type { PartieJouee } from '../../../core/historique/historique';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionDe1A10 } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_DE_1_A_10 = 'de-1-a-10';

const ROLE_GAGNANT = 'gagnant';
const ROLE_JOUEUR = 'joueur';

/**
 * Ce que l'historique de la soirée retient d'une partie finie : qui a le plus de points. Personne
 * n'est éliminé dans ce jeu.
 */
export function partiePourHistorique(session: SessionDe1A10): PartieJouee {
  const { joueurs } = resultatDeLaPartie(session);
  return {
    jeu: JEU_DE_1_A_10,
    vainqueur: ROLE_GAGNANT,
    joueurs: joueurs.map(({ prenom, gagnant }) => ({
      prenom,
      role: gagnant ? ROLE_GAGNANT : ROLE_JOUEUR,
      tourElimination: null,
    })),
  };
}
