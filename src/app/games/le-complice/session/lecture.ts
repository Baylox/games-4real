import {
  compliceDemasque,
  detailDeLaManche,
  pointsDeLaPartie,
  voixContre,
} from '../domaine/points';
import type { DetailDesPoints } from '../domaine/points';
import { bonnesReponses } from '../domaine/questions';
import type { MancheJouee } from '../domaine/types';
import { exigerPhase } from './phase';
import type { SessionComplice } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

/** Ce que voit celui qui tient le téléphone pendant le tour des rôles : son rôle, rien d'autre. */
export interface RoleVisible extends JoueurVisible {
  readonly complice: boolean;
  readonly vu: boolean;
  /** Vrai pour le dernier joueur à lire son rôle. */
  readonly dernier: boolean;
}

export type QuizVisible =
  /** Le téléphone passe de main en main : aucune question à l'écran. */
  | { readonly passage: true; readonly joueur: JoueurVisible }
  | {
      readonly passage: false;
      readonly joueur: JoueurVisible;
      /** Rang de la question, à partir de 0. */
      readonly rang: number;
      readonly total: number;
      readonly question: string;
      readonly choix: readonly string[];
      /** Place de la bonne réponse pour le complice, `null` pour tous les autres. */
      readonly bonne: number | null;
    };

export interface ScoreVisible extends JoueurVisible {
  readonly bonnesReponses: number;
}

export interface VoteVisible {
  readonly votant: JoueurVisible;
  /** Tous les autres joueurs, avec leur score, dans l'ordre de la tablée. */
  readonly suspects: readonly ScoreVisible[];
  readonly total: number;
}

export interface CorrigeVisible {
  readonly question: string;
  readonly reponse: string;
}

export interface JoueurDevoile extends JoueurVisible, DetailDesPoints {
  /** Celui qu'il a désigné. */
  readonly suspect: JoueurVisible;
}

export interface RevelationVisible {
  readonly complice: JoueurVisible;
  /** Nombre de joueurs qui ont désigné le complice. */
  readonly voix: number;
  /** Nombre de joueurs autres que le complice. */
  readonly autres: number;
  readonly demasque: boolean;
  readonly joueurs: readonly JoueurDevoile[];
  readonly derniere: boolean;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly points: number;
  /** Nombre de manches où il était complice. */
  readonly foisComplice: number;
  /** Vrai pour le ou les joueurs qui ont le plus de points. */
  readonly gagnant: boolean;
}

export interface ResultatPartie {
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly ResultatJoueur[];
}

/** Celui qui tient le téléphone, pendant les tours des rôles, du quiz et du vote. */
export function joueurEnCours(session: SessionComplice): JoueurVisible {
  const etape = exigerPhase(session, 'roles', 'quiz', 'vote');
  return visible(session, etape.joueur);
}

export function roleDuJoueurEnCours(session: SessionComplice): RoleVisible {
  const etape = exigerPhase(session, 'roles');
  return {
    ...visible(session, etape.joueur),
    complice: etape.joueur === session.complice,
    vu: etape.vu,
    dernier: etape.joueur === session.configuration.prenoms.length - 1,
  };
}

export function quizDuJoueurEnCours(session: SessionComplice): QuizVisible {
  const etape = exigerPhase(session, 'quiz');
  const joueur = visible(session, etape.joueur);
  if (etape.question === null) {
    return { passage: true, joueur };
  }
  const question = session.questions[etape.question];
  return {
    passage: false,
    joueur,
    rang: etape.question,
    total: session.questions.length,
    question: question.question,
    choix: question.choix,
    bonne: etape.joueur === session.complice ? question.bonne : null,
  };
}

/** Les scores de la manche, une fois que tout le monde a répondu : toute la table les voit. */
export function scoresDeLaManche(session: SessionComplice): ScoreVisible[] {
  exigerPhase(session, 'scores', 'vote', 'revelation');
  return session.reponses.map((siennes, id) => ({
    ...visible(session, id),
    bonnesReponses: bonnesReponses(session.questions, siennes),
  }));
}

/** Les questions de la manche et leur bonne réponse, une fois que tout le monde a répondu. */
export function corrigeDeLaManche(session: SessionComplice): CorrigeVisible[] {
  exigerPhase(session, 'scores', 'vote', 'revelation');
  return session.questions.map(({ question, choix, bonne }) => ({
    question,
    reponse: choix[bonne],
  }));
}

/** Celui qui vote ne voit ni le complice ni les votes des autres. */
export function voteEnCours(session: SessionComplice): VoteVisible {
  const etape = exigerPhase(session, 'vote');
  return {
    votant: visible(session, etape.joueur),
    suspects: scoresDeLaManche(session).filter((joueur) => joueur.id !== etape.joueur),
    total: session.questions.length,
  };
}

export function revelationDeLaManche(session: SessionComplice): RevelationVisible {
  exigerPhase(session, 'revelation');
  const manche: MancheJouee = session.manchesJouees[session.manchesJouees.length - 1];
  const details = detailDeLaManche(manche, session.configuration);
  return {
    complice: visible(session, manche.complice),
    voix: voixContre(manche.votes, manche.complice),
    autres: manche.votes.length - 1,
    demasque: compliceDemasque(manche.votes, manche.complice),
    joueurs: details.map((detail, id) => ({
      ...visible(session, id),
      ...detail,
      suspect: visible(session, manche.votes[id]),
    })),
    derniere: session.manche >= session.configuration.manches,
  };
}

export function resultatDeLaPartie(session: SessionComplice): ResultatPartie {
  exigerPhase(session, 'fin');
  const { prenoms } = session.configuration;
  const points = pointsDeLaPartie(prenoms.length, session.manchesJouees, session.configuration);
  const meilleur = Math.max(...points);
  return {
    joueurs: prenoms.map((prenom, id) => ({
      id,
      prenom,
      points: points[id],
      foisComplice: session.manchesJouees.filter((manche) => manche.complice === id).length,
      gagnant: points[id] === meilleur,
    })),
  };
}

function visible(session: SessionComplice, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
