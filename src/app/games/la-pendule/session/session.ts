import { inverserLesCouleurs, validerConfiguration } from '../domaine/configuration';
import type { Configuration, Joueur } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type Declaration, type Instant, type SessionPendule } from './types';

/**
 * Le déroulé d'une partie. Le téléphone ne juge que le temps : le mat, l'abandon et la nulle se
 * voient sur l'échiquier et se déclarent. Les instants viennent des horloges de l'appelant.
 */

const MS_PAR_MINUTE = 60_000;
const MS_PAR_SECONDE = 1_000;

const adversaire = (joueur: Joueur): Joueur => (joueur === 0 ? 1 : 0);

export function demarrerSession(configuration: Configuration): SessionPendule {
  validerConfiguration(configuration);
  const copie: Configuration = {
    ...configuration,
    prenoms: [...configuration.prenoms],
    minutes: [...configuration.minutes],
  };
  return {
    version: VERSION_SESSION,
    configuration: copie,
    restants: copie.minutes.map((minutes) => minutes * MS_PAR_MINUTE),
    etape: { phase: 'pret' },
  };
}

/**
 * Les temps restants à cet instant : seul celui du joueur au trait s'écoule. L'horloge monotone
 * s'arrête quand le téléphone se met en veille : le temps écoulé est donc le plus grand des deux
 * écarts, monotone et mural, pour que les minutes de veille comptent aussi.
 */
export function restantsA(session: SessionPendule, instant: Instant): number[] {
  const { etape, restants } = session;
  if (etape.phase !== 'tour') {
    return [...restants];
  }
  const ecoule = Math.max(
    0,
    instant.monotone - etape.debut.monotone,
    instant.murale - etape.debut.murale,
  );
  return avecRestant(restants, etape.joueur, restants[etape.joueur] - ecoule);
}

/** « Commencer » : les blancs ont le trait. */
export function commencer(session: SessionPendule, instant: Instant): SessionPendule {
  exigerPhase(session, 'pret');
  return { ...session, etape: { phase: 'tour', joueur: 0, debut: instant } };
}

/**
 * Le joueur touche sa moitié après son coup : son temps s'arrête, l'ajout réglé s'y ajoute, et le
 * temps de l'autre part. Hors de son tour, le toucher est ignoré : un double toucher ne rend pas
 * le tour. Un toucher après la chute du temps fait perdre.
 */
export function toucher(session: SessionPendule, joueur: Joueur, instant: Instant): SessionPendule {
  const { etape } = session;
  if (etape.phase !== 'tour' || etape.joueur !== joueur) {
    return session;
  }
  const chute = constaterChute(session, instant);
  if (chute !== session) {
    return chute;
  }
  const restant = restantsA(session, instant)[joueur];
  const ajout = session.configuration.ajout * MS_PAR_SECONDE;
  return {
    ...session,
    restants: avecRestant(session.restants, joueur, restant + ajout),
    etape: { phase: 'tour', joueur: adversaire(joueur), debut: instant },
  };
}

/** Si le temps du joueur au trait est tombé à zéro, il a perdu. Sinon, rien ne change. */
export function constaterChute(session: SessionPendule, instant: Instant): SessionPendule {
  const { etape } = session;
  if (etape.phase !== 'tour' || restantsA(session, instant)[etape.joueur] > 0) {
    return session;
  }
  return perduAuTemps(session, etape.joueur);
}

/** « Pause » : les deux temps s'arrêtent. Si le temps était déjà tombé, la partie est perdue. */
export function mettreEnPause(session: SessionPendule, instant: Instant): SessionPendule {
  const { joueur } = exigerPhase(session, 'tour');
  const chute = constaterChute(session, instant);
  if (chute !== session) {
    return chute;
  }
  return {
    ...session,
    restants: restantsA(session, instant),
    etape: { phase: 'pause', joueur, apresRechargement: false },
  };
}

/** « Reprendre » : le temps du joueur au trait repart. */
export function reprendre(session: SessionPendule, instant: Instant): SessionPendule {
  const { joueur } = exigerPhase(session, 'pause');
  return { ...session, etape: { phase: 'tour', joueur, debut: instant } };
}

/**
 * Un tour trouvé en cours à l'ouverture de l'écran (page rechargée, écran quitté puis repris) :
 * le temps écoulé depuis son début, à l'heure murale `murale`, est décompté, et la partie revient
 * en pause. Si le temps est tombé entre-temps, la partie est perdue. Hors d'un tour, rien ne change.
 */
export function interrompre(session: SessionPendule, murale: number): SessionPendule {
  const { etape, restants } = session;
  if (etape.phase !== 'tour') {
    return session;
  }
  const restant = restants[etape.joueur] - Math.max(0, murale - etape.debut.murale);
  if (restant <= 0) {
    return perduAuTemps(session, etape.joueur);
  }
  return {
    ...session,
    restants: avecRestant(restants, etape.joueur, restant),
    etape: { phase: 'pause', joueur: etape.joueur, apresRechargement: true },
  };
}

/** « Fin de partie » : mat, abandon ou nulle, vus sur l'échiquier. Les temps s'arrêtent. */
export function declarerFin(
  session: SessionPendule,
  instant: Instant,
  declaration: Declaration,
): SessionPendule {
  if (session.etape.phase === 'fin') {
    throw new ErreurSession('PHASE_INCORRECTE', 'partie déjà finie');
  }
  return {
    ...session,
    restants: restantsA(session, instant),
    etape: { phase: 'fin', issue: declaration },
  };
}

/** « Revanche » : les mêmes joueurs, couleurs inversées, chacun avec son temps. */
export function revanche(session: SessionPendule): SessionPendule {
  exigerPhase(session, 'fin');
  return demarrerSession(inverserLesCouleurs(session.configuration));
}

function perduAuTemps(session: SessionPendule, joueur: Joueur): SessionPendule {
  return {
    ...session,
    restants: avecRestant(session.restants, joueur, 0),
    etape: { phase: 'fin', issue: { comment: 'temps', gagnant: adversaire(joueur) } },
  };
}

function avecRestant(restants: readonly number[], joueur: Joueur, restant: number): number[] {
  return restants.map((valeur, id) => (id === joueur ? Math.max(0, restant) : valeur));
}
