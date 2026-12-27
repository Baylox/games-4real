export type Alea = () => number;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone fait le tour dans cet ordre. */
  readonly prenoms: readonly string[];
  /** Les alibis écrits par la famille rejoignent ceux du jeu. Absent : sans eux. */
  readonly avecAlibisFamille?: boolean;
}

/** Deux joueurs différents, désignés par leur position dans la tablée. */
export type Paire = readonly [number, number];

export type Camp = 'complices' | 'innocents';

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'LISTE_TROP_COURTE'
  | 'CHOIX_INVALIDE';
