import {
  adversaire,
  avecRestant,
  restantApresRechargement,
  restantsPendantLeTour,
} from '../../la-pendule/domaine/horloge';
import { inverserLesCouleurs, validerConfiguration } from '../domaine/configuration';
import {
  accuser as accuserDansLeDuel,
  nouveauDuel,
  prendre,
  tirerLesPaires,
} from '../domaine/duel';
import { ErreurJeu } from '../domaine/erreurs';
import type { Alea, Configuration, Joueur, Piece } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import {
  VERSION_SESSION,
  type Annonce,
  type Declaration,
  type EtapeDe,
  type Instant,
  type SessionPaire,
} from './types';

/**
 * Le déroulé d'une partie. Le téléphone garde les paires, compte les prises déclarées et tranche
 * les accusations ; avec la pendule, il compte aussi le temps, exactement comme La pendule
 * d’échecs (`la-pendule/domaine/horloge`). Le mat, l'abandon et la nulle se déclarent. Les
 * instants viennent des horloges de l'appelant.
 */

const MS_PAR_MINUTE = 60_000;
const MS_PAR_SECONDE = 1_000;

/** Au début de chaque tour : ni prise déclarée, ni accusation. */
const AUCUNE_ACTION = { priseDeclaree: false, accusationFaite: false } as const;

export function demarrerSession(configuration: Configuration, alea: Alea): SessionPaire {
  validerConfiguration(configuration);
  const copie: Configuration = {
    ...configuration,
    prenoms: [...configuration.prenoms],
    minutes: [...configuration.minutes],
  };
  return {
    version: VERSION_SESSION,
    configuration: copie,
    duel: nouveauDuel(tirerLesPaires(alea), copie.toucheEnSilence === true),
    restants: copie.minutes.map((minutes) => minutes * MS_PAR_MINUTE),
    annonce: null,
    etape: { phase: 'decouverte', joueur: 0, enMain: false },
  };
}

/** « C’est moi » : le joueur tient le téléphone et peut découvrir sa paire. */
export function prendreEnMain(session: SessionPaire): SessionPaire {
  const etape = exigerDecouverte(session, false);
  return { ...session, etape: { ...etape, enMain: true } };
}

/** Le joueur a vu sa paire : le téléphone passe aux noirs, puis la partie attend « Commencer ». */
export function paireVue(session: SessionPaire): SessionPaire {
  const { joueur } = exigerDecouverte(session, true);
  return {
    ...session,
    etape: joueur === 0 ? { phase: 'decouverte', joueur: 1, enMain: false } : { phase: 'pret' },
  };
}

/** « Commencer » : les blancs ont le trait. */
export function commencer(session: SessionPaire, instant: Instant): SessionPaire {
  exigerPhase(session, 'pret');
  return { ...session, etape: { phase: 'tour', joueur: 0, debut: instant, ...AUCUNE_ACTION } };
}

/** Les temps restants à cet instant. Sans la pendule, ils ne bougent pas. */
export function restantsA(session: SessionPaire, instant: Instant): number[] {
  const { etape, restants } = session;
  if (!session.configuration.avecPendule || etape.phase !== 'tour') {
    return [...restants];
  }
  return restantsPendantLeTour(restants, etape.joueur, etape.debut, instant);
}

/**
 * Le joueur touche sa moitié pour finir son tour : le trait passe à l'autre. Hors de son tour, le
 * toucher est ignoré : un double toucher ne rend pas le tour. Avec la pendule, l'ajout réglé
 * s'ajoute à son temps, et un toucher après la chute du temps fait perdre. L'annonce de celui qui
 * reprend le trait s'efface : l'autre l'a vue pendant tout son tour.
 */
export function toucher(session: SessionPaire, joueur: Joueur, instant: Instant): SessionPaire {
  const { etape } = session;
  if (etape.phase !== 'tour' || etape.joueur !== joueur) {
    return session;
  }
  const chute = constaterChute(session, instant);
  if (chute !== session) {
    return chute;
  }
  const suivant = adversaire(joueur);
  const restants = session.configuration.avecPendule
    ? avecRestant(
        session.restants,
        joueur,
        restantsA(session, instant)[joueur] + session.configuration.ajout * MS_PAR_SECONDE,
      )
    : session.restants;
  return {
    ...session,
    restants,
    annonce: session.annonce?.joueur === suivant ? null : session.annonce,
    etape: { phase: 'tour', joueur: suivant, debut: instant, ...AUCUNE_ACTION },
  };
}

/**
 * « J’ai pris… » : `joueur` déclare, pendant son tour, la pièce qu'il vient de prendre, une seule
 * par tour : on ne sonde pas la paire adverse, et deux pièces ne se déclarent pas d'un coup. Pas
 * après une accusation dans le même tour : une prise ou une accusation, pas les deux. Si c'est la
 * deuxième pièce de la paire adverse (ou la première d'une paire fragile), il gagne.
 */
export function declarerPrise(
  session: SessionPaire,
  joueur: Joueur,
  piece: Piece,
  instant: Instant,
): SessionPaire {
  const etape = exigerSonTour(session, joueur);
  const chute = constaterChute(session, instant);
  if (chute !== session) {
    return chute;
  }
  if (etape.priseDeclaree) {
    throw new ErreurJeu('PRISE_DEJA_DECLAREE');
  }
  if (etape.accusationFaite === true) {
    throw new ErreurJeu('UNE_ACTION_PAR_TOUR');
  }
  const { duel, effet } = prendre(session.duel, joueur, piece);
  if (effet === 'paire-prise') {
    return {
      ...session,
      duel,
      restants: restantsA(session, instant),
      annonce: null,
      etape: { phase: 'fin', issue: { comment: 'paire', gagnant: joueur } },
    };
  }
  return { ...session, duel, annonce: { effet, joueur }, etape: { ...etape, priseDeclaree: true } };
}

