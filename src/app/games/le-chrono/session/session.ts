import { validerConfiguration } from '../domaine/configuration';
import { mesurer } from '../domaine/temps';
import type { Configuration, ConfigurationEnregistree } from '../domaine/types';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionChrono } from './types';

/**
 * Le déroulé d'une partie. Aucun hasard : chaque manche se joue dans l'ordre de la tablée, et sa
 * cible ne dépend que de son numéro. Les heures viennent de l'horloge de l'appelant.
 */

export function demarrerSession(configuration: Configuration): SessionChrono {
  validerConfiguration(configuration);
  const copie: Configuration = { ...configuration, prenoms: [...configuration.prenoms] };
  return {
    version: VERSION_SESSION,
    configuration: copie,
    manche: 1,
    manchesJouees: [],
    ...nouvelleManche(copie),
  };
}

/** « C’est moi » : le joueur à qui l'on a passé le téléphone voit la cible. */
export function cEstMoi(session: SessionChrono): SessionChrono {
  exigerPhase(session, 'passage');
  return { ...session, etape: { phase: 'essai', interrompu: false } };
}

/** « Partir » : le chrono part, son heure de départ est gardée. */
export function partir(session: SessionChrono, maintenant: number): SessionChrono {
  exigerPhase(session, 'essai');
  return { ...session, etape: { phase: 'chrono', depart: maintenant } };
}

/**
 * « Stop » : le temps du joueur est retenu, au centième. Le téléphone passe au suivant de la
 * tablée ; après le dernier, la manche est révélée.
 */
export function arreter(session: SessionChrono, maintenant: number): SessionChrono {
  const { depart } = exigerPhase(session, 'chrono');
  const temps = session.temps.map((valeur, id) =>
    id === session.joueur ? mesurer(depart, maintenant) : valeur,
  );
  if (session.joueur + 1 < session.configuration.prenoms.length) {
    return { ...session, temps, joueur: session.joueur + 1, etape: { phase: 'passage' } };
  }
  const complets = temps.map((valeur) => valeur ?? 0);
  return {
    ...session,
    temps,
    manchesJouees: [...session.manchesJouees, complets],
    etape: { phase: 'revelation' },
  };
}

/**
 * Un essai qui n'a pas pu être fini honnêtement (page rechargée, écran quitté) : il est annulé et
 * recommence à « Partir ». Hors du chrono, rien ne change.
 */
export function interrompre(session: SessionChrono): SessionChrono {
  if (session.etape.phase !== 'chrono') {
    return session;
  }
  return { ...session, etape: { phase: 'essai', interrompu: true } };
}

/** Après la révélation : la manche suivante, ou l'écran de fin après la dernière. */
export function mancheSuivante(session: SessionChrono): SessionChrono {
  exigerPhase(session, 'revelation');
  if (session.manche >= session.configuration.manches) {
    return { ...session, etape: { phase: 'fin' } };
  }
  return { ...session, manche: session.manche + 1, ...nouvelleManche(session.configuration) };
}

/** Une partie neuve aux mêmes réglages, sans l'ancien choix des cibles : 10, 15, 20 secondes. */
export function rejouer(session: SessionChrono): SessionChrono {
  exigerPhase(session, 'fin');
  return demarrerSession(sansAncienneSerie(session.configuration));
}

function sansAncienneSerie(configuration: ConfigurationEnregistree): Configuration {
  const copie: {
    -readonly [Cle in keyof ConfigurationEnregistree]: ConfigurationEnregistree[Cle];
  } = { ...configuration };
  delete copie.cibles;
  return copie;
}

function nouvelleManche(configuration: Configuration) {
  return {
    joueur: 0,
    temps: configuration.prenoms.map(() => null),
    etape: { phase: 'passage' },
  } as const satisfies Partial<SessionChrono>;
}
