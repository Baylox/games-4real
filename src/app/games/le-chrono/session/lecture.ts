import { cibleDeLaManche } from '../domaine/cible';
import {
  classerLaManche,
  classerLesTemps,
  depassementsDeLaManche,
  pointsDeLaPartie,
} from '../domaine/points';
import { ecartALaCible } from '../domaine/temps';
import { exigerPhase } from './phase';
import type { SessionChrono } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

export interface LigneDeManche extends JoueurVisible {
  /** Le temps de l'essai, en centièmes. */
  readonly temps: number;
  /** L'écart à la cible, en centièmes. */
  readonly ecart: number;
  /** `null` pour qui a dépassé la cible avec « Sans dépasser » : il n'est pas classé. */
  readonly rang: number | null;
  readonly points: number;
  readonly pile: boolean;
}

export interface ResultatManche {
  /** La cible de la manche, en secondes. */
  readonly cible: number;
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly LigneDeManche[];
  /**
   * Les plus proches de la cible, ex æquo compris, dans l'ordre de la tablée. Vide si tout le
   * monde a dépassé la cible avec « Sans dépasser ».
   */
  readonly premiers: readonly JoueurVisible[];
  readonly derniere: boolean;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly points: number;
  /** Nombre de « pile » de la partie. */
  readonly piles: number;
  /** Vrai pour le ou les joueurs qui ont le plus de points. */
  readonly gagnant: boolean;
}

export interface ResultatPartie {
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly ResultatJoueur[];
}

export function joueurEnCours(session: SessionChrono): JoueurVisible {
  return visible(session, session.joueur);
}

export function cibleEnCours(session: SessionChrono): number {
  return cibleDeLaManche(session.manche, session.configuration.cibles);
}

export function resultatDeLaManche(session: SessionChrono): ResultatManche {
  exigerPhase(session, 'revelation');
  const cible = cibleEnCours(session);
  const temps = session.manchesJouees[session.manche - 1];
  const ecarts = temps.map((valeur) => ecartALaCible(valeur, cible));
  const places = classerLesTemps(temps, cible, sansDepasser(session));
  const joueurs = temps.map((valeur, id) => ({
    ...visible(session, id),
    temps: valeur,
    ecart: ecarts[id],
    ...places[id],
  }));
  return {
    cible,
    joueurs,
    premiers: joueurs.filter((joueur) => joueur.rang === 1).map(({ id }) => visible(session, id)),
    derniere: session.manche >= session.configuration.manches,
  };
}

export function resultatDeLaPartie(session: SessionChrono): ResultatPartie {
  exigerPhase(session, 'fin');
  const { prenoms, cibles } = session.configuration;
  const avecLOption = sansDepasser(session);
  const ecartsDesManches: number[][] = [];
  const depassesDesManches: boolean[][] = [];
  session.manchesJouees.forEach((temps, rang) => {
    const cible = cibleDeLaManche(rang + 1, cibles);
    ecartsDesManches.push(temps.map((valeur) => ecartALaCible(valeur, cible)));
    depassesDesManches.push(depassementsDeLaManche(temps, cible, avecLOption));
  });
  const points = pointsDeLaPartie(prenoms.length, ecartsDesManches, depassesDesManches);
  const meilleur = Math.max(...points);
  const placesDesManches = ecartsDesManches.map((ecarts, manche) =>
    classerLaManche(ecarts, depassesDesManches[manche]),
  );
  return {
    joueurs: prenoms.map((prenom, id) => ({
      id,
      prenom,
      points: points[id],
      piles: placesDesManches.filter((places) => places[id].pile).length,
      gagnant: points[id] === meilleur,
    })),
  };
}

/** L'option « Sans dépasser » : absente des parties enregistrées avant elle, donc désactivée. */
export function sansDepasser(session: SessionChrono): boolean {
  return session.configuration.sansDepasser === true;
}

function visible(session: SessionChrono, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
