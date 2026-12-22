import type { IdContrainte } from '../domaine/contraintes';
import { motMontrableATous } from '../domaine/devinette';
import { aLeMotDesCivils } from '../domaine/enqueteur';
import { calculerPoints } from '../domaine/points';
import type { Joueur, Role, Vainqueur } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { reponseDonnee, suiteApresRevelation, type SuiteRevelation } from './session';
import type { SessionIntrus } from './types';
import { depouillement, votants } from './vote-secret';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

export interface JoueurADistribuer extends JoueurVisible {
  readonly mot: string | null;
  /** Seul rôle connu de son propriétaire : faux pour tous les autres joueurs. */
  readonly dindon: boolean;
  /** Avec la variante « L'intrus le sait », vrai pour chaque intrus, qui ne lit que son propre rôle. */
  readonly intrus: boolean;
  /** Vrai pour l'enquêteur, qui ne lit que son propre rôle. */
  readonly enqueteur: boolean;
  /** Prénom de son inséparable, que lui seul lit sous son mot : `null` pour tous les autres joueurs. */
  readonly inseparable: string | null;
  readonly motVu: boolean;
  readonly dernier: boolean;
}

/** L'inséparable sorti avec le joueur que le vote a éliminé. */
export interface InseparableRevele extends JoueurVisible {
  readonly role: Role;
}

export interface JoueurRevele extends JoueurVisible {
  readonly role: Role;
  /** `null` quand le joueur éliminé n'avait pas d'inséparable. */
  readonly inseparable: InseparableRevele | null;
  readonly suite: SuiteRevelation;
}

export interface DevinetteEnCours extends JoueurVisible {
  /** Rôle de celui qui devine : il décide de qui gagne si le mot est trouvé. */
  readonly role: 'intrus' | 'sans-mot';
  /** De quoi trancher, ou `null` tant que la réponse n'est pas dite : rien ne doit la souffler. */
  readonly verification: VerificationDevinette | null;
}

export interface VerificationDevinette {
  readonly motCivil: string;
  /** Faux si la partie peut continuer : seul l'éliminé regarde alors le mot. */
  readonly pourTous: boolean;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly role: Role;
  readonly elimine: boolean;
  /** Vrai pour les deux joueurs liés de la partie. */
  readonly inseparable: boolean;
  readonly enqueteur: boolean;
  readonly points: number;
}

export interface ResultatPartie {
  readonly vainqueur: Vainqueur;
  readonly motCivil: string;
  readonly motIntrus: string;
  readonly nombreIntrus: number;
  readonly joueurs: readonly ResultatJoueur[];
}

/** Seul accès à un mot pendant la partie : celui du joueur qui tient le téléphone. */
export function joueurADistribuer(session: SessionIntrus): JoueurADistribuer {
  const etape = exigerPhase(session, 'distribution');
  const joueur = session.partie.joueurs[etape.joueur];
  return {
    id: joueur.id,
    prenom: joueur.prenom,
    mot: joueur.mot,
    dindon: joueur.role === 'dindon',
    intrus: session.configuration.intrusLeSait === true && joueur.role === 'intrus',
    enqueteur: joueur.enqueteur === true,
    inseparable: inseparableDe(session, joueur)?.prenom ?? null,
    motVu: etape.motVu,
    dernier: etape.joueur === session.partie.joueurs.length - 1,
  };
}

export function ordreDuTour(session: SessionIntrus): JoueurVisible[] {
  const etape = exigerPhase(session, 'indices');
  return etape.ordre.map((id) => visible(session.partie.joueurs[id]));
}

/** Indices chronométrés : qui parle, qui parlera ensuite, et quand son chrono est parti. */
export interface ParoleEnCours {
  readonly joueur: JoueurVisible;
  /** `null` pour le dernier de l'ordre : après lui, on passe au vote. */
  readonly suivant: JoueurVisible | null;
  /** Départ du chrono, en millisecondes, `null` pour une session sans instant d'arrivée. */
  readonly debut: number | null;
}

