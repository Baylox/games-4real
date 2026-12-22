import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { compterLesPlis, voisinDe } from '../domaine/contrats';
import type { Contrat, MancheJouee, Objectif, Offre, Verdict } from '../domaine/types';
import { gagnants, manchesReussies, verdicts } from '../domaine/verdict';
import {
  accusationsPossibles,
  mancheEnCours,
  mancheJouee,
  manchesTerminees,
  ordreDeJeu,
  partieJouee,
} from '../session/session';
import type { SessionFilous } from '../session/types';

export interface JoueurAffiche {
  readonly id: number;
  readonly prenom: string;
  readonly teinte: Teinte;
}

export type JoueurAvecPlis = JoueurAffiche & { readonly plis: number };

export type JoueurAvecManches = JoueurAffiche & { readonly reussies: number };

/** Un joueur qu'on peut accuser, et les contrats que ses plis ont remplis. */
export type Cible = JoueurAvecPlis &
  JoueurAvecManches & {
    readonly voisin: string;
    readonly contrats: readonly Contrat[];
  };

/** Ce qu'il y a à dire d'un joueur quand son contrat est dévoilé. */
export interface LigneDeManche {
  readonly joueur: JoueurAffiche;
  readonly voisin: string;
  readonly contrat: Contrat;
  readonly plis: number;
  readonly verdict: Verdict;
  /** Les prénoms de ceux qui ont deviné un contrat rempli. */
  readonly devins: readonly string[];
  readonly accusation: {
    readonly cible: string;
    readonly voisinDeLaCible: string;
    readonly contrat: Contrat;
    readonly juste: boolean;
  };
}

export interface MancheRacontee {
  readonly numero: number;
  readonly lignes: readonly LigneDeManche[];
}

/**
 * Tout ce que les écrans reçoivent de la session. Avant la révélation, jamais un contrat choisi : au
 * choix, l'offre de celui qui tient le téléphone ; à l'accusation, ce que disent les plis de tous.
 */
