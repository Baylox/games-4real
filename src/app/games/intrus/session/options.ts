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
}

const LIMITE_DE_RECHERCHE = 100;

/** Déduit les choix possibles des règles du domaine, sans les dupliquer. */
export function optionsDeConfiguration(
  prenoms: readonly string[],
  nombreIntrus: number,
  donnees: DonneesPaires,
): OptionsConfiguration {
  const nombreJoueurs = prenoms.length;
  const intrus: OptionIntrus[] = [];
  for (let nombre = 1; nombre <= LIMITE_DE_RECHERCHE; nombre++) {
    const joueursRequis = minimumDeJoueurs(nombre, false, donnees);
    if (joueursRequis === null) {
      break;
    }
    intrus.push({
      nombre,
      possible: estAcceptee(nombreJoueurs, nombre, false, donnees),
      joueursRequis,
    });
  }
  return {
    intrus,
    sansMot: {
      possible: estAcceptee(nombreJoueurs, nombreIntrus, true, donnees),
      joueursRequis: minimumDeJoueurs(nombreIntrus, true, donnees),
    },
  };
}

function minimumDeJoueurs(
  nombreIntrus: number,
  joueurSansMot: boolean,
  donnees: DonneesPaires,
): number | null {
  for (let nombreJoueurs = 1; nombreJoueurs <= LIMITE_DE_RECHERCHE; nombreJoueurs++) {
    if (estAcceptee(nombreJoueurs, nombreIntrus, joueurSansMot, donnees)) {
      return nombreJoueurs;
    }
  }
  return null;
}

function estAcceptee(
  nombreJoueurs: number,
  nombreIntrus: number,
  joueurSansMot: boolean,
  donnees: DonneesPaires,
): boolean {
  try {
    validerConfiguration(
      {
        prenoms: Array.from({ length: nombreJoueurs }, (_, i) => `Joueur ${i + 1}`),
        nombreIntrus,
        joueurSansMot,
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
