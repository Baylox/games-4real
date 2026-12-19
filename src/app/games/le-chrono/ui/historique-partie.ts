import type { PartieJouee } from '../../../core/historique/historique';
import { cibleDeLaManche } from '../domaine/cible';
import { classerLaManche } from '../domaine/points';
import { ecartALaCible } from '../domaine/temps';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionChrono } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_CHRONO = 'le-chrono';

const ROLE_GAGNANT = 'gagnant';
const ROLE_JOUEUR = 'joueur';

/**
 * Ce que l'historique de la soirée retient d'une partie finie : qui a le plus de points, et la
 * première manche que chacun n'a pas remportée (`null` pour qui a été au plus près à chaque fois).
 */
export function partiePourHistorique(session: SessionChrono): PartieJouee {
  const { joueurs } = resultatDeLaPartie(session);
  const rangs = session.manchesJouees.map((temps, rang) =>
    classerLaManche(
      temps.map((valeur) =>
        ecartALaCible(valeur, cibleDeLaManche(rang + 1, session.configuration.cibles)),
      ),
    ),
  );
  return {
    jeu: JEU_CHRONO,
    vainqueur: ROLE_GAGNANT,
    joueurs: joueurs.map(({ id, prenom, gagnant }) => {
      const premiereManquee = rangs.findIndex((places) => places[id].rang !== 1);
      return {
        prenom,
        role: gagnant ? ROLE_GAGNANT : ROLE_JOUEUR,
        tourElimination: premiereManquee === -1 ? null : premiereManquee + 1,
      };
    }),
  };
}
