import { teinteDuJoueur, type Teinte } from '../../../shared/ui/teintes';
import type { Theme } from '../domaine/types';
import {
  capitaine,
  joueurs,
  joueursARanger,
  lecteur,
  resultatDeLaManche,
  resultatDeLaPartie,
  type JoueurVisible,
  type Lecteur,
  type PlaceRevelee,
  type ResultatJoueur,
} from '../session/lecture';
import type { SessionDe1A10 } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;
export type LecteurAffiche = AvecTeinte<Lecteur>;
export type PlaceAffichee = AvecTeinte<PlaceRevelee>;
export type ResultatJoueurAffiche = AvecTeinte<ResultatJoueur>;

interface Manche {
  readonly manche: number;
  readonly manches: number;
  readonly theme: Theme;
  readonly capitaine: JoueurAffiche;
}

/**
 * Tout ce que les écrans reçoivent de la session. Avant la révélation, un seul numéro y figure
 * jamais : celui du joueur qui tient le téléphone pendant la lecture.
 */
export type VuePartie =
  | (Manche & { readonly phase: 'lecture'; readonly joueur: LecteurAffiche })
  /** `joueurs` : la table, dans l'ordre de la tablée. */
  | (Manche & { readonly phase: 'reponses'; readonly joueurs: readonly JoueurAffiche[] })
  /** `joueurs` : dans l'ordre que le capitaine compose. */
  | (Manche & { readonly phase: 'rangement'; readonly joueurs: readonly JoueurAffiche[] })
  | (Manche & {
      readonly phase: 'revelation';
      /** Les joueurs dans l'ordre du capitaine, numéros dévoilés. */
      readonly places: readonly PlaceAffichee[];
      readonly bienPlaces: number;
      readonly sansFaute: boolean;
      readonly bonus: number;
      readonly derniere: boolean;
      readonly capitaineSuivant: JoueurAffiche | null;
    })
  | {
      readonly phase: 'fin';
      readonly manches: number;
      /** Du plus de points au moins de points, puis dans l'ordre de la tablée. */
      readonly joueurs: readonly ResultatJoueurAffiche[];
      /** Prénoms de ceux qui ont le plus de points, dans l'ordre de la tablée. */
      readonly gagnants: readonly string[];
    };

export function vueDeLaPartie(session: SessionDe1A10): VuePartie {
  const { manches } = session.configuration;
  if (session.etape.phase === 'fin') {
    const resultats = resultatDeLaPartie(session).joueurs.map(avecTeinte);
    return {
      phase: 'fin',
      manches,
      joueurs: [...resultats].sort((a, b) => b.points - a.points || a.id - b.id),
      gagnants: resultats.filter((joueur) => joueur.gagnant).map((joueur) => joueur.prenom),
    };
  }
  const commun: Manche = {
    manche: session.manche,
    manches,
    theme: session.theme,
    capitaine: avecTeinte(capitaine(session)),
  };
  switch (session.etape.phase) {
    case 'lecture':
      return { phase: 'lecture', ...commun, joueur: avecTeinte(lecteur(session)) };
    case 'reponses':
      return { phase: 'reponses', ...commun, joueurs: joueurs(session).map(avecTeinte) };
    case 'rangement':
      return { phase: 'rangement', ...commun, joueurs: joueursARanger(session).map(avecTeinte) };
    case 'revelation': {
      const { places, bienPlaces, sansFaute, bonus, derniere, capitaineSuivant } =
        resultatDeLaManche(session);
      return {
        phase: 'revelation',
        ...commun,
        places: places.map(avecTeinte),
        bienPlaces,
        sansFaute,
        bonus,
        derniere,
        capitaineSuivant: capitaineSuivant === null ? null : avecTeinte(capitaineSuivant),
      };
    }
  }
}

function avecTeinte<T extends JoueurVisible>(joueur: T): AvecTeinte<T> {
  return { ...joueur, teinte: teinteDuJoueur(joueur.id) };
}
