import { pointsDeLaPartie } from '../../la-pendule/domaine/points';
import { CAMPS, type Camp } from '../../la-pendule/session/lecture';
import type { Joueur, Piece } from '../domaine/types';
import { exigerPhase } from './phase';
import type { Issue, SessionPaire } from './types';

export { CAMPS };
export type { Camp };

export interface JoueurVisible {
  readonly id: Joueur;
  readonly prenom: string;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly camp: Camp;
  /** Sa paire, révélée à la fin. */
  readonly paire: Piece;
  /** Le temps qui lui restait à la fin, en millisecondes (avec la pendule). */
  readonly restant: number;
  readonly points: number;
}

export interface ResultatPartie {
  readonly comment: Issue['comment'];
  /** `null` pour une nulle. */
  readonly gagnant: JoueurVisible | null;
  /** Les blancs, puis les noirs. */
  readonly joueurs: readonly ResultatJoueur[];
}

/**
 * Le résultat d'une partie finie, paires révélées. Il ne se lit qu'à la fin : avant, les paires
 * sont secrètes. La victoire rapporte autant qu'à La pendule d’échecs ; une nulle, rien.
 */
export function resultatDeLaPartie(session: SessionPaire): ResultatPartie {
  const { issue } = exigerPhase(session, 'fin');
  const gagnant = issue.comment === 'nulle' ? null : issue.gagnant;
  const points = pointsDeLaPartie(gagnant);
  return {
    comment: issue.comment,
    gagnant: gagnant === null ? null : joueurVisible(session, gagnant),
    joueurs: ([0, 1] as const).map((id) => ({
      ...joueurVisible(session, id),
      camp: CAMPS[id],
      paire: session.duel.paires[id],
      restant: session.restants[id],
      points: points[id],
    })),
  };
}

export function joueurVisible(session: SessionPaire, id: Joueur): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
