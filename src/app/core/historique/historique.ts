import { memePrenom, nettoyerPrenom } from '../joueurs/joueurs';

/** Ce qu'un jeu retient d'un joueur à la fin d'une partie. */
export interface JoueurDePartie {
  readonly prenom: string;
  /** Rôle tenu dans la partie, dans le vocabulaire du jeu (« civil », « intrus »…). */
  readonly role: string;
  /** Numéro du vote qui l'a fait sortir (1 pour le premier), `null` s'il a fini la partie en jeu. */
  readonly tourElimination: number | null;
}

/** Une partie terminée, quel que soit le jeu. */
export interface PartieJouee {
  /** Identifiant du jeu, celui du registre (« intrus »). */
  readonly jeu: string;
  /** Camp vainqueur, dans le vocabulaire du jeu (« civils », « intrus »…). */
  readonly vainqueur: string;
  readonly joueurs: readonly JoueurDePartie[];
}

/** Les parties de la soirée, de la plus ancienne à la plus récente. */
export type Historique = readonly PartieJouee[];

export const CLE_HISTORIQUE = 'historique';

export const HISTORIQUE_VIDE: Historique = Object.freeze([]);

/** Au-delà, les plus anciennes parties sont oubliées : le `localStorage` n'est pas extensible. */
export const MAXIMUM_PARTIES = 200;

export function ajouterPartie(historique: Historique, partie: PartieJouee): PartieJouee[] {
  return [...historique, partie].slice(-MAXIMUM_PARTIES);
}

/**
 * Ne garde que les lignes des joueurs encore inscrits, pour qu'un prénom renommé ou retiré
 * pendant la partie ne revienne pas dans l'historique. `null` si plus aucun n'est inscrit.
 * `inscrits` vaut `null` quand la liste des joueurs n'a jamais été enregistrée : la partie est
 * alors gardée telle quelle.
 */
export function partieDesInscrits(
  partie: PartieJouee,
  inscrits: readonly string[] | null,
): PartieJouee | null {
  if (inscrits === null) {
    return partie;
  }
  const joueurs = partie.joueurs.filter((joueur) =>
    inscrits.some((prenom) => memePrenom(prenom, joueur.prenom)),
  );
  if (joueurs.length === 0) {
    return null;
  }
  return joueurs.length === partie.joueurs.length ? partie : { ...partie, joueurs };
}

/**
 * Répercute un renommage. Si le nouveau prénom figure déjà dans l'historique, les deux joueurs
 * n'en font plus qu'un, sous l'écriture déjà connue, comme pour les scores.
 */
export function renommerDansHistorique(
  historique: Historique,
  ancien: string,
  nouveau: string,
): PartieJouee[] {
  const estRenomme = (joueur: JoueurDePartie): boolean => memePrenom(joueur.prenom, ancien);
  const dejaLa = (joueur: JoueurDePartie): boolean =>
    !estRenomme(joueur) && memePrenom(joueur.prenom, nouveau);
  const prenom =
    historique.flatMap((partie) => partie.joueurs).find(dejaLa)?.prenom ?? nettoyerPrenom(nouveau);
  return historique.map((partie) => {
    if (!partie.joueurs.some(estRenomme)) {
      return partie;
    }
    const fusion = partie.joueurs.some(dejaLa);
    return {
      ...partie,
      joueurs: partie.joueurs
        .filter((joueur) => !(fusion && estRenomme(joueur)))
        .map((joueur) => (estRenomme(joueur) ? { ...joueur, prenom } : joueur)),
    };
  });
}

/** Retire les lignes du joueur ; une partie dont il ne reste personne est oubliée. */
export function retirerDeHistorique(historique: Historique, prenom: string): PartieJouee[] {
  return historique
    .map((partie) => {
      const joueurs = partie.joueurs.filter((joueur) => !memePrenom(joueur.prenom, prenom));
      return joueurs.length === partie.joueurs.length ? partie : { ...partie, joueurs };
    })
    .filter((partie) => partie.joueurs.length > 0);
}

function estJoueurDePartie(valeur: unknown): valeur is JoueurDePartie {
  if (typeof valeur !== 'object' || valeur === null) {
    return false;
  }
  const { prenom, role, tourElimination } = valeur as Record<string, unknown>;
  return (
    typeof prenom === 'string' &&
    prenom.trim() !== '' &&
    typeof role === 'string' &&
    (tourElimination === null ||
      (Number.isInteger(tourElimination) && Number(tourElimination) >= 1))
  );
}

function estPartieJouee(valeur: unknown): valeur is PartieJouee {
  if (typeof valeur !== 'object' || valeur === null) {
    return false;
  }
  const { jeu, vainqueur, joueurs } = valeur as Record<string, unknown>;
  return (
    typeof jeu === 'string' &&
    typeof vainqueur === 'string' &&
    Array.isArray(joueurs) &&
    joueurs.every(estJoueurDePartie)
  );
}

export function estHistorique(valeur: unknown): valeur is PartieJouee[] {
  return Array.isArray(valeur) && valeur.every(estPartieJouee);
}