export type VuePartie =
  | {
      readonly phase: 'donne';
      readonly numero: number;
      /** Dans l'ordre du jeu, le premier joueur d'abord. */
      readonly ordre: readonly JoueurAffiche[];
    }
  | {
      readonly phase: 'choix';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      readonly voisin: string;
      readonly offre: Offre;
    }
  | {
      readonly phase: 'annonces';
      readonly numero: number;
      readonly premier: JoueurAffiche;
    }
  | {
      readonly phase: 'plis';
      readonly numero: number;
      /** Le pli en train de se jouer, à partir de 1. */
      readonly pli: number;
      /** Qui a ramassé le pli d'avant, `null` au premier. */
      readonly precedent: JoueurAffiche | null;
      readonly joueurs: readonly JoueurAvecPlis[];
    }
  | {
      readonly phase: 'compte';
      readonly numero: number;
      readonly joueurs: readonly JoueurAvecPlis[];
      /** Qui a ramassé chaque pli, dans l'ordre. */
      readonly plis: readonly JoueurAffiche[];
    }
  | {
      readonly phase: 'debat';
      readonly numero: number;
      readonly joueurs: readonly JoueurAvecPlis[];
    }
  | {
      readonly phase: 'accusation';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      readonly cibles: readonly Cible[];
    }
  | ({
      readonly phase: 'revelation';
      readonly numero: number;
      readonly dernier: boolean;
    } & LigneDeManche)
  | {
      readonly phase: 'bilan';
      readonly numero: number;
      /** Ceux qui ont réussi le plus de manches d'abord. */
      readonly joueurs: readonly JoueurAvecManches[];
      readonly objectif: Objectif;
      readonly termine: boolean;
    }
  | {
      readonly phase: 'fin';
      readonly gagnants: readonly JoueurAffiche[];
      readonly joueurs: readonly JoueurAvecManches[];
      readonly manches: readonly MancheRacontee[];
    };

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionFilous, teinteDe: TeinteDuPrenom): VuePartie {
  const { prenoms, objectif } = session.configuration;
  const nombre = prenoms.length;
  const numero = session.manches.length;
  const manche = mancheEnCours(session);
  const ordre = ordreDeJeu(session);
  const reussies = manchesReussies(manchesTerminees(session), nombre);
  const comptes = compterLesPlis(manche.plis, nombre);

  const joueur = (id: number): JoueurAffiche => ({
    id,
    prenom: prenoms[id],
    teinte: teinteDe(prenoms[id]),
  });
  const avecPlis = (id: number): JoueurAvecPlis => ({ ...joueur(id), plis: comptes[id] });
  const voisin = (id: number): string => prenoms[voisinDe(id, nombre)];
  const parMerite = (): JoueurAvecManches[] =>
    prenoms
      .map((_, id) => ({ ...joueur(id), reussies: reussies[id] }))
      .sort((un, autre) => autre.reussies - un.reussies);
  const ligne = (jouee: MancheJouee, id: number): LigneDeManche => {
    const contrat = jouee.contrats[id];
    const verdict = verdicts(jouee)[id];
    const { cible, contrat: suppose } = jouee.accusations[id];
    return {
      joueur: joueur(id),
      voisin: voisin(id),
      contrat,
      plis: compterLesPlis(jouee.plis, nombre)[id],
      verdict,
      devins:
        verdict === 'decouvert'
          ? prenoms.filter((_, accusateur) => {
              const accusation = jouee.accusations[accusateur];
              return accusation.cible === id && accusation.contrat === contrat;
            })
          : [],
      accusation: {
        cible: prenoms[cible],
        voisinDeLaCible: voisin(cible),
        contrat: suppose,
        juste: jouee.contrats[cible] === suppose,
      },
    };
  };

  const { etape } = session;
  switch (etape.phase) {
    case 'donne':
      return { phase: 'donne', numero, ordre: ordre.map(joueur) };
    case 'choix':
      return {
        phase: 'choix',
        numero,
        joueur: joueur(etape.joueur),
        voisin: voisin(etape.joueur),
        offre: manche.offres[etape.joueur],
      };
    case 'annonces':
      return { phase: 'annonces', numero, premier: joueur(manche.premier) };
    case 'plis':
      return {
        phase: 'plis',
        numero,
        pli: manche.plis.length + 1,
        precedent: manche.plis.length === 0 ? null : joueur(manche.plis[manche.plis.length - 1]),
        joueurs: ordre.map(avecPlis),
      };
    case 'compte':
      return {
        phase: 'compte',
        numero,
        joueurs: ordre.map(avecPlis),
        plis: manche.plis.map(joueur),
      };
    case 'debat':
      return { phase: 'debat', numero, joueurs: ordre.map(avecPlis) };
    case 'accusation':
      return {
        phase: 'accusation',
        numero,
        joueur: joueur(etape.joueur),
        cibles: ordre
          .filter((id) => id !== etape.joueur)
          .map((id) => ({
            ...avecPlis(id),
            reussies: reussies[id],
            voisin: voisin(id),
            contrats: accusationsPossibles(session, id),
          })),
      };
    case 'revelation':
      return {
        phase: 'revelation',
        numero,
        dernier: etape.joueur === ordre[nombre - 1],
        ...ligne(mancheJouee(manche), etape.joueur),
      };
    case 'bilan':
      return {
        phase: 'bilan',
        numero,
        joueurs: parMerite(),
        objectif,
        termine: partieJouee(session),
      };
    case 'fin':
      return {
        phase: 'fin',
        gagnants: gagnants(reussies).map(joueur),
        joueurs: parMerite(),
        manches: manchesTerminees(session).map((jouee, rang) => ({
          numero: rang + 1,
          lignes: prenoms.map((_, id) => ligne(jouee, id)),
        })),
      };
  }
}
