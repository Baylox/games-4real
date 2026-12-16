import type { PartieJouee } from '../../../core/historique/historique';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionIntrus } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_INTRUS = 'intrus';

/**
 * Ce que l'historique de la soirée retient d'une partie finie. Chaque élimination est un vote :
 * le joueur désigné et l'inséparable qu'il emporte sortent au même vote.
 */
export function partiePourHistorique(session: SessionIntrus): PartieJouee {
  const { vainqueur, joueurs } = resultatDeLaPartie(session);
  const voteDeSortie = new Map<number, number>();
  session.partie.eliminations.forEach(({ joueur, emporte }, position) => {
    voteDeSortie.set(joueur, position + 1);
    if (emporte !== undefined) {
      voteDeSortie.set(emporte, position + 1);
    }
  });
  return {
    jeu: JEU_INTRUS,
    vainqueur,
    joueurs: joueurs.map(({ id, prenom, role }) => ({
      prenom,
      role,
      tourElimination: voteDeSortie.get(id) ?? null,
    })),
  };
}
