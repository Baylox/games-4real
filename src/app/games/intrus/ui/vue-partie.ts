import { teinteDuJoueur, type Teinte } from '../../../shared/ui/teintes';
import {
  devinetteEnCours,
  joueurADistribuer,
  joueurRevele,
  joueursEnJeu,
  ordreDuTour,
  resultatDeLaPartie,
  type DevinetteEnCours,
  type JoueurADistribuer,
  type JoueurRevele,
  type JoueurVisible,
  type ResultatJoueur,
  type ResultatPartie,
} from '../session/lecture';
import type { SessionIntrus } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;

export interface ResultatAffiche extends Omit<ResultatPartie, 'joueurs'> {
  readonly joueurs: readonly AvecTeinte<ResultatJoueur>[];
}

export type VuePartie =
  | { readonly phase: 'distribution'; readonly joueur: JoueurADistribuer }
  | { readonly phase: 'indices'; readonly tour: number; readonly ordre: readonly JoueurAffiche[] }
  | { readonly phase: 'vote'; readonly tour: number; readonly joueurs: readonly JoueurAffiche[] }
  | { readonly phase: 'revelation'; readonly joueur: AvecTeinte<JoueurRevele> }
  | { readonly phase: 'devinette'; readonly devinette: DevinetteEnCours }
  | { readonly phase: 'fin'; readonly resultat: ResultatAffiche };

export function vueDeLaPartie(session: SessionIntrus): VuePartie {
  switch (session.etape.phase) {
    case 'distribution':
      return { phase: 'distribution', joueur: joueurADistribuer(session) };
    case 'indices':
      return { phase: 'indices', tour: session.tour, ordre: ordreDuTour(session).map(avecTeinte) };
    case 'vote':
      return { phase: 'vote', tour: session.tour, joueurs: joueursEnJeu(session).map(avecTeinte) };
    case 'revelation':
      return { phase: 'revelation', joueur: avecTeinte(joueurRevele(session)) };
    case 'devinette':
      return { phase: 'devinette', devinette: devinetteEnCours(session) };
    case 'fin': {
      const resultat = resultatDeLaPartie(session);
      return { phase: 'fin', resultat: { ...resultat, joueurs: resultat.joueurs.map(avecTeinte) } };
    }
  }
}

function avecTeinte<T extends JoueurVisible>(joueur: T): AvecTeinte<T> {
  return { ...joueur, teinte: teinteDuJoueur(joueur.id) };
}
