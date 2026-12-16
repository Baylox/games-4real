import { teinteDuJoueur, type Teinte } from '../../../shared/ui/teintes';
import {
  contrainteDuTour,
  devinetteEnCours,
  finDeLaDiscussion,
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
import type { Role } from '../domaine/types';
import { texteContrainte, type RolesEnJeu } from './libelles';
import type { SessionIntrus } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;

export type ResultatJoueurAffiche = AvecTeinte<ResultatJoueur>;

export interface ResultatAffiche extends Omit<ResultatPartie, 'joueurs'> {
  /** Intrus d'abord, puis le joueur sans mot, le dindon et les civils, chacun dans l'ordre de la table. */
  readonly joueurs: readonly ResultatJoueurAffiche[];
  readonly intrus: readonly ResultatJoueurAffiche[];
  readonly sansMot: ResultatJoueurAffiche | null;
  readonly dindon: ResultatJoueurAffiche | null;
  /** Les deux joueurs liés, dans l'ordre de la table, ou aucun. */
  readonly inseparables: readonly ResultatJoueurAffiche[];
}

const ORDRE_DES_ROLES: Readonly<Record<Role, number>> = {
  intrus: 0,
  'sans-mot': 1,
  dindon: 2,
  civil: 3,
};

export type VuePartie =
  | { readonly phase: 'distribution'; readonly joueur: AvecTeinte<JoueurADistribuer> }
  | {
      readonly phase: 'indices';
      readonly tour: number;
      readonly ordre: readonly JoueurAffiche[];
      /** Rôles à rappeler à la table, au premier tour seulement. */
      readonly rappel: RolesEnJeu | null;
      /** Consigne de la contrainte du tour, `null` sans la variante. */
      readonly contrainte: string | null;
    }
  | {
      readonly phase: 'vote';
      readonly tour: number;
      readonly joueurs: readonly JoueurAffiche[];
      /** Heure de fin du minuteur de discussion, en millisecondes, `null` sans la variante. */
      readonly finDiscussion: number | null;
    }
  | { readonly phase: 'revelation'; readonly joueur: AvecTeinte<JoueurRevele> }
  | { readonly phase: 'devinette'; readonly devinette: AvecTeinte<DevinetteEnCours> }
  | { readonly phase: 'fin'; readonly resultat: ResultatAffiche };

export function vueDeLaPartie(session: SessionIntrus): VuePartie {
  switch (session.etape.phase) {
    case 'distribution':
      return { phase: 'distribution', joueur: avecTeinte(joueurADistribuer(session)) };
    case 'indices':
      return {
        phase: 'indices',
        tour: session.tour,
        ordre: ordreDuTour(session).map(avecTeinte),
        rappel: session.tour === 1 ? rolesEnJeu(session) : null,
        contrainte: consigneDuTour(session),
      };
    case 'vote':
      return {
        phase: 'vote',
        tour: session.tour,
        joueurs: joueursEnJeu(session).map(avecTeinte),
        finDiscussion: finDeLaDiscussion(session),
      };
    case 'revelation':
      return { phase: 'revelation', joueur: avecTeinte(joueurRevele(session)) };
    case 'devinette':
      return { phase: 'devinette', devinette: avecTeinte(devinetteEnCours(session)) };
    case 'fin':
      return { phase: 'fin', resultat: resultatAffiche(resultatDeLaPartie(session)) };
  }
}

function consigneDuTour(session: SessionIntrus): string | null {
  const contrainte = contrainteDuTour(session);
  return contrainte === null ? null : texteContrainte(contrainte);
}

function rolesEnJeu({ configuration }: SessionIntrus): RolesEnJeu {
  return {
    nombreIntrus: configuration.nombreIntrus,
    joueurSansMot: configuration.joueurSansMot === true,
    dindon: configuration.dindon === true,
    inseparables: configuration.inseparables === true,
    minuteurDiscussion: configuration.minuteurDiscussion ?? null,
  };
}

function resultatAffiche(resultat: ResultatPartie): ResultatAffiche {
  const joueurs = resultat.joueurs
    .map(avecTeinte)
    .sort((a, b) => ORDRE_DES_ROLES[a.role] - ORDRE_DES_ROLES[b.role] || a.id - b.id);
  return {
    ...resultat,
    joueurs,
    intrus: joueurs.filter((joueur) => joueur.role === 'intrus'),
    sansMot: joueurs.find((joueur) => joueur.role === 'sans-mot') ?? null,
    dindon: joueurs.find((joueur) => joueur.role === 'dindon') ?? null,
    inseparables: joueurs.filter((joueur) => joueur.inseparable),
  };
}

function avecTeinte<T extends JoueurVisible>(joueur: T): AvecTeinte<T> {
  return { ...joueur, teinte: teinteDuJoueur(joueur.id) };
}
