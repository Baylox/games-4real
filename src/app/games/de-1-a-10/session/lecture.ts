import { capitaineDeLaManche } from '../domaine/capitaine';
import {
  BONUS_DU_CAPITAINE,
  bonnesPlacesDeLaPartie,
  pointsDeLaManche,
  pointsDeLaPartie,
} from '../domaine/points';
import { bienPlaces } from '../domaine/rangement';
import { exigerPhase } from './phase';
import type { SessionDe1A10 } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

/** Le joueur qui tient le téléphone pendant la lecture : le seul dont on donne le numéro. */
export interface Lecteur extends JoueurVisible {
  readonly numero: number;
  readonly vu: boolean;
  /** Vrai pour le dernier de la table à lire son numéro. */
  readonly dernier: boolean;
  readonly capitaine: boolean;
}

export interface PlaceRevelee extends JoueurVisible {
  readonly numero: number;
  readonly bienPlace: boolean;
  /** Ce que le joueur marque dans la manche, bonus du capitaine compris. */
  readonly points: number;
}

export interface ResultatManche {
  readonly capitaine: JoueurVisible;
  /** Les joueurs dans l'ordre choisi par le capitaine. */
  readonly places: readonly PlaceRevelee[];
  /** Nombre de joueurs rangés à la bonne place. */
  readonly bienPlaces: number;
  readonly sansFaute: boolean;
  /** Ce que marque en plus le capitaine pour un ordre sans faute. */
  readonly bonus: number;
  readonly derniere: boolean;
  /** Le capitaine de la manche suivante, `null` après la dernière manche. */
  readonly capitaineSuivant: JoueurVisible | null;
}

export interface ResultatJoueur extends JoueurVisible {
  /** Nombre de manches où le joueur a été rangé à la bonne place. */
  readonly bonnesPlaces: number;
  readonly points: number;
  /** Vrai pour le ou les joueurs qui ont le plus de points. */
  readonly gagnant: boolean;
}

export interface ResultatPartie {
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly ResultatJoueur[];
}

export function capitaine(session: SessionDe1A10): JoueurVisible {
  return visible(session, positionDuCapitaine(session));
}

/** Toute la table, dans l'ordre de la tablée. */
export function joueurs(session: SessionDe1A10): JoueurVisible[] {
  return session.configuration.prenoms.map((_, id) => visible(session, id));
}

/** Un numéro ne se lit que pendant la lecture, et seulement celui du joueur qui tient le téléphone. */
export function lecteur(session: SessionDe1A10): Lecteur {
  const etape = exigerPhase(session, 'lecture');
  const nombreJoueurs = session.configuration.prenoms.length;
  const premier = positionDuCapitaine(session);
  return {
    ...visible(session, etape.joueur),
    numero: session.numeros[etape.joueur],
    vu: etape.vu,
    dernier: (etape.joueur + 1) % nombreJoueurs === premier,
    capitaine: etape.joueur === premier,
  };
}

/** Les joueurs dans l'ordre que le capitaine est en train de composer : sans aucun numéro. */
export function joueursARanger(session: SessionDe1A10): JoueurVisible[] {
  return exigerPhase(session, 'rangement').ordre.map((id) => visible(session, id));
}

export function resultatDeLaManche(session: SessionDe1A10): ResultatManche {
  exigerPhase(session, 'revelation');
  const manche = session.manchesJouees[session.manchesJouees.length - 1];
  const premier = positionDuCapitaine(session);
  const justes = bienPlaces(manche.ordre, manche.numeros);
  const points = pointsDeLaManche(manche, premier);
  const derniere = session.manche >= session.configuration.manches;
  const nombreJoueurs = session.configuration.prenoms.length;
  return {
    capitaine: visible(session, premier),
    places: manche.ordre.map((id) => ({
      ...visible(session, id),
      numero: manche.numeros[id],
      bienPlace: justes[id],
      points: points[id],
    })),
    bienPlaces: justes.filter(Boolean).length,
    sansFaute: justes.every(Boolean),
    bonus: BONUS_DU_CAPITAINE,
    derniere,
    capitaineSuivant: derniere
      ? null
      : visible(session, capitaineDeLaManche(session.manche + 1, nombreJoueurs)),
  };
}

export function resultatDeLaPartie(session: SessionDe1A10): ResultatPartie {
  exigerPhase(session, 'fin');
  const nombreJoueurs = session.configuration.prenoms.length;
  const points = pointsDeLaPartie(nombreJoueurs, session.manchesJouees);
  const bonnesPlaces = bonnesPlacesDeLaPartie(nombreJoueurs, session.manchesJouees);
  const meilleur = Math.max(...points);
  return {
    joueurs: session.configuration.prenoms.map((prenom, id) => ({
      id,
      prenom,
      bonnesPlaces: bonnesPlaces[id],
      points: points[id],
      gagnant: points[id] === meilleur,
    })),
  };
}

function positionDuCapitaine(session: SessionDe1A10): number {
  return capitaineDeLaManche(session.manche, session.configuration.prenoms.length);
}

function visible(session: SessionDe1A10, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
