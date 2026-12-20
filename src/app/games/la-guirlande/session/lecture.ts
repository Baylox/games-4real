import { nombreDeManches } from '../domaine/configuration';
import {
  pointsDeLaPartie,
  POINTS_DU_DERNIER_EN_LICE,
  POINTS_PAR_PAPILLOTE_JUSTE,
} from '../domaine/points';
import { exigerPhase } from './phase';
import type { SessionGuirlande } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

export interface LigneDeManche extends JoueurVisible {
  /** Papillotes rejouées justes dans la manche. */
  readonly justes: number;
  /** Les points du dernier en lice, 0 pour les autres. */
  readonly bonus: number;
  readonly points: number;
}

export interface ResultatManche {
  readonly dernier: JoueurVisible;
  /** Nombre de papillotes de la guirlande quand la manche s'est arrêtée. */
  readonly longueur: number;
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly LigneDeManche[];
  readonly derniere: boolean;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly points: number;
  /** Nombre de manches finies en dernier en lice. */
  readonly derniersEnLice: number;
  /** Vrai pour le ou les joueurs qui ont le plus de points. */
  readonly gagnant: boolean;
}

export interface ResultatPartie {
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly ResultatJoueur[];
}

export function joueurEnCours(session: SessionGuirlande): JoueurVisible {
  return visible(session, session.joueur);
}

export function resultatDeLaManche(session: SessionGuirlande): ResultatManche {
  exigerPhase(session, 'bilan');
  const { justes, dernier } = session.manchesJouees[session.manche - 1];
  return {
    dernier: visible(session, dernier),
    longueur: session.guirlande.length,
    joueurs: justes.map((nombre, id) => {
      const bonus = id === dernier ? POINTS_DU_DERNIER_EN_LICE : 0;
      return {
        ...visible(session, id),
        justes: nombre,
        bonus,
        points: nombre * POINTS_PAR_PAPILLOTE_JUSTE + bonus,
      };
    }),
    derniere: session.manche >= nombreDeManches(session.configuration),
  };
}

export function resultatDeLaPartie(session: SessionGuirlande): ResultatPartie {
  exigerPhase(session, 'fin');
  const { prenoms } = session.configuration;
  const points = pointsDeLaPartie(prenoms.length, session.manchesJouees);
  const meilleur = Math.max(...points);
  return {
    joueurs: prenoms.map((prenom, id) => ({
      id,
      prenom,
      points: points[id],
      derniersEnLice: session.manchesJouees.filter((bilan) => bilan.dernier === id).length,
      gagnant: points[id] === meilleur,
    })),
  };
}

function visible(session: SessionGuirlande, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
