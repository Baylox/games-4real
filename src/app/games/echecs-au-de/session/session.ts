import {
  adversaire,
  avecRestant,
  restantApresRechargement,
  restantsPendantLeTour,
} from '../../la-pendule/domaine/horloge';
import { inverserLesCouleurs, validerConfiguration } from '../domaine/configuration';
import { tirerPiece, tirerUneAutrePiece } from '../domaine/de';
import { toucherTropRapproche } from '../domaine/toucher';
import type { Configuration } from '../domaine/types';
import { ErreurSession } from './erreurs';
import {
  VERSION_SESSION,
  type Declaration,
  type EtapeDe,
  type Instant,
  type Moment,
  type Phase,
  type SessionEchecsAuDe,
} from './types';

/**
 * Le déroulé d'une partie. Le téléphone tire la pièce à jouer ; le coup, la prise du roi,
 * l'abandon et la nulle se voient sur l'échiquier. Avec la pendule, il compte aussi le temps,
 * exactement comme La pendule d’échecs (`la-pendule/domaine/horloge`) : celui du joueur au trait
 * s'écoule pendant tout son tour, lancer et relances compris. Le hasard et l'heure viennent de
 * l'appelant.
 */

const MS_PAR_MINUTE = 60_000;
const MS_PAR_SECONDE = 1_000;

const instantDe = (moment: Moment): Instant =>
  typeof moment === 'number' ? { murale: moment, monotone: moment } : moment;

const avecLaPendule = (session: SessionEchecsAuDe): boolean =>
  session.configuration.avecPendule === true;

export function demarrerSession(configuration: Configuration): SessionEchecsAuDe {
  validerConfiguration(configuration);
  const copie: Configuration = {
    ...configuration,
    prenoms: [...configuration.prenoms],
    ...(configuration.minutes === undefined ? {} : { minutes: [...configuration.minutes] }),
  };
  if (copie.avecPendule === true) {
    return {
      version: VERSION_SESSION,
      configuration: copie,
      tours: 0,
      restants: (copie.minutes ?? []).map((minutes) => minutes * MS_PAR_MINUTE),
      etape: { phase: 'pret' },
    };
  }
  return {
    version: VERSION_SESSION,
    configuration: copie,
    tours: 0,
    etape: { phase: 'tour', joueur: 0, piece: null, lanceA: null },
  };
}

/** « Commencer », avec la pendule : les blancs ont le trait, leur temps se met à couler. */
export function commencer(session: SessionEchecsAuDe, moment: Moment): SessionEchecsAuDe {
  exigerPhase(session, 'pret');
  return {
    ...session,
    etape: { phase: 'tour', joueur: 0, piece: null, lanceA: null, debut: instantDe(moment) },
  };
}

/** Les temps restants à cet instant, avec la pendule ; `null` sans elle. */
export function restantsA(session: SessionEchecsAuDe, moment: Moment): number[] | null {
  const { etape, restants } = session;
  if (!avecLaPendule(session) || restants === undefined) {
    return null;
  }
  if (etape.phase !== 'tour' || etape.debut === undefined) {
    return [...restants];
  }
  return restantsPendantLeTour(restants, etape.joueur, etape.debut, instantDe(moment));
}

/**
 * « Lancer le dé » : la pièce à jouer est tirée, une fois par tour. Un second lancer pendant le
 * même tour, ou hors d'un tour, est ignoré. Ignoré aussi moins d'une demi-seconde après « Coup
 * joué » : un double toucher sur « Coup joué » ne lance pas le dé de l'adversaire. Avec la pendule,
 * un lancer après la chute du temps la constate.
 */
export function lancerLeDe(
  session: SessionEchecsAuDe,
  alea: () => number,
  maintenant: Moment,
): SessionEchecsAuDe {
  const chute = constaterChute(session, maintenant);
  if (chute !== session) {
    return chute;
  }
  const { etape } = session;
  const { murale } = instantDe(maintenant);
  if (
    etape.phase !== 'tour' ||
    etape.piece !== null ||
    (etape.coupJoueA !== undefined && toucherTropRapproche(etape.coupJoueA, murale))
  ) {
    return session;
  }
  return {
    ...session,
    etape: {
      phase: 'tour',
      joueur: etape.joueur,
      piece: tirerPiece(alea),
      lanceA: murale,
      ...(etape.debut === undefined ? {} : { debut: etape.debut }),
    },
  };
}

