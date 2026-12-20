import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { guirlandeARejouer, papillotesParTour } from '../domaine/configuration';
import { papilloteDe, type Papillote } from '../domaine/couleurs';
import { joueurQuiOuvre, joueurSuivantEnLice, nombreEnLice } from '../domaine/tablee';
import {
  joueurEnCours,
  resultatDeLaManche,
  resultatDeLaPartie,
  type JoueurVisible,
  type LigneDeManche,
  type ResultatJoueur,
} from '../session/lecture';
import type { SessionGuirlande } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;

export type LigneDeMancheAffichee = AvecTeinte<LigneDeManche>;

export type ResultatJoueurAffiche = AvecTeinte<ResultatJoueur>;

/**
 * Tout ce que les écrans reçoivent de la session. Pendant le passage et le tour d'un joueur, la
 * guirlande n'y figure pas : seulement sa longueur et la progression du joueur. Elle n'est montrée
 * qu'après une erreur, pour que toute la table reparte de la bonne guirlande.
 */
export type VuePartie =
  | {
      readonly phase: 'passage';
      readonly manche: number;
      readonly manches: number;
      readonly joueur: JoueurAffiche;
      readonly longueur: number;
      /** Papillotes à accrocher à son tour, deux avec « Deux papillotes à la fois ». */
      readonly parTour: 1 | 2;
      /** « À rebours » : la guirlande se rejoue de la dernière papillote à la première. */
      readonly aRebours: boolean;
    }
  | {
      readonly phase: 'jeu';
      readonly manche: number;
      readonly manches: number;
      readonly joueur: JoueurAffiche;
      /** Papillotes à rejouer : la guirlande telle qu'au début du tour. */
      readonly longueur: number;
      /** Papillotes déjà rejouées justes pendant ce tour. */
      readonly rejouees: number;
      /** Papillotes déjà accrochées pendant ce tour. */
      readonly ajoutees: number;
      readonly parTour: 1 | 2;
      readonly aRebours: boolean;
    }
  | {
      readonly phase: 'erreur';
      readonly manche: number;
      readonly manches: number;
      /** Le joueur éliminé. */
      readonly joueur: JoueurAffiche;
      /** La bonne guirlande, en entier, dans l'ordre où elle se rejoue. */
      readonly guirlande: readonly Papillote[];
      /** Position, à partir de 0, de la papillote manquée, dans cet ordre. */
      readonly rang: number;
      readonly touchee: Papillote;
      readonly attendue: Papillote;
      /** Celui qui reprend la guirlande, `null` quand il ne reste qu'un joueur. */
      readonly suivant: JoueurAffiche | null;
      /** Vrai quand la guirlande montrée est à rebours. */
      readonly aRebours: boolean;
    }
  | {
      readonly phase: 'bilan';
      readonly manche: number;
      readonly manches: number;
      readonly dernier: JoueurAffiche;
      readonly longueur: number;
      /** Dans l'ordre de la tablée. */
      readonly joueurs: readonly LigneDeMancheAffichee[];
      readonly derniere: boolean;
      /** Qui ouvre la manche suivante, `null` après la dernière. */
      readonly ouvreur: JoueurAffiche | null;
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
export function vueDeLaPartie(session: SessionGuirlande, teinteDe: TeinteDuPrenom): VuePartie {
  const avecTeinte = habiller(teinteDe);
  const { manche, guirlande, etape } = session;
  const { manches, prenoms } = session.configuration;
  const aRebours = session.configuration.aRebours === true;
  const joueur = (id: number): JoueurAffiche => avecTeinte({ id, prenom: prenoms[id] });
  switch (etape.phase) {
    case 'passage':
      return {
        phase: 'passage',
        manche,
        manches,
        joueur: avecTeinte(joueurEnCours(session)),
        longueur: guirlande.length,
        parTour: papillotesParTour(session.configuration),
        aRebours,
      };
    case 'jeu': {
      const ajoutees = session.ajoutees ?? 0;
      return {
        phase: 'jeu',
        manche,
        manches,
        joueur: avecTeinte(joueurEnCours(session)),
        longueur: guirlande.length - ajoutees,
        rejouees: session.rejouees,
        ajoutees,
        parTour: papillotesParTour(session.configuration),
        aRebours,
      };
    }
    case 'erreur':
      return {
        phase: 'erreur',
        manche,
        manches,
        joueur: avecTeinte(joueurEnCours(session)),
        guirlande: guirlandeARejouer(session.configuration, guirlande).map(papilloteDe),
        rang: session.rejouees,
        touchee: papilloteDe(etape.touchee),
        attendue: papilloteDe(etape.attendue),
        suivant:
          nombreEnLice(session.enLice) >= 2
            ? joueur(joueurSuivantEnLice(session.joueur, session.enLice))
            : null,
        aRebours,
      };
    case 'bilan': {
      const resultat = resultatDeLaManche(session);
      return {
        phase: 'bilan',
        manche,
        manches,
        dernier: avecTeinte(resultat.dernier),
        longueur: resultat.longueur,
        joueurs: resultat.joueurs.map(avecTeinte),
        derniere: resultat.derniere,
        ouvreur: resultat.derniere ? null : joueur(joueurQuiOuvre(manche + 1, prenoms.length)),
      };
    }
    case 'fin': {
      const joueurs = resultatDeLaPartie(session).joueurs.map(avecTeinte);
      return {
        phase: 'fin',
        manches,
        joueurs: [...joueurs].sort((a, b) => b.points - a.points || a.id - b.id),
        gagnants: joueurs.filter((resultat) => resultat.gagnant).map((resultat) => resultat.prenom),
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