/** Indices chronométrés : vrai tant que la table lit l'écran, avant le chrono du premier joueur. */
export function chronoALancer(session: SessionIntrus): boolean {
  const { parole } = exigerPhase(session, 'indices');
  return session.configuration.indicesChronometres === true && parole === undefined;
}

/** La parole en cours aux indices, `null` sans la variante ou avant le premier chrono. */
export function paroleEnCours(session: SessionIntrus): ParoleEnCours | null {
  const { ordre, parole } = exigerPhase(session, 'indices');
  if (parole === undefined) {
    return null;
  }
  const suivant = ordre[parole + 1];
  return {
    joueur: visible(session.partie.joueurs[ordre[parole]]),
    suivant: suivant === undefined ? null : visible(session.partie.joueurs[suivant]),
    debut: session.arriveeEcran ?? null,
  };
}

/** Contrainte que les indices du tour doivent respecter, `null` sans la variante. */
export function contrainteDuTour(session: SessionIntrus): IdContrainte | null {
  exigerPhase(session, 'indices');
  return session.contraintes?.at(-1) ?? null;
}

/** Heure de fin de la discussion avant le vote, en millisecondes, `null` sans la variante. */
export function finDeLaDiscussion(session: SessionIntrus): number | null {
  return exigerPhase(session, 'vote').finDiscussion ?? null;
}

export interface VoixAffichees {
  readonly joueur: JoueurVisible;
  readonly voix: number;
}

/**
 * Où en est le vote secret. Le bulletin ne montre que les candidats : aucun vote déjà donné n'est
 * lisible avant le dépouillement, et le dépouillement ne dit que le nombre de voix de chacun.
 */
export type EtatVoteSecret =
  | { readonly etape: 'discussion' }
  | {
      readonly etape: 'passage';
      readonly votant: JoueurVisible;
      /** Rang du votant, à partir de 1, sur `total` votants. */
      readonly rang: number;
      readonly total: number;
      readonly revote: boolean;
    }
  | {
      readonly etape: 'bulletin';
      readonly votant: JoueurVisible;
      /** Les candidats, sauf le votant lui-même, dans l'ordre de la table. */
      readonly candidats: readonly JoueurVisible[];
      readonly revote: boolean;
      /** L'enquête, pour l'enquêteur seulement : `null` sur le bulletin des autres. */
      readonly enquete: EnqueteVisible | null;
    }
  | {
      readonly etape: 'depouillement';
      /** Du plus de voix au moins, puis dans l'ordre de la table. */
      readonly decompte: readonly VoixAffichees[];
      /** L'éliminé, `null` en cas d'égalité en tête. */
      readonly designe: JoueurVisible | null;
      /** Les ex æquo en tête, vide quand un joueur est désigné. */
      readonly exAequo: readonly JoueurVisible[];
    };

/** Ce que l'enquêteur lit sur son bulletin : sur qui enquêter, ou la réponse, qui reste en mémoire. */
export type EnqueteVisible =
  | { readonly etat: 'possible'; readonly joueurs: readonly JoueurVisible[] }
  | { readonly etat: 'faite'; readonly cible: JoueurVisible; readonly aLeMotDesCivils: boolean };

function enqueteDe(
  session: SessionIntrus,
  votant: number,
  enJeu: readonly number[],
): EnqueteVisible | null {
  if (session.partie.joueurs[votant].enqueteur !== true) {
    return null;
  }
  const { enquete } = session;
  if (enquete === undefined) {
    return {
      etat: 'possible',
      joueurs: enJeu.filter((id) => id !== votant).map((id) => visible(session.partie.joueurs[id])),
    };
  }
  const cible = session.partie.joueurs[enquete.cible];
  return { etat: 'faite', cible: visible(cible), aLeMotDesCivils: aLeMotDesCivils(cible) };
}

