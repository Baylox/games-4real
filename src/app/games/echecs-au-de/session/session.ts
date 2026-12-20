import { inverserLesCouleurs, validerConfiguration } from '../domaine/configuration';
import { tirerPiece } from '../domaine/de';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration, Joueur } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { VERSION_SESSION, type Issue, type SessionEchecsAuDe } from './types';

/**
 * Le déroulé d'une partie. Le téléphone tire la pièce à jouer ; le coup, la prise du roi,
 * l'abandon et la nulle se voient sur l'échiquier. Le hasard et l'heure viennent de l'appelant.
 */

const adversaire = (joueur: Joueur): Joueur => (joueur === 0 ? 1 : 0);

export function demarrerSession(configuration: Configuration): SessionEchecsAuDe {
  validerConfiguration(configuration);
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    tours: 0,
    etape: { phase: 'tour', joueur: 0, piece: null, lanceA: null },
  };
}

/**
 * « Lancer le dé » : la pièce à jouer est tirée, une fois par tour. Un second lancer pendant le
 * même tour, ou après la fin, est ignoré.
 */
export function lancerLeDe(
  session: SessionEchecsAuDe,
  alea: () => number,
  maintenant: number,
): SessionEchecsAuDe {
  const { etape } = session;
  if (etape.phase !== 'tour' || etape.piece !== null) {
    return session;
  }
  return { ...session, etape: { ...etape, piece: tirerPiece(alea), lanceA: maintenant } };
}

/** « Coup joué » : le joueur a joué la pièce tirée, le trait passe à l'adversaire. */
export function coupJoue(session: SessionEchecsAuDe, maintenant: number): SessionEchecsAuDe {
  return finirLeTour(session, maintenant);
}

/** « Je ne peux pas la jouer » : aucune pièce de ce type ne peut bouger, le tour passe. */
export function pasJouable(session: SessionEchecsAuDe, maintenant: number): SessionEchecsAuDe {
  return finirLeTour(session, maintenant);
}

/**
 * Le tour s'achève et le trait passe à l'adversaire. Ignoré sans pièce tirée, et moins d'une
 * demi-seconde après le lancer : un double toucher ne fait pas sauter un tour.
 */
function finirLeTour(session: SessionEchecsAuDe, maintenant: number): SessionEchecsAuDe {
  const { etape } = session;
  if (
    etape.phase !== 'tour' ||
    etape.piece === null ||
    etape.lanceA === null ||
    toucherTropRapproche(etape.lanceA, maintenant)
  ) {
    return session;
  }
  return {
    ...session,
    tours: session.tours + 1,
    etape: { phase: 'tour', joueur: adversaire(etape.joueur), piece: null, lanceA: null },
  };
}

/** « Fin de partie » : roi pris, abandon ou nulle, vus sur l'échiquier. */
export function declarerFin(session: SessionEchecsAuDe, issue: Issue): SessionEchecsAuDe {
  if (session.etape.phase === 'fin') {
    throw new ErreurSession('PHASE_INCORRECTE', 'partie déjà finie');
  }
  return { ...session, etape: { phase: 'fin', issue } };
}

/** « Revanche » : les mêmes joueurs, couleurs inversées. */
export function revanche(session: SessionEchecsAuDe): SessionEchecsAuDe {
  if (session.etape.phase !== 'fin') {
    throw new ErreurSession('PHASE_INCORRECTE', `fin attendue, ${session.etape.phase} en cours`);
  }
  return demarrerSession(inverserLesCouleurs(session.configuration));
}
