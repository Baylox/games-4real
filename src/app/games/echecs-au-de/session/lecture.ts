import { pointsDeLaPartie } from '../domaine/points';
import type { Joueur } from '../domaine/types';
import { ErreurSession } from './erreurs';
import type { Issue, SessionEchecsAuDe } from './types';

export type Camp = 'blancs' | 'noirs';

export const CAMPS: readonly Camp[] = ['blancs', 'noirs'];

export interface JoueurVisible {
  readonly id: Joueur;
  readonly prenom: string;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly camp: Camp;
  /** Le temps qui lui restait à la fin, en millisecondes ; `null` sans la pendule. */
  readonly restant: number | null;
  readonly points: number;
}

export interface ResultatPartie {
  readonly comment: Issue['comment'];
  /** `null` pour une nulle. */
  readonly gagnant: JoueurVisible | null;
  /** Les blancs, puis les noirs. */
  readonly joueurs: readonly ResultatJoueur[];
  /** Les tours joués, des deux joueurs. */
  readonly tours: number;
}

export function joueurVisible(session: SessionEchecsAuDe, id: Joueur): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}

export function resultatDeLaPartie(session: SessionEchecsAuDe): ResultatPartie {
  const { etape } = session;
  if (etape.phase !== 'fin') {
    throw new ErreurSession('PHASE_INCORRECTE', `fin attendue, ${etape.phase} en cours`);
  }
  const gagnant = etape.issue.comment === 'nulle' ? null : etape.issue.gagnant;
  const points = pointsDeLaPartie(gagnant);
  return {
    comment: etape.issue.comment,
    gagnant: gagnant === null ? null : joueurVisible(session, gagnant),
    joueurs: ([0, 1] as const).map((id) => ({
      ...joueurVisible(session, id),
      camp: CAMPS[id],
      restant: session.restants?.[id] ?? null,
      points: points[id],
    })),
    tours: session.tours,
  };
}
