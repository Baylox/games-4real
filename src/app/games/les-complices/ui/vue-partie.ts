import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import type { Camp } from '../domaine/types';
import {
  carteDe,
  questionEnCours,
  recitDeLaPartie,
  tablee,
  voteEnCours,
  type JoueurVisible,
} from '../session/lecture';
import type { SessionComplices } from '../session/types';

/** Un prénom ne va jamais sans sa couleur. */
export type JoueurAffiche = JoueurVisible & { readonly teinte: Teinte };

export interface PiegeAffiche {
  readonly joueur: JoueurAffiche;
  readonly alibi: string;
  readonly trompes: readonly JoueurAffiche[];
}

export interface JoueurRaconteAffiche {
  readonly joueur: JoueurAffiche;
  readonly complice: boolean;
  readonly alibi: string;
  readonly touches: readonly JoueurAffiche[];
}

interface CarteAffichee {
  readonly joueur: JoueurAffiche;
  readonly complice: boolean;
  readonly alibi: string;
}

export interface FinAffichee {
  readonly phase: 'fin';
  readonly vainqueur: Camp;
  readonly complices: readonly JoueurAffiche[];
  readonly alibiCommun: string;
  readonly trouveurs: readonly JoueurAffiche[];
  readonly temoins: readonly JoueurAffiche[];
  readonly pieges: readonly PiegeAffiche[];
  readonly joueurs: readonly JoueurRaconteAffiche[];
}

/**
 * Tout ce que les écrans reçoivent de la session. Avant la fin, une seule carte à la fois : celle du
 * joueur qui tient le téléphone.
 */
export type VuePartie =
  | (CarteAffichee & {
      readonly phase: 'cartes';
      readonly vu: boolean;
      readonly dernier: boolean;
    })
  | {
      readonly phase: 'question';
      readonly numero: number;
      readonly nombre: number;
      readonly texte: string;
      readonly premier: JoueurAffiche;
    }
  | { readonly phase: 'debat'; readonly resteUnMot: boolean }
  | { readonly phase: 'choix-relecture'; readonly joueurs: readonly JoueurAffiche[] }
  | (CarteAffichee & { readonly phase: 'relecture' })
  | {
      readonly phase: 'vote';
      readonly votant: JoueurAffiche;
      readonly joueurs: readonly JoueurAffiche[];
      readonly dernier: boolean;
    }
  | { readonly phase: 'depouillement' }
  | FinAffichee;

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionComplices, teinteDe: TeinteDuPrenom): VuePartie {
  const colorer = (joueur: JoueurVisible): JoueurAffiche => ({
    ...joueur,
    teinte: teinteDe(joueur.prenom),
  });
  const carte = (id: number): CarteAffichee => {
    const { joueur, complice, alibi } = carteDe(session, id);
    return { joueur: colorer(joueur), complice, alibi };
  };
  const { etape } = session;
  switch (etape.phase) {
    case 'cartes':
      return {
        phase: 'cartes',
        ...carte(etape.joueur),
        vu: etape.vu,
        dernier: etape.joueur === session.configuration.prenoms.length - 1,
      };
    case 'question': {
      const question = questionEnCours(session);
      return { phase: 'question', ...question, premier: colorer(question.premier) };
    }
    case 'debat':
      return { phase: 'debat', resteUnMot: etape.resteUnMot === true };
    case 'relecture':
      return etape.joueur === null
        ? { phase: 'choix-relecture', joueurs: tablee(session).map(colorer) }
        : { phase: 'relecture', ...carte(etape.joueur) };
    case 'vote': {
      const { votant, joueurs, dernier } = voteEnCours(session);
      return { phase: 'vote', votant: colorer(votant), joueurs: joueurs.map(colorer), dernier };
    }
    case 'depouillement':
      return { phase: 'depouillement' };
    case 'fin': {
      const recit = recitDeLaPartie(session);
      return {
        phase: 'fin',
        ...recit,
        complices: recit.complices.map(colorer),
        trouveurs: recit.trouveurs.map(colorer),
        temoins: recit.temoins.map(colorer),
        pieges: recit.pieges.map((piege) => ({
          ...piege,
          joueur: colorer(piege.joueur),
          trompes: piege.trompes.map(colorer),
        })),
        joueurs: recit.joueurs.map((ligne) => ({
          ...ligne,
          joueur: colorer(ligne.joueur),
          touches: ligne.touches.map(colorer),
        })),
      };
    }
  }
}
