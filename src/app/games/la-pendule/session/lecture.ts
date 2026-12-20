import { pointsDeLaPartie } from '../domaine/points';
import type { Joueur } from '../domaine/types';
import { exigerPhase } from './phase';
import type { Issue, SessionPendule } from './types';

export type Camp = 'blancs' | 'noirs';

export const CAMPS: readonly Camp[] = ['blancs', 'noirs'];

export interface JoueurVisible {
  readonly id: Joueur;
  readonly prenom: string;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly camp: Camp;
  /** Le temps qui lui restait à la fin, en millisecondes. */
  readonly restant: number;
  readonly points: number;
}

export interface ResultatPartie {
  readonly comment: Issue['comment'];
  /** `null` pour une nulle, sauf avec l'option « Armageddon », où les noirs gagnent. */
  readonly gagnant: JoueurVisible | null;
  /** Les blancs, puis les noirs. */
  readonly joueurs: readonly ResultatJoueur[];
}

export function resultatDeLaPartie(session: SessionPendule): ResultatPartie {
  const { issue } = exigerPhase(session, 'fin');
  const gagnant = vainqueur(issue, session.configuration.armageddon === true);
  const points = pointsDeLaPartie(gagnant);
  return {
    comment: issue.comment,
    gagnant: gagnant === null ? null : joueurVisible(session, gagnant),
    joueurs: ([0, 1] as const).map((id) => ({
      ...joueurVisible(session, id),
      camp: CAMPS[id],
      restant: session.restants[id],
      points: points[id],
    })),
  };
}

/** Le camp vainqueur : avec l'option « Armageddon », une nulle fait gagner les noirs. */
function vainqueur(issue: Issue, armageddon: boolean): Joueur | null {
  if (issue.comment !== 'nulle') {
    return issue.gagnant;
  }
  return armageddon ? 1 : null;
}

export function joueurVisible(session: SessionPendule, id: Joueur): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
