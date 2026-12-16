import type { PartieJouee } from '../../../core/historique/historique';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionIntrus } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_INTRUS = 'intrus';

/** Ce que l'historique de la soirée retient d'une partie finie. Chaque vote fait sortir un joueur. */
export function partiePourHistorique(session: SessionIntrus): PartieJouee {
  const { vainqueur, joueurs } = resultatDeLaPartie(session);
  const sorties = session.partie.eliminations.map((elimination) => elimination.joueur);
  return {
    jeu: JEU_INTRUS,
    vainqueur,
    joueurs: joueurs.map(({ id, prenom, role }) => ({
      prenom,
      role,
      tourElimination: sorties.includes(id) ? sorties.indexOf(id) + 1 : null,
    })),
  };
}
