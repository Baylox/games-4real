import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { comparer, type LigneDeListe } from '../domaine/annonces';
import { cibleDeLaManche, estUnGrain, NOMBRE_DE_MANCHES } from '../domaine/chrono';
import type { Ecart, MancheJouee } from '../domaine/types';
import {
  dejaGagneeParLaTable,
  grainsPoses,
  issueDeLaPartie,
  voixContre,
  type Issue,
} from '../domaine/verdict';
import type { SessionGrain } from '../session/types';

export interface JoueurAffiche {
  readonly id: number;
  readonly prenom: string;
  readonly teinte: Teinte;
}

/** Un écart de la liste, et ceux qui disent l'avoir fait. */
export interface LigneAffichee extends LigneDeListe {
  readonly joueurs: readonly JoueurAffiche[];
}

export interface MancheAffichee {
  readonly numero: number;
  readonly cible: number;
  readonly propre: boolean;
  /** Nombre d'écarts de 2 secondes ou plus. */
  readonly grains: number;
  readonly lignes: readonly LigneAffichee[];
}

export interface EssaiDevoile {
  readonly ecart: Ecart;
  /** Ce que le joueur a dit ; `null` pour une manche propre, sans annonces. */
  readonly annonce: Ecart | null;
}

export interface JoueurDevoile extends JoueurAffiche {
  readonly voix: number;
  /** Un essai par manche jouée. */
  readonly essais: readonly EssaiDevoile[];
}

/** Ce qui suit le bilan d'une manche. */
export type SuiteDuBilan = 'manche' | 'debat' | 'fin';

/**
 * Tout ce que les écrans reçoivent de la session. Avant la fin, jamais le rôle ni l'écart d'un
 * autre que celui qui tient le téléphone, ni aucun temps.
 */
