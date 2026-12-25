export type Alea = () => number;

export interface Configuration {
  /** Les joueurs présents, dans l'ordre de la tablée : le téléphone fait le tour dans cet ordre. */
  readonly prenoms: readonly string[];
}

/** Deux personnes différentes, désignées par leur place, la plus petite d'abord. */
export type Paire = readonly [number, number];

/** Ce que dit l'informateur, ou ce que raconte celui qui a raccroché. */
export interface Tuyau {
  readonly paire: Paire;
  readonly memeCamp: boolean;
}

export type Camp = 'honnetes' | 'voleurs';

/** Les personnes accusées par la table ; `egalite` si elle n'a pas su trancher, deux fois. */
export type Accusation = readonly number[] | 'egalite';

export type Raison = 'aucun-vol' | 'tout-vole' | 'demasques' | 'innocent-accuse' | 'egalite';

export interface Verdict {
  readonly vainqueur: Camp;
  readonly raison: Raison;
}

export type CodeErreur =
  | 'PAS_ASSEZ_DE_JOUEURS'
  | 'TROP_DE_JOUEURS'
  | 'PRENOM_VIDE'
  | 'PRENOM_EN_DOUBLE'
  | 'LISTE_TROP_COURTE'
  | 'CHOIX_INVALIDE'
  | 'PAIRE_DEJA_SORTIE';
