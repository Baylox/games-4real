import {
  explosionsParJoueur,
  POINTS_PAR_EXPLOSION_EVITEE,
  pointsDeLaPartie,
} from '../domaine/points';
import { joueurSuivant } from '../domaine/passage';
import { exigerPhase } from './phase';
import type { SessionBombe } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

export interface ResultatManche {
  /** Celui qui tenait le téléphone quand la bombe a explosé. */
  readonly perdant: JoueurVisible;
  /** Tous les autres, dans l'ordre de la tablée. */
  readonly gagnants: readonly JoueurVisible[];
  /** Ce que marque chacun des gagnants de la manche. */
  readonly points: number;
  readonly derniere: boolean;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly explosions: number;
  readonly points: number;
  /** Vrai pour le ou les joueurs qui ont le plus de points. */
  readonly gagnant: boolean;
}

export interface ResultatPartie {
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly ResultatJoueur[];
}

export function joueurEnCours(session: SessionBombe): JoueurVisible {
  return visible(session, session.joueur);
}

/** Celui à qui le joueur en cours donnera le téléphone. */
export function joueurAVenir(session: SessionBombe): JoueurVisible {
  return visible(session, joueurSuivant(session.joueur, session.configuration.prenoms.length));
}

/** Le thème ne se lit qu'une fois la mèche allumée : personne n'y réfléchit en avance. */
export function themeDeLaManche(session: SessionBombe): string {
  exigerPhase(session, 'meche');
  return session.theme;
}

export function resultatDeLaManche(session: SessionBombe): ResultatManche {
  exigerPhase(session, 'explosion');
  const { prenoms, manches } = session.configuration;
  return {
    perdant: visible(session, session.joueur),
    gagnants: prenoms
      .map((_, id) => visible(session, id))
      .filter((joueur) => joueur.id !== session.joueur),
    points: POINTS_PAR_EXPLOSION_EVITEE,
    derniere: session.manche >= manches,
  };
}

export function resultatDeLaPartie(session: SessionBombe): ResultatPartie {
  exigerPhase(session, 'fin');
  const nombre = session.configuration.prenoms.length;
  const explosions = explosionsParJoueur(nombre, session.explosions);
  const points = pointsDeLaPartie(nombre, session.explosions);
  const meilleur = Math.max(...points);
  return {
    joueurs: session.configuration.prenoms.map((prenom, id) => ({
      id,
      prenom,
      explosions: explosions[id],
      points: points[id],
      gagnant: points[id] === meilleur,
    })),
  };
}

function visible(session: SessionBombe, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