/**
 * « Relancer » : aucune pièce du type tiré ne peut bouger (le téléphone ne voit pas l'échiquier,
 * le joueur le lui dit). La pièce tirée rejoint les pièces écartées de ce tour, et le dé tire une
 * pièce pas encore écartée ; le même joueur garde le trait, son temps continue de couler, et aucun
 * tour n'est compté. Ignoré comme « Coup joué » (voir `toucherAccepte`), et quand les six pièces
 * sont écartées.
 */
export function relancer(
  session: SessionEchecsAuDe,
  alea: () => number,
  maintenant: Moment,
): SessionEchecsAuDe {
  const chute = constaterChute(session, maintenant);
  if (chute !== session) {
    return chute;
  }
  const { etape } = session;
  const { murale } = instantDe(maintenant);
  if (etape.phase !== 'tour' || etape.piece === null || !toucherAccepte(session, murale)) {
    return session;
  }
  const ecartees = [...(etape.ecartees ?? []), etape.piece];
  const piece = tirerUneAutrePiece(alea, ecartees);
  if (piece === null) {
    return session;
  }
  return { ...session, etape: { ...etape, piece, lanceA: murale, ecartees } };
}

/**
 * « Coup joué » : le joueur a joué la pièce tirée, le trait passe à l'adversaire. Avec la pendule,
 * son temps s'arrête, l'ajout réglé s'y ajoute, et le temps de l'adversaire se met à couler ; un
 * « Coup joué » après la chute du temps fait perdre.
 */
export function coupJoue(session: SessionEchecsAuDe, maintenant: Moment): SessionEchecsAuDe {
  const chute = constaterChute(session, maintenant);
  if (chute !== session) {
    return chute;
  }
  const { etape } = session;
  const instant = instantDe(maintenant);
  if (etape.phase !== 'tour' || !toucherAccepte(session, instant.murale)) {
    return session;
  }
  const restants = restantsA(session, instant);
  const ajout = (session.configuration.ajout ?? 0) * MS_PAR_SECONDE;
  return {
    ...session,
    tours: session.tours + 1,
    ...(restants === null
      ? {}
      : { restants: avecRestant(restants, etape.joueur, restants[etape.joueur] + ajout) }),
    etape: {
      phase: 'tour',
      joueur: adversaire(etape.joueur),
      piece: null,
      lanceA: null,
      coupJoueA: instant.murale,
      ...(restants === null ? {} : { debut: instant }),
    },
  };
}

/**
 * Faux sans pièce tirée, et moins d'une demi-seconde après le dernier lancer ou la dernière
 * relance : un double toucher ne fait ni sauter un tour, ni relancer deux fois.
 */
function toucherAccepte(session: SessionEchecsAuDe, murale: number): boolean {
  const { etape } = session;
  return (
    etape.phase === 'tour' &&
    etape.piece !== null &&
    etape.lanceA !== null &&
    !toucherTropRapproche(etape.lanceA, murale)
  );
}

/** Avec la pendule, si le temps du joueur au trait est tombé à zéro, il a perdu. */
export function constaterChute(session: SessionEchecsAuDe, moment: Moment): SessionEchecsAuDe {
  const { etape } = session;
  const restants = restantsA(session, moment);
  if (etape.phase !== 'tour' || restants === null || restants[etape.joueur] > 0) {
    return session;
  }
  return perduAuTemps(session, etape.joueur);
}

/**
 * « Pause », avec la pendule : les deux temps s'arrêtent, le dé du tour est gardé. Si le temps
 * était déjà tombé, la partie est perdue. Sans la pendule, il n'y a rien à arrêter.
 */
