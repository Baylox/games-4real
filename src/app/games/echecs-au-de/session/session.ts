import { inverserLesCouleurs, validerConfiguration } from '../domaine/configuration';
import { tirerPiece, tirerUneAutrePiece } from '../domaine/de';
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
 * même tour, ou après la fin, est ignoré. Ignoré aussi moins d'une demi-seconde après « Coup joué » :
 * un double toucher sur « Coup joué » ne lance pas le dé de l'adversaire.
 */
export function lancerLeDe(
  session: SessionEchecsAuDe,
  alea: () => number,
  maintenant: number,
): SessionEchecsAuDe {
  const { etape } = session;
  if (
    etape.phase !== 'tour' ||
    etape.piece !== null ||
    (etape.coupJoueA !== undefined && toucherTropRapproche(etape.coupJoueA, maintenant))
  ) {
    return session;
  }
  return {
    ...session,
    etape: { phase: 'tour', joueur: etape.joueur, piece: tirerPiece(alea), lanceA: maintenant },
  };
}

/**
 * « Relancer » : aucune pièce du type tiré ne peut bouger (le téléphone ne voit pas l'échiquier,
 * le joueur le lui dit). La pièce tirée rejoint les pièces écartées de ce tour, et le dé tire une
 * pièce pas encore écartée ; le même joueur garde le trait et aucun tour n'est compté. Ignoré
 * comme « Coup joué » (voir `toucherAccepte`), et quand les six pièces sont écartées.
 */
export function relancer(
  session: SessionEchecsAuDe,
  alea: () => number,
  maintenant: number,
): SessionEchecsAuDe {
  const { etape } = session;
  if (etape.phase !== 'tour' || etape.piece === null || !toucherAccepte(session, maintenant)) {
    return session;
  }
  const ecartees = [...(etape.ecartees ?? []), etape.piece];
  const piece = tirerUneAutrePiece(alea, ecartees);
  if (piece === null) {
    return session;
  }
  return { ...session, etape: { ...etape, piece, lanceA: maintenant, ecartees } };
}

/** « Coup joué » : le joueur a joué la pièce tirée, le trait passe à l'adversaire. */
export function coupJoue(session: SessionEchecsAuDe, maintenant: number): SessionEchecsAuDe {
  const { etape } = session;
  if (etape.phase !== 'tour' || !toucherAccepte(session, maintenant)) {
    return session;
  }
  return {
    ...session,
    tours: session.tours + 1,
    etape: {
      phase: 'tour',
      joueur: adversaire(etape.joueur),
      piece: null,
      lanceA: null,
      coupJoueA: maintenant,
    },
  };
}

/**
 * Faux sans pièce tirée, et moins d'une demi-seconde après le dernier lancer ou la dernière
 * relance : un double toucher ne fait ni sauter un tour, ni relancer deux fois.
 */
function toucherAccepte(session: SessionEchecsAuDe, maintenant: number): boolean {
  const { etape } = session;
  return (
    etape.phase === 'tour' &&
    etape.piece !== null &&
    etape.lanceA !== null &&
    !toucherTropRapproche(etape.lanceA, maintenant)
  );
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
