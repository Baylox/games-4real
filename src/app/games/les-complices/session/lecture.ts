import type { Camp, Paire } from '../domaine/types';
import { estLaBonnePaire, meilleursBluffs, verdict } from '../domaine/verdict';
import { exigerPhase } from './phase';
import { estLeDernier } from './session';
import type { SessionComplices } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

/** La carte d'un joueur, pour ses seuls yeux. Rien n'y dit qui est l'autre complice. */
export interface CarteVisible {
  readonly joueur: JoueurVisible;
  readonly complice: boolean;
  readonly alibi: string;
}

export interface QuestionVisible {
  /** À partir de 1. */
  readonly numero: number;
  /** Combien de consignes dans la partie. */
  readonly nombre: number;
  readonly texte: string;
  readonly premier: JoueurVisible;
}

export interface VoteVisible {
  readonly votant: JoueurVisible;
  /** Toute la tablée, votant compris : la même liste pour tous. */
  readonly joueurs: readonly JoueurVisible[];
  readonly dernier: boolean;
}

export interface CompliceRaconte {
  readonly joueur: JoueurVisible;
  /** Vrai s'il a trouvé l'autre. */
  readonly trouve: boolean;
  /** Les prénoms qu'il a touchés, sans le sien. */
  readonly touches: readonly JoueurVisible[];
}

export interface BluffRaconte {
  readonly joueur: JoueurVisible;
  /** Les complices qui l'ont pris pour l'autre. */
  readonly trompes: readonly JoueurVisible[];
  /** Combien d'autres innocents l'ont soupçonné. */
  readonly soupcons: number;
}

export interface JoueurRaconte {
  readonly joueur: JoueurVisible;
  readonly complice: boolean;
  readonly alibi: string;
  readonly touches: readonly JoueurVisible[];
}

export interface RecitDeLaPartie {
  readonly vainqueur: Camp;
  readonly complices: readonly CompliceRaconte[];
  readonly alibiCommun: string;
  /** Les innocents qui ont trouvé la paire. */
  readonly temoins: readonly JoueurVisible[];
  readonly bluffs: readonly BluffRaconte[];
  readonly joueurs: readonly JoueurRaconte[];
}

export function carteDe(session: SessionComplices, joueur: number): CarteVisible {
  return {
    joueur: visible(session, joueur),
    complice: session.complices.includes(joueur),
    alibi: session.alibis[joueur],
  };
}

export function questionEnCours(session: SessionComplices): QuestionVisible {
  const { numero } = exigerPhase(session, 'question');
  return {
    numero: numero + 1,
    nombre: session.questions.length,
    texte: session.questions[numero],
    premier: visible(session, session.premiers[numero]),
  };
}

/** Celui qui vote ne voit ni les votes des autres, ni aucun camp. */
export function voteEnCours(session: SessionComplices): VoteVisible {
  const { joueur } = exigerPhase(session, 'vote');
  return {
    votant: visible(session, joueur),
    joueurs: tablee(session),
    dernier: estLeDernier(session, joueur),
  };
}

export function tablee(session: SessionComplices): JoueurVisible[] {
  return session.configuration.prenoms.map((prenom, id) => ({ id, prenom }));
}

/** Toute la partie à livre ouvert, une fois finie. */
export function recitDeLaPartie(session: SessionComplices): RecitDeLaPartie {
  exigerPhase(session, 'fin');
  const { complices, alibis } = session;
  const votes = session.votes as readonly Paire[];
  const { vainqueur, temoins } = verdict(complices, votes);
  const voir = (id: number): JoueurVisible => visible(session, id);
  return {
    vainqueur,
    complices: complices.map((id) => ({
      joueur: voir(id),
      trouve: estLaBonnePaire(complices, votes[id]),
      touches: votes[id].filter((touche) => touche !== id).map(voir),
    })),
    alibiCommun: alibis[complices[0]],
    temoins: temoins.map(voir),
    bluffs: meilleursBluffs(complices, votes).map(({ joueur, trompes, soupcons }) => ({
      joueur: voir(joueur),
      trompes: trompes.map(voir),
      soupcons,
    })),
    joueurs: votes.map((touches, id) => ({
      ...carteDe(session, id),
      touches: touches.map(voir),
    })),
  };
}

function visible(session: SessionComplices, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