/**
 * « J’accuse » : `joueur` nomme, pendant son tour, le type de la paire adverse. Pas après une
 * prise déclarée dans le même tour : une prise ou une accusation, pas les deux.
 */
export function accuser(
  session: SessionPaire,
  joueur: Joueur,
  piece: Piece,
  instant: Instant,
): SessionPaire {
  const etape = exigerSonTour(session, joueur);
  const chute = constaterChute(session, instant);
  if (chute !== session) {
    return chute;
  }
  if (etape.priseDeclaree) {
    throw new ErreurJeu('UNE_ACTION_PAR_TOUR');
  }
  const { duel, effet } = accuserDansLeDuel(session.duel, joueur, piece);
  const annonce: Annonce = { effet, joueur };
  return { ...session, duel, annonce, etape: { ...etape, accusationFaite: true } };
}

/** Avec la pendule, si le temps du joueur au trait est tombé à zéro, il a perdu. */
export function constaterChute(session: SessionPaire, instant: Instant): SessionPaire {
  const { etape } = session;
  if (
    !session.configuration.avecPendule ||
    etape.phase !== 'tour' ||
    restantsA(session, instant)[etape.joueur] > 0
  ) {
    return session;
  }
  return perduAuTemps(session, etape.joueur);
}

/** « Pause » : les deux temps s'arrêtent. Si le temps était déjà tombé, la partie est perdue. */
export function mettreEnPause(session: SessionPaire, instant: Instant): SessionPaire {
  const { joueur, priseDeclaree, accusationFaite = false } = exigerPhase(session, 'tour');
  const chute = constaterChute(session, instant);
  if (chute !== session) {
    return chute;
  }
  return {
    ...session,
    restants: restantsA(session, instant),
    etape: { phase: 'pause', joueur, apresRechargement: false, priseDeclaree, accusationFaite },
  };
}

/** « Reprendre » : le temps du joueur au trait repart. */
export function reprendre(session: SessionPaire, instant: Instant): SessionPaire {
  const { joueur, priseDeclaree, accusationFaite = false } = exigerPhase(session, 'pause');
  return {
    ...session,
    etape: { phase: 'tour', joueur, debut: instant, priseDeclaree, accusationFaite },
  };
}

/**
 * Un tour trouvé en cours à l'ouverture de l'écran (page rechargée, écran quitté puis repris).
 * Avec la pendule, comme à La pendule d’échecs : le temps écoulé depuis son début, à l'heure
 * murale `murale`, est décompté et la partie revient en pause, ou est perdue si le temps est tombé.
 * Sans la pendule, rien ne change : le même joueur a toujours le trait.
 */
export function interrompre(session: SessionPaire, murale: number): SessionPaire {
  const { etape, restants } = session;
  if (!session.configuration.avecPendule || etape.phase !== 'tour') {
    return session;
  }
  const restant = restantApresRechargement(restants[etape.joueur], etape.debut, murale);
  if (restant <= 0) {
    return perduAuTemps(session, etape.joueur);
  }
  return {
    ...session,
    restants: avecRestant(restants, etape.joueur, restant),
    etape: {
      phase: 'pause',
      joueur: etape.joueur,
      apresRechargement: true,
      priseDeclaree: etape.priseDeclaree,
      accusationFaite: etape.accusationFaite ?? false,
    },
  };
}

/** « Fin de partie » : mat, abandon ou nulle, vus sur l'échiquier. Les temps s'arrêtent. */
export function declarerFin(
  session: SessionPaire,
  instant: Instant,
  declaration: Declaration,
): SessionPaire {
  if (session.etape.phase === 'fin') {
    throw new ErreurSession('PHASE_INCORRECTE', 'partie déjà finie');
  }
  return {
    ...session,
    restants: restantsA(session, instant),
    annonce: null,
    etape: { phase: 'fin', issue: declaration },
  };
}

/** « Revanche » : les mêmes joueurs, couleurs inversées, et de nouvelles paires. */
export function revanche(session: SessionPaire, alea: Alea): SessionPaire {
  exigerPhase(session, 'fin');
  return demarrerSession(inverserLesCouleurs(session.configuration), alea);
}

function exigerDecouverte(session: SessionPaire, enMain: boolean): EtapeDe<'decouverte'> {
  const etape = exigerPhase(session, 'decouverte');
  if (etape.enMain !== enMain) {
    throw new ErreurSession(
      'PHASE_INCORRECTE',
      enMain ? 'le joueur doit d’abord toucher « C’est moi »' : 'le joueur tient déjà le téléphone',
    );
  }
  return etape;
}

/** Une prise ou une accusation ne se déclare que pendant la partie, et à son propre tour. */
function exigerSonTour(session: SessionPaire, joueur: Joueur): EtapeDe<'tour'> {
  const etape = exigerPhase(session, 'tour');
  if (etape.joueur !== joueur) {
    throw new ErreurJeu('HORS_DE_SON_TOUR');
  }
  return etape;
}

function perduAuTemps(session: SessionPaire, joueur: Joueur): SessionPaire {
  return {
    ...session,
    restants: avecRestant(session.restants, joueur, 0),
    annonce: null,
    etape: { phase: 'fin', issue: { comment: 'temps', gagnant: adversaire(joueur) } },
  };
}
