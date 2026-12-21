import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import type { DonneesPaires } from '../domaine/types';

export interface OptionRole {
  readonly possible: boolean;
  /** Nombre minimal de joueurs pour cette option, `null` si elle n'est jamais possible. */
  readonly joueursRequis: number | null;
}

export interface OptionIntrus extends OptionRole {
  readonly nombre: number;
}

export interface OptionsConfiguration {
  readonly intrus: readonly OptionIntrus[];
  readonly sansMot: OptionRole;
  readonly dindon: OptionRole;
  readonly inseparables: OptionRole;
  readonly enqueteur: OptionRole;
}

const LIMITE_DE_RECHERCHE = 100;

/**
 * Déduit les choix possibles des règles du domaine, sans les dupliquer.
 * Chaque rôle en option tient compte de ceux qui le précèdent : le provocateur du joueur sans mot,
 * les inséparables du joueur sans mot et du provocateur, l'enquêteur de tous les autres. L'enquêteur se
 * joue avec le vote secret : il est supposé coché ici, l'écran de configuration le demande à part.
 */
export function optionsDeConfiguration(
  prenoms: readonly string[],
  nombreIntrus: number,
  donnees: DonneesPaires,
  joueurSansMot = false,
  dindon = false,
  inseparables = false,
): OptionsConfiguration {
  const nombreJoueurs = prenoms.length;
  const intrus: OptionIntrus[] = [];
  for (let nombre = 1; nombre <= LIMITE_DE_RECHERCHE; nombre++) {
    const joueursRequis = minimumDeJoueurs({ nombreIntrus: nombre }, donnees);
    if (joueursRequis === null) {
      break;
    }
    intrus.push({
      nombre,
      possible: estAcceptee(nombreJoueurs, { nombreIntrus: nombre }, donnees),
      joueursRequis,
    });
  }
  return {
    intrus,
    sansMot: option(nombreJoueurs, { nombreIntrus, joueurSansMot: true }, donnees),
    dindon: option(nombreJoueurs, { nombreIntrus, joueurSansMot, dindon: true }, donnees),
    inseparables: option(
      nombreJoueurs,
      { nombreIntrus, joueurSansMot, dindon, inseparables: true },
      donnees,
    ),
    enqueteur: option(
      nombreJoueurs,
      { nombreIntrus, joueurSansMot, dindon, inseparables, enqueteur: true },
      donnees,
    ),
  };
}

interface Roles {
  readonly nombreIntrus: number;
  readonly joueurSansMot?: boolean;
  readonly dindon?: boolean;
  readonly inseparables?: boolean;
  readonly enqueteur?: boolean;
}

function option(nombreJoueurs: number, roles: Roles, donnees: DonneesPaires): OptionRole {
  return {
    possible: estAcceptee(nombreJoueurs, roles, donnees),
    joueursRequis: minimumDeJoueurs(roles, donnees),
  };
}

function minimumDeJoueurs(roles: Roles, donnees: DonneesPaires): number | null {
  for (let nombreJoueurs = 1; nombreJoueurs <= LIMITE_DE_RECHERCHE; nombreJoueurs++) {
    if (estAcceptee(nombreJoueurs, roles, donnees)) {
      return nombreJoueurs;
    }
  }
  return null;
}

function estAcceptee(
  nombreJoueurs: number,
  {
    nombreIntrus,
    joueurSansMot = false,
    dindon = false,
    inseparables = false,
    enqueteur = false,
  }: Roles,
  donnees: DonneesPaires,
): boolean {
  try {
    validerConfiguration(
      {
        prenoms: Array.from({ length: nombreJoueurs }, (_, i) => `Joueur ${i + 1}`),
        nombreIntrus,
        joueurSansMot,
        dindon,
        inseparables,
        enqueteur,
        voteSecret: enqueteur,
        categories: donnees.categories.filter((c) => c.paires.length > 0).map((c) => c.id),
      },
      donnees,
    );
    return true;
  } catch (erreur) {
    if (erreur instanceof ErreurJeu) {
      return false;
    }
    throw erreur;
  }
}
