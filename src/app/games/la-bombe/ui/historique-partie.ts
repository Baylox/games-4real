import type { PartieJouee } from '../../../core/historique/historique';
import { resultatDeLaPartie } from '../session/lecture';
import type { SessionBombe } from '../session/types';

/** Identifiant du jeu dans l'historique : celui du registre. */
export const JEU_BOMBE = 'la-bombe';

const ROLE_GAGNANT = 'gagnant';
const ROLE_JOUEUR = 'joueur';

/**
 * Ce que l'historique de la soirée retient d'une partie finie : qui a le plus de points, et la
 * première manche que chacun a perdue (`null` pour qui n'a jamais eu la bombe entre les mains).
 */
export function partiePourHistorique(session: SessionBombe): PartieJouee {
  const { joueurs } = resultatDeLaPartie(session);
  return {
    jeu: JEU_BOMBE,
    vainqueur: ROLE_GAGNANT,
    joueurs: joueurs.map(({ id, prenom, gagnant }) => {
      const premiereExplosion = session.explosions.indexOf(id);
      return {
        prenom,
        role: gagnant ? ROLE_GAGNANT : ROLE_JOUEUR,
        tourElimination: premiereExplosion === -1 ? null : premiereExplosion + 1,
      };
    }),
  };
}