export type VuePartie =
  | {
      readonly phase: 'roles';
      readonly joueur: JoueurAffiche;
      readonly sabote: boolean;
      readonly vu: boolean;
      readonly dernier: boolean;
    }
  | {
      readonly phase: 'passage';
      readonly manche: number;
      readonly cible: number;
      readonly joueur: JoueurAffiche;
      readonly question: string;
    }
  | {
      readonly phase: 'essai';
      readonly manche: number;
      readonly cible: number;
      readonly joueur: JoueurAffiche;
      readonly interrompu: boolean;
    }
  | {
      readonly phase: 'chrono';
      readonly manche: number;
      readonly cible: number;
      readonly joueur: JoueurAffiche;
      /** « Stop » a été touché : l'essai court toujours, comme pour tout le monde. */
      readonly arrete: boolean;
    }
  | {
      readonly phase: 'ecart';
      readonly manche: number;
      readonly joueur: JoueurAffiche;
      readonly ecart: Ecart;
      readonly vu: boolean;
      readonly dernier: boolean;
    }
  | {
      readonly phase: 'annonces';
      readonly manche: number;
      readonly lignes: readonly LigneAffichee[];
      /** Celui dont c'est le tour ; `null` quand tout le monde a parlé. */
      readonly joueur: JoueurAffiche | null;
      readonly corrigeable: boolean;
    }
  | {
      readonly phase: 'bilan';
      readonly manche: MancheAffichee;
      readonly suite: SuiteDuBilan;
    }
  | { readonly phase: 'debat'; readonly manches: readonly MancheAffichee[] }
  | {
      readonly phase: 'vote';
      readonly votant: JoueurAffiche;
      readonly suspects: readonly JoueurAffiche[];
    }
  | {
      readonly phase: 'fin';
      readonly issue: Issue;
      readonly saboteur: JoueurAffiche;
      /** Grains posés par le saboteur. */
      readonly grains: number;
      /** Faux quand la table a gagné sans avoir à voter. */
      readonly aVote: boolean;
      readonly joueurs: readonly JoueurDevoile[];
    };

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionGrain, teinteDe: TeinteDuPrenom): VuePartie {
  const { prenoms } = session.configuration;
  const { manche, etape, manchesJouees, votes, saboteur } = session;
  const joueurs = prenoms.map((prenom, id) => ({ id, prenom, teinte: teinteDe(prenom) }));
  const joueur = joueurs[session.joueur];
  const cible = cibleDeLaManche(manche);
  const dernier = session.joueur === prenoms.length - 1;
  const afficher = (jouee: MancheJouee, rang: number): MancheAffichee =>
    mancheAffichee(jouee, rang + 1, joueurs);

  switch (etape.phase) {
    case 'roles':
      return {
        phase: 'roles',
        joueur,
        sabote: session.joueur === saboteur,
        vu: etape.vu,
        dernier,
      };
    case 'passage': {
      const question = session.questions[(manche - 1) * prenoms.length + session.joueur];
      return { phase: 'passage', manche, cible, joueur, question };
    }
    case 'essai':
      return { phase: 'essai', manche, cible, joueur, interrompu: etape.interrompu };
    case 'chrono':
      return { phase: 'chrono', manche, cible, joueur, arrete: etape.ecart !== null };
    case 'ecart':
      return {
        phase: 'ecart',
        manche,
        joueur,
        ecart: session.ecarts[session.joueur] ?? 0,
        vu: etape.vu,
        dernier,
      };
    case 'annonces':
      return {
        phase: 'annonces',
        manche,
        lignes: lignesAffichees(session.ecarts, session.annonces, joueurs),
        joueur: session.annonces.includes(null) ? joueur : null,
        corrigeable: session.annonces.some((annonce) => annonce !== null),
      };
    case 'bilan':
      return {
        phase: 'bilan',
        manche: afficher(manchesJouees[manchesJouees.length - 1], manche - 1),
        suite: suiteDuBilan(session),
      };
    case 'debat':
      return { phase: 'debat', manches: manchesJouees.map(afficher) };
    case 'vote':
      return {
        phase: 'vote',
        votant: joueur,
        suspects: joueurs.filter(({ id }) => id !== session.joueur),
      };
    case 'fin':
      return {
        phase: 'fin',
        issue: issueDeLaPartie(manchesJouees, votes, saboteur),
        saboteur: joueurs[saboteur],
        grains: grainsPoses(manchesJouees, saboteur),
        aVote: votes.length > 0,
        joueurs: joueurs.map((affiche) => ({
          ...affiche,
          voix: voixContre(votes, affiche.id),
          essais: manchesJouees.map(({ ecarts, annonces }) => ({
            ecart: ecarts[affiche.id],
            annonce: annonces?.[affiche.id] ?? null,
          })),
        })),
      };
  }
}

function suiteDuBilan({ manche, manchesJouees }: SessionGrain): SuiteDuBilan {
  if (dejaGagneeParLaTable(manchesJouees)) {
    return 'fin';
  }
  return manche >= NOMBRE_DE_MANCHES ? 'debat' : 'manche';
}

function mancheAffichee(
  { ecarts, annonces }: MancheJouee,
  numero: number,
  joueurs: readonly JoueurAffiche[],
): MancheAffichee {
  const grains = ecarts.filter(estUnGrain).length;
  return {
    numero,
    cible: cibleDeLaManche(numero),
    propre: grains === 0,
    grains,
    lignes: lignesAffichees(ecarts, annonces ?? [], joueurs),
  };
}

function lignesAffichees(
  ecarts: readonly (Ecart | null)[],
  annonces: readonly (Ecart | null)[],
  joueurs: readonly JoueurAffiche[],
): LigneAffichee[] {
  const connus = ecarts.filter((ecart) => ecart !== null);
  // Une annonce qui manque ne vaut aucun écart de la liste.
  return comparer(
    connus,
    annonces.map((annonce) => annonce ?? -1),
  ).map((ligne) => ({ ...ligne, joueurs: ligne.joueurs.map((id) => joueurs[id]) }));
}
