import { cibleDeLaManche } from '../domaine/cible';
import { classerLaManche, pointsDeLaPartie } from '../domaine/points';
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
  readonly rang: number;
  readonly points: number;
  readonly pile: boolean;
}

export interface ResultatManche {
  /** La cible de la manche, en secondes. */
  readonly cible: number;
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly LigneDeManche[];
  /** Les plus proches de la cible, ex æquo compris, dans l'ordre de la tablée. */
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
  const places = classerLaManche(ecarts);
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
  const ecartsDesManches = session.manchesJouees.map((temps, rang) =>
    temps.map((valeur) => ecartALaCible(valeur, cibleDeLaManche(rang + 1, cibles))),
  );
  const points = pointsDeLaPartie(prenoms.length, ecartsDesManches);
  const meilleur = Math.max(...points);
  return {
    joueurs: prenoms.map((prenom, id) => ({
      id,
      prenom,
      points: points[id],
      piles: ecartsDesManches.filter((ecarts) => classerLaManche(ecarts)[id].pile).length,
      gagnant: points[id] === meilleur,
    })),
  };
}

function visible(session: SessionChrono, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
