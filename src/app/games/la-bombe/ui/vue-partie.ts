import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import {
  demiTourAnnonce,
  joueurAVenir,
  joueurEnCours,
  mancheExplosive,
  resultatDeLaManche,
  resultatDeLaPartie,
  themeDeLaManche,
  type JoueurVisible,
  type ResultatJoueur,
} from '../session/lecture';
import type { SessionBombe } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;

export type ResultatJoueurAffiche = AvecTeinte<ResultatJoueur>;

/**
 * Tout ce que les écrans reçoivent de la session. L'heure de l'explosion et celle du dernier
 * geste n'y figurent jamais : aucun écran ne peut trahir le temps restant.
 */
export type VuePartie =
  | {
      readonly phase: 'passage';
      readonly manche: number;
      readonly manches: number;
      readonly joueur: JoueurAffiche;
      /** Dernière manche d'une partie avec « Dernière manche explosive » : elle vaut double. */
      readonly explosive: boolean;
    }
  | {
      readonly phase: 'meche';
      readonly manche: number;
      readonly manches: number;
      readonly theme: string;
      readonly joueur: JoueurAffiche;
      /** Celui à qui le joueur en cours donnera le téléphone. */
      readonly suivant: JoueurAffiche;
      /** Le « Passé ! » qui a amené le téléphone a inversé le sens : l'écran l'annonce. */
      readonly demiTour: boolean;
    }
  | {
      readonly phase: 'explosion';
      readonly manche: number;
      readonly manches: number;
      readonly perdant: JoueurAffiche;
      readonly gagnants: readonly JoueurAffiche[];
      readonly points: number;
      readonly derniere: boolean;
    }
  | {
      readonly phase: 'fin';
      readonly manches: number;
      /** Du plus de points au moins de points, puis dans l'ordre de la tablée. */
      readonly joueurs: readonly ResultatJoueurAffiche[];
      /** Prénoms de ceux qui ont le plus de points, dans l'ordre de la tablée. */
      readonly gagnants: readonly string[];
    };

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionBombe, teinteDe: TeinteDuPrenom): VuePartie {
  const avecTeinte = habiller(teinteDe);
  const { manche } = session;
  const { manches } = session.configuration;
  switch (session.etape.phase) {
    case 'passage':
      return {
        phase: 'passage',
        manche,
        manches,
        joueur: avecTeinte(joueurEnCours(session)),
        explosive: mancheExplosive(session),
      };
    case 'meche':
      return {
        phase: 'meche',
        manche,
        manches,
        theme: themeDeLaManche(session),
        joueur: avecTeinte(joueurEnCours(session)),
        suivant: avecTeinte(joueurAVenir(session)),
        demiTour: demiTourAnnonce(session),
      };
    case 'explosion': {
      const { perdant, gagnants, points, derniere } = resultatDeLaManche(session);
      return {
        phase: 'explosion',
        manche,
        manches,
        perdant: avecTeinte(perdant),
        gagnants: gagnants.map(avecTeinte),
        points,
        derniere,
      };
    }
    case 'fin': {
      const joueurs = resultatDeLaPartie(session).joueurs.map(avecTeinte);
      return {
        phase: 'fin',
        manches,
        joueurs: [...joueurs].sort((a, b) => b.points - a.points || a.id - b.id),
        gagnants: joueurs.filter((joueur) => joueur.gagnant).map((joueur) => joueur.prenom),
      };
    }
  }
}

/** Habille un joueur de la teinte de son prénom, celle qu'il a sur tous les écrans. */
function habiller(teinteDe: TeinteDuPrenom) {
  return <T extends JoueurVisible>(joueur: T): AvecTeinte<T> => ({
    ...joueur,
    teinte: teinteDe(joueur.prenom),
  });
}
