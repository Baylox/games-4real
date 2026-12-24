import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { compterLesPlis, CONTRATS, voisinDe } from '../domaine/contrats';
import type { Contrat, Gain, MancheJouee, Objectif, Offre, Verdict } from '../domaine/types';
import { devinsDe, enTete, gains, pointsDe, totaux, verdicts } from '../domaine/verdict';
import {
  joueurQuiAnnonce,
  mancheEnCours,
  mancheJouee,
  manchesTerminees,
  ordreDeJeu,
  ordreDeRevelation,
  partieJouee,
} from '../session/session';
import type { SessionFilous } from '../session/types';

export interface JoueurAffiche {
  readonly id: number;
  readonly prenom: string;
  readonly teinte: Teinte;
}

export type JoueurAvecPlis = JoueurAffiche & { readonly plis: number };

/** L'annonce faite à voix haute ; `null` si le téléphone ne l'a pas notée. */
export interface AvecAnnonce {
  readonly annonce: Contrat | null;
}

export type JoueurQuiAnnonce = JoueurAffiche & AvecAnnonce;

export type JoueurAvecPoints = JoueurAffiche & { readonly points: number };

/** Au bilan : le total, et ce que la manche a rapporté. */
export type JoueurAuBilan = JoueurAvecPoints & { readonly gagnes: number };

/** Un contrat prêté à un joueur, et les prénoms de ceux qui y croient. */
export interface Soupcon {
  readonly contrat: Contrat;
  readonly accusateurs: readonly string[];
}

/** Un joueur qu'on peut accuser. */
export type Cible = JoueurAvecPlis & JoueurAvecPoints & AvecAnnonce & { readonly voisin: string };

/** Ce qu'il y a à dire d'un joueur quand son contrat est dévoilé. */
export interface LigneDeManche extends AvecAnnonce {
  readonly joueur: JoueurAffiche;
  readonly voisin: string;
  readonly contrat: Contrat;
  readonly plis: number;
  readonly verdict: Verdict;
  /** Les prénoms de ceux qui ont deviné ce contrat, rempli ou raté. */
  readonly devins: readonly string[];
  readonly gain: Gain;
  /** La somme de ce gain. */
  readonly points: number;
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
 * choix, l'offre de celui qui tient le téléphone ; ensuite, les annonces, que toute la table a entendues.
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
      /** Celui dont on note l'annonce ; `null` quand elles le sont toutes. */
      readonly joueur: JoueurQuiAnnonce | null;
      readonly annonces: readonly JoueurQuiAnnonce[];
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
      readonly joueurs: readonly (JoueurAvecPlis & AvecAnnonce)[];
    }
  | {
      readonly phase: 'accusation';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      readonly cibles: readonly Cible[];
    }
  | ({
      readonly phase: 'soupcons';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      /** Le contrat le plus soupçonné d'abord. */
      readonly soupcons: readonly Soupcon[];
    } & AvecAnnonce)
  | ({
      readonly phase: 'revelation';
      readonly numero: number;
      readonly dernier: boolean;
    } & LigneDeManche)
  | {
      readonly phase: 'bilan';
      readonly numero: number;
      /** Ceux qui ont le plus de points d'abord. */
      readonly joueurs: readonly JoueurAuBilan[];
      readonly objectif: Objectif;
      readonly termine: boolean;
    }
  | {
      readonly phase: 'fin';
      readonly gagnant: JoueurAffiche;
      readonly joueurs: readonly JoueurAvecPoints[];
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
  const points = totaux(manchesTerminees(session), nombre);
  const comptes = compterLesPlis(manche.plis, nombre);

  const joueur = (id: number): JoueurAffiche => ({
    id,
    prenom: prenoms[id],
    teinte: teinteDe(prenoms[id]),
  });
  const avecPlis = (id: number): JoueurAvecPlis => ({ ...joueur(id), plis: comptes[id] });
  const voisin = (id: number): string => prenoms[voisinDe(id, nombre)];
  const annonce = (id: number): Contrat | null => manche.annonces?.[id] ?? null;
  const annonceur = (id: number): JoueurQuiAnnonce => ({
    ...joueur(id),
    annonce: annonce(id),
  });
  const parMerite = (): JoueurAvecPoints[] =>
    prenoms
      .map((_, id) => ({ ...joueur(id), points: points[id] }))
      .sort((un, autre) => autre.points - un.points);
  const soupconsContre = (cible: number): Soupcon[] =>
    CONTRATS.map((contrat) => ({
      contrat,
      accusateurs: prenoms.filter((_, id) => {
        const accusation = manche.accusations[id];
        return accusation?.cible === cible && accusation.contrat === contrat;
      }),
    }))
      .filter(({ accusateurs }) => accusateurs.length > 0)
      .sort((un, autre) => autre.accusateurs.length - un.accusateurs.length);
  const ligne = (jouee: MancheJouee, id: number): LigneDeManche => {
    const contrat = jouee.contrats[id];
    const gain = gains(jouee)[id];
    const { cible, contrat: suppose } = jouee.accusations[id];
    return {
      joueur: joueur(id),
      voisin: voisin(id),
      contrat,
      annonce: jouee.annonces?.[id] ?? null,
      plis: compterLesPlis(jouee.plis, nombre)[id],
      verdict: verdicts(jouee)[id],
      devins: devinsDe(jouee, id).map((devin) => prenoms[devin]),
      gain,
      points: pointsDe(gain),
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
    case 'annonces': {
      const suivant = joueurQuiAnnonce(session);
      return {
        phase: 'annonces',
        numero,
        premier: joueur(manche.premier),
        joueur: suivant === null ? null : annonceur(suivant),
        annonces: ordre.map(annonceur),
      };
    }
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
      return {
        phase: 'debat',
        numero,
        joueurs: ordre.map((id) => ({ ...avecPlis(id), annonce: annonce(id) })),
      };
    case 'accusation':
      return {
        phase: 'accusation',
        numero,
        joueur: joueur(etape.joueur),
        cibles: ordre
          .filter((id) => id !== etape.joueur)
          .map((id) => ({
            ...avecPlis(id),
            points: points[id],
            voisin: voisin(id),
            annonce: annonce(id),
          })),
      };
    case 'soupcons':
      return {
        phase: 'soupcons',
        numero,
        joueur: joueur(etape.joueur),
        annonce: annonce(etape.joueur),
        soupcons: soupconsContre(etape.joueur),
      };
    case 'revelation':
      return {
        phase: 'revelation',
        numero,
        dernier: etape.joueur === ordreDeRevelation(session)[nombre - 1],
        ...ligne(mancheJouee(manche), etape.joueur),
      };
    case 'bilan': {
      const gagnes = gains(mancheJouee(manche)).map(pointsDe);
      return {
        phase: 'bilan',
        numero,
        joueurs: parMerite().map((place) => ({ ...place, gagnes: gagnes[place.id] })),
        objectif,
        termine: partieJouee(session),
      };
    }
    case 'fin':
      return {
        phase: 'fin',
        gagnant: joueur(enTete(points)[0]),
        joueurs: parMerite(),
        manches: manchesTerminees(session).map((jouee, rang) => ({
          numero: rang + 1,
          lignes: prenoms.map((_, id) => ligne(jouee, id)),
        })),
      };
  }
}
