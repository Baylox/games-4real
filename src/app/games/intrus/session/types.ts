import type { IdContrainte } from '../domaine/contraintes';
import type { Configuration, IdentifiantPaire, Partie } from '../domaine/types';

export type Etape =
  | { readonly phase: 'distribution'; readonly joueur: number; readonly motVu: boolean }
  /**
   * `parole` : avec les indices chronométrés, le rang, dans `ordre`, de celui qui donne son indice.
   * Son chrono part de l'arrivée de l'écran (`arriveeEcran`), qui change à chaque passage de
   * parole. Absent sans la variante, et tant que la table lit l'écran, avant le premier chrono.
   */
  | { readonly phase: 'indices'; readonly ordre: readonly number[]; readonly parole?: number }
  /**
   * `finDiscussion` : heure de fin du minuteur de discussion, en millisecondes. Absent sans la variante.
   * `scrutin` : le vote secret en cours, absent tant que la table discute ou sans la variante.
   */
  | { readonly phase: 'vote'; readonly finDiscussion?: number; readonly scrutin?: Scrutin }
  | { readonly phase: 'revelation'; readonly joueur: number }
  /**
   * `reponseDite` : l'éliminé a dit son mot à voix haute. Retenu avant de montrer le mot des civils,
   * pour qu'on ne puisse plus revenir en arrière. `reponse` ne vient que des parties d'une ancienne
   * version, où le mot s'écrivait : il vaut une réponse dite.
   */
  | {
      readonly phase: 'devinette';
      readonly joueur: number;
      readonly reponseDite?: true;
      readonly reponse?: string;
    }
  | { readonly phase: 'fin' };

/**
 * Vote secret : le téléphone fait le tour des joueurs en jeu, dans l'ordre de la table. Chacun
 * vote pour un candidat autre que lui-même.
 */
export interface Scrutin {
  /** Ceux pour qui l'on peut voter : tous les joueurs en jeu, ou les ex æquo au revote. */
  readonly candidats: readonly number[];
  /** Une voix par joueur qui a déjà voté, dans l'ordre de la table. */
  readonly voix: readonly number[];
  /** Vrai quand le votant en cours a touché « C’est moi » : son bulletin est à l'écran. */
  readonly enMain: boolean;
  /** Vrai pour un revote entre ex æquo. */
  readonly revote: boolean;
}

export type Phase = Etape['phase'];

export type EtapeDe<P extends Phase> = Extract<Etape, { readonly phase: P }>;

export const VERSION_SESSION = 1;

export interface SessionIntrus {
  readonly version: typeof VERSION_SESSION;
  readonly configuration: Configuration;
  readonly partie: Partie;
  /** Historique de toutes les paires jouées, partie en cours comprise. */
  readonly pairesJouees: readonly IdentifiantPaire[];
  readonly tour: number;
  /** Contraintes tirées depuis le début de la partie, celle du tour en cours en dernier. Absent sans la variante. */
  readonly contraintes?: readonly IdContrainte[];
  readonly etape: Etape;
  /** L'enquête de l'enquêteur, une seule par partie : le joueur sur qui il a enquêté. Absent avant. */
  readonly enquete?: { readonly cible: number };
  /**
   * Instant, en millisecondes, où l'écran en cours est apparu : sert à ignorer un double toucher.
   * Absent d'une session enregistrée avant cette garde.
   */
  readonly arriveeEcran?: number;
}
