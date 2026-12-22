import type { PartieJouee } from '../../../core/historique/historique';
import { campDe } from '../domaine/nuit';
import { recitDeLaPartie } from '../session/lecture';
import type { SessionFaussaires } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_FAUSSAIRES = 'les-faussaires';

/**
 * Ce que l'historique de la soirée retient d'une partie finie : le camp de chacun et le vainqueur.
 * Personne n'est éliminé, et ce jeu ne rapporte pas de points : rien ne va au classement.
 */
export function partiePourHistorique(session: SessionFaussaires): PartieJouee {
  return {
    jeu: JEU_FAUSSAIRES,
    vainqueur: recitDeLaPartie(session).vainqueur,
    joueurs: session.configuration.prenoms.map((prenom, id) => ({
      prenom,
      role: campDe(session.faussaires, id),
      tourElimination: null,
    })),
  };
}