/** L'état du vote secret, `null` sans la variante : le vote se fait alors à main levée. */
export function etatDuVoteSecret(session: SessionIntrus): EtatVoteSecret | null {
  const etape = exigerPhase(session, 'vote');
  if (session.configuration.voteSecret !== true) {
    return null;
  }
  const { scrutin } = etape;
  if (scrutin === undefined) {
    return { etape: 'discussion' };
  }
  const joueur = (id: number): JoueurVisible => visible(session.partie.joueurs[id]);
  const resultat = depouillement(session, scrutin);
  if (resultat !== null) {
    const designes = resultat.designes.map(joueur);
    return {
      etape: 'depouillement',
      decompte: [...resultat.decompte]
        .sort((a, b) => b.voix - a.voix || a.joueur - b.joueur)
        .map((ligne) => ({ joueur: joueur(ligne.joueur), voix: ligne.voix })),
      designe: designes.length === 1 ? designes[0] : null,
      exAequo: designes.length === 1 ? [] : designes,
    };
  }
  const tous = votants(session);
  const votant = tous[scrutin.voix.length];
  return scrutin.enMain
    ? {
        etape: 'bulletin',
        votant: joueur(votant),
        candidats: scrutin.candidats.filter((id) => id !== votant).map(joueur),
        revote: scrutin.revote,
        enquete: enqueteDe(session, votant, tous),
      }
    : {
        etape: 'passage',
        votant: joueur(votant),
        rang: scrutin.voix.length + 1,
        total: tous.length,
        revote: scrutin.revote,
      };
}

export function joueursEnJeu(session: SessionIntrus): JoueurVisible[] {
  return session.partie.joueurs.filter((joueur) => !joueur.elimine).map(visible);
}

export function joueurRevele(session: SessionIntrus): JoueurRevele {
  const etape = exigerPhase(session, 'revelation');
  const joueur = session.partie.joueurs[etape.joueur];
  const inseparable = inseparableDe(session, joueur);
  return {
    ...visible(joueur),
    role: joueur.role,
    inseparable: inseparable === null ? null : { ...visible(inseparable), role: inseparable.role },
    suite: suiteApresRevelation(session.partie),
  };
}

export function devinetteEnCours(session: SessionIntrus): DevinetteEnCours {
  const etape = exigerPhase(session, 'devinette');
  const joueur = session.partie.joueurs[etape.joueur];
  return {
    ...visible(joueur),
    role: joueur.role === 'intrus' ? 'intrus' : 'sans-mot',
    verification: reponseDonnee(etape)
      ? {
          motCivil: session.partie.paire.motCivil,
          pourTous: motMontrableATous(session.partie),
        }
      : null,
  };
}

export function resultatDeLaPartie(session: SessionIntrus): ResultatPartie {
  exigerPhase(session, 'fin');
  const { partie } = session;
  if (partie.vainqueur === null) {
    throw new ErreurSession('SESSION_INVALIDE', 'partie finie sans vainqueur');
  }
  const points = calculerPoints(partie);
  return {
    vainqueur: partie.vainqueur,
    motCivil: partie.paire.motCivil,
    motIntrus: partie.paire.motIntrus,
    nombreIntrus: session.configuration.nombreIntrus,
    joueurs: partie.joueurs.map((joueur) => ({
      ...visible(joueur),
      role: joueur.role,
      elimine: joueur.elimine,
      inseparable: joueur.inseparable !== undefined,
      enqueteur: joueur.enqueteur === true,
      points: points.find((ligne) => ligne.joueur === joueur.id)?.points ?? 0,
    })),
  };
}

function inseparableDe(session: SessionIntrus, joueur: Joueur): Joueur | null {
  return joueur.inseparable === undefined ? null : session.partie.joueurs[joueur.inseparable];
}

function visible(joueur: Joueur): JoueurVisible {
  return { id: joueur.id, prenom: joueur.prenom };
}