export function mettreEnPause(session: SessionEchecsAuDe, moment: Moment): SessionEchecsAuDe {
  const etape = exigerPhase(session, 'tour');
  const restants = restantsA(session, moment);
  if (restants === null) {
    return session;
  }
  const chute = constaterChute(session, moment);
  if (chute !== session) {
    return chute;
  }
  const { joueur, piece, lanceA, ecartees } = etape;
  return {
    ...session,
    restants,
    etape: {
      phase: 'pause',
      joueur,
      piece,
      lanceA,
      ...(ecartees === undefined ? {} : { ecartees }),
      apresRechargement: false,
    },
  };
}

/** « Reprendre » : le temps du joueur au trait repart, avec le dé de son tour. */
export function reprendre(session: SessionEchecsAuDe, moment: Moment): SessionEchecsAuDe {
  const { joueur, piece, lanceA, ecartees } = exigerPhase(session, 'pause');
  return {
    ...session,
    etape: {
      phase: 'tour',
      joueur,
      piece,
      lanceA,
      ...(ecartees === undefined ? {} : { ecartees }),
      debut: instantDe(moment),
    },
  };
}

/**
 * Un tour trouvé en cours à l'ouverture de l'écran (page rechargée, écran quitté puis repris).
 * Avec la pendule, comme à La pendule d’échecs : le temps écoulé depuis son début, à l'heure
 * murale `murale`, est décompté et la partie revient en pause, ou est perdue si le temps est tombé.
 * Sans la pendule, rien ne change : le même joueur a toujours le trait, avec la même pièce.
 */
export function interrompre(session: SessionEchecsAuDe, murale: number): SessionEchecsAuDe {
  const { etape, restants } = session;
  if (
    !avecLaPendule(session) ||
    restants === undefined ||
    etape.phase !== 'tour' ||
    etape.debut === undefined
  ) {
    return session;
  }
  const restant = restantApresRechargement(restants[etape.joueur], etape.debut, murale);
  if (restant <= 0) {
    return perduAuTemps(session, etape.joueur);
  }
  const { joueur, piece, lanceA, ecartees } = etape;
  return {
    ...session,
    restants: avecRestant(restants, joueur, restant),
    etape: {
      phase: 'pause',
      joueur,
      piece,
      lanceA,
      ...(ecartees === undefined ? {} : { ecartees }),
      apresRechargement: true,
    },
  };
}

/**
 * « Fin de partie » : roi pris, abandon ou nulle, vus sur l'échiquier. Avec la pendule, les temps
 * s'arrêtent : pendant un tour, à l'heure du geste, `maintenant`.
 */
export function declarerFin(
  session: SessionEchecsAuDe,
  declaration: Declaration,
  maintenant?: Moment,
): SessionEchecsAuDe {
  if (session.etape.phase === 'fin') {
    throw new ErreurSession('PHASE_INCORRECTE', 'partie déjà finie');
  }
  const restants = maintenant === undefined ? null : restantsA(session, maintenant);
  return {
    ...session,
    ...(restants === null ? {} : { restants }),
    etape: { phase: 'fin', issue: declaration },
  };
}

/** « Revanche » : les mêmes joueurs, couleurs inversées ; chacun garde son temps. */
export function revanche(session: SessionEchecsAuDe): SessionEchecsAuDe {
  exigerPhase(session, 'fin');
  return demarrerSession(inverserLesCouleurs(session.configuration));
}

function perduAuTemps(session: SessionEchecsAuDe, joueur: 0 | 1): SessionEchecsAuDe {
  return {
    ...session,
    restants: avecRestant(session.restants ?? [], joueur, 0),
    etape: { phase: 'fin', issue: { comment: 'temps', gagnant: adversaire(joueur) } },
  };
}

function exigerPhase<P extends Phase>(session: SessionEchecsAuDe, phase: P): EtapeDe<P> {
  if (session.etape.phase !== phase) {
    throw new ErreurSession(
      'PHASE_INCORRECTE',
      `${phase} attendue, ${session.etape.phase} en cours`,
    );
  }
  return session.etape as EtapeDe<P>;
}
