import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { cibleDeLaManche } from '../domaine/cible';
import {
  cibleEnCours,
  joueurEnCours,
  resultatDeLaManche,
  resultatDeLaPartie,
  sansDepasser,
  type JoueurVisible,
  type LigneDeManche,
  type ResultatJoueur,
} from '../session/lecture';
import type { SessionChrono } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;

export type LigneDeMancheAffichee = AvecTeinte<LigneDeManche>;

export type ResultatJoueurAffiche = AvecTeinte<ResultatJoueur>;

interface EnManche {
  readonly manche: number;
  readonly manches: number;
  /** La cible de la manche, en secondes. */
  readonly cible: number;
}

/**
 * Tout ce que les écrans reçoivent de la session. Avant la révélation, aucun temps n'y figure, ni
 * l'heure du départ du chrono : l'écran d'un essai ne peut rien laisser deviner.
 */
export type VuePartie =
  | (EnManche & { readonly phase: 'passage'; readonly joueur: JoueurAffiche })
  | (EnManche & {
      readonly phase: 'essai';
      readonly joueur: JoueurAffiche;
      /** L'essai précédent du joueur a été coupé : il le recommence. */
      readonly interrompu: boolean;
      /** L'option « Sans dépasser » : la consigne le rappelle. */
      readonly sansDepasser: boolean;
      /** L'option « Sans repère » : la consigne dit que le chrono restera caché. */
      readonly sansRepere: boolean;
    })
  | (EnManche & { readonly phase: 'chrono'; readonly joueur: JoueurAffiche })
  | (EnManche & {
      readonly phase: 'revelation';
      /**
       * Du plus proche au plus loin, puis dans l'ordre de la tablée. Ceux qui ont dépassé la cible
       * avec « Sans dépasser » viennent après les classés.
       */
      readonly joueurs: readonly LigneDeMancheAffichee[];
      /** Prénoms des plus proches, ex æquo compris, dans l'ordre de la tablée. */
      readonly premiers: readonly string[];
      readonly derniere: boolean;
      /** La cible de la manche suivante, `null` après la dernière. */
      readonly cibleSuivante: number | null;
      readonly sansDepasser: boolean;
    })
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
export function vueDeLaPartie(session: SessionChrono, teinteDe: TeinteDuPrenom): VuePartie {
  const avecTeinte = habiller(teinteDe);
  const { manche, etape } = session;
  const { manches } = session.configuration;
  const enManche: EnManche = { manche, manches, cible: cibleEnCours(session) };
  switch (etape.phase) {
    case 'passage':
    case 'chrono':
      return { phase: etape.phase, ...enManche, joueur: avecTeinte(joueurEnCours(session)) };
    case 'essai':
      return {
        phase: 'essai',
        ...enManche,
        joueur: avecTeinte(joueurEnCours(session)),
        interrompu: etape.interrompu,
        sansDepasser: sansDepasser(session),
        sansRepere: session.configuration.sansRepere === true,
      };
    case 'revelation': {
      const resultat = resultatDeLaManche(session);
      return {
        phase: 'revelation',
        ...enManche,
        joueurs: resultat.joueurs
          .map(avecTeinte)
          .sort((a, b) => ordreDuRang(a.rang) - ordreDuRang(b.rang) || a.id - b.id),
        premiers: resultat.premiers.map((joueur) => joueur.prenom),
        derniere: resultat.derniere,
        cibleSuivante: resultat.derniere
          ? null
          : cibleDeLaManche(manche + 1, session.configuration.cibles),
        sansDepasser: sansDepasser(session),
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

/** Les joueurs non classés, qui ont dépassé la cible, après tous les classés. */
function ordreDuRang(rang: number | null): number {
  return rang ?? Number.MAX_SAFE_INTEGER;
}

/** Habille un joueur de la teinte de son prénom, celle qu'il a sur tous les écrans. */
function habiller(teinteDe: TeinteDuPrenom) {
  return <T extends JoueurVisible>(joueur: T): AvecTeinte<T> => ({
    ...joueur,
    teinte: teinteDe(joueur.prenom),
  });
}
