import type { PartieJouee } from '../../../core/historique/historique';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionGuirlande } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_GUIRLANDE = 'la-guirlande';

const ROLE_GAGNANT = 'gagnant';
const ROLE_JOUEUR = 'joueur';

/**
 * Ce que l'historique de la soirée retient d'une partie finie : qui a le plus de points, et la
 * première manche où chacun a été éliminé (`null` pour qui a fini toutes les manches en lice).
 */
export function partiePourHistorique(session: SessionGuirlande): PartieJouee {
  const { joueurs } = resultatDeLaPartie(session);
  return {
    jeu: JEU_GUIRLANDE,
    vainqueur: ROLE_GAGNANT,
    joueurs: joueurs.map(({ id, prenom, gagnant }) => {
      const premiereElimination = session.manchesJouees.findIndex((bilan) => bilan.dernier !== id);
      return {
        prenom,
        role: gagnant ? ROLE_GAGNANT : ROLE_JOUEUR,
        tourElimination: premiereElimination === -1 ? null : premiereElimination + 1,
      };
    }),
  };
}
