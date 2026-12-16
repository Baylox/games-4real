import { capitaineDeLaManche } from '../domaine/capitaine';
import { validerConfiguration } from '../domaine/configuration';
import { distribuerNumeros } from '../domaine/numeros';
import { descendre, monter, ordreInitial } from '../domaine/rangement';
import { tirerTheme } from '../domaine/themes';
import type { Alea, Configuration, Theme } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionDe1A10 } from './types';

export function demarrerSession(
  configuration: Configuration,
  themes: readonly Theme[],
  themesJoues: readonly string[],
  alea: Alea,
): SessionDe1A10 {
  validerConfiguration(configuration);
  const nombreJoueurs = configuration.prenoms.length;
  const tirage = tirerTheme(themes, themesJoues, alea);
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    manche: 1,
    theme: tirage.theme,
    themesJoues: tirage.themesJoues,
    numeros: distribuerNumeros(nombreJoueurs, alea),
    manchesJouees: [],
    etape: { phase: 'lecture', joueur: capitaineDeLaManche(1, nombreJoueurs), vu: false },
  };
}

/** Le joueur qui tient le téléphone a affiché son numéro. */
export function voirNumero(session: SessionDe1A10): SessionDe1A10 {
  const etape = exigerPhase(session, 'lecture');
  return etape.vu ? session : { ...session, etape: { ...etape, vu: true } };
}

/**
 * Le téléphone passe au voisin, à partir du capitaine. Quand il a fait le tour de la table,
 * chacun connaît son numéro : place aux réponses.
 */
export function joueurSuivant(session: SessionDe1A10): SessionDe1A10 {
  const etape = exigerPhase(session, 'lecture');
  if (!etape.vu) {
    throw new ErreurSession('NUMERO_PAS_VU');
  }
  const nombreJoueurs = session.configuration.prenoms.length;
  const suivant = (etape.joueur + 1) % nombreJoueurs;
  if (suivant === capitaineDeLaManche(session.manche, nombreJoueurs)) {
    return { ...session, etape: { phase: 'reponses' } };
  }
  return { ...session, etape: { phase: 'lecture', joueur: suivant, vu: false } };
}

/** Tout le monde a parlé : le capitaine reprend le téléphone pour ranger les joueurs. */
export function passerAuRangement(session: SessionDe1A10): SessionDe1A10 {
  exigerPhase(session, 'reponses');
  return {
    ...session,
    etape: { phase: 'rangement', ordre: ordreInitial(session.configuration.prenoms.length) },
  };
}

export function monterJoueur(session: SessionDe1A10, place: number): SessionDe1A10 {
  return deplacer(session, place, monter);
}

export function descendreJoueur(session: SessionDe1A10, place: number): SessionDe1A10 {
  return deplacer(session, place, descendre);
}

/** Le capitaine valide son ordre : la manche est jouée, les numéros peuvent être dévoilés. */
export function validerLOrdre(session: SessionDe1A10): SessionDe1A10 {
  const etape = exigerPhase(session, 'rangement');
  return {
    ...session,
    manchesJouees: [
      ...session.manchesJouees,
      { ordre: [...etape.ordre], numeros: [...session.numeros] },
    ],
    etape: { phase: 'revelation' },
  };
}

/** Après la dernière manche, l'écran de fin ; sinon nouveau capitaine, nouveau thème, nouveaux numéros. */
export function mancheSuivante(
  session: SessionDe1A10,
  themes: readonly Theme[],
  alea: Alea,
): SessionDe1A10 {
  exigerPhase(session, 'revelation');
  if (session.manche >= session.configuration.manches) {
    return { ...session, etape: { phase: 'fin' } };
  }
  const nombreJoueurs = session.configuration.prenoms.length;
  const manche = session.manche + 1;
  const tirage = tirerTheme(themes, session.themesJoues, alea);
  return {
    ...session,
    manche,
    theme: tirage.theme,
    themesJoues: tirage.themesJoues,
    numeros: distribuerNumeros(nombreJoueurs, alea),
    etape: { phase: 'lecture', joueur: capitaineDeLaManche(manche, nombreJoueurs), vu: false },
  };
}

export function rejouer(
  session: SessionDe1A10,
  themes: readonly Theme[],
  alea: Alea,
): SessionDe1A10 {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, themes, session.themesJoues, alea);
}

function deplacer(
  session: SessionDe1A10,
  place: number,
  deplacement: (ordre: readonly number[], place: number) => readonly number[],
): SessionDe1A10 {
  const etape = exigerPhase(session, 'rangement');
  const ordre = deplacement(etape.ordre, place);
  return ordre === etape.ordre ? session : { ...session, etape: { phase: 'rangement', ordre } };
}
