import { validerConfiguration } from '../domaine/configuration';
import { NUMERO_MAXIMUM, NUMERO_MINIMUM } from '../domaine/numeros';
import { estOrdre } from '../domaine/rangement';
import type { Configuration, MancheJouee, Theme } from '../domaine/types';
import { VERSION_SESSION, type SessionDe1A10 } from './types';

type Objet = Record<string, unknown>;

export function estSessionDe1A10(valeur: unknown): valeur is SessionDe1A10 {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, manche, theme, themesJoues, numeros, manchesJouees } = valeur;
  if (version !== VERSION_SESSION || !estConfiguration(configuration)) {
    return false;
  }
  const nombreJoueurs = configuration.prenoms.length;
  return (
    estEntier(manche) &&
    manche >= 1 &&
    manche <= configuration.manches &&
    estTheme(theme) &&
    estListeDeTextes(themesJoues) &&
    sontNumeros(numeros, nombreJoueurs) &&
    Array.isArray(manchesJouees) &&
    manchesJouees.every((jouee) => estMancheJouee(jouee, nombreJoueurs)) &&
    estEtapeCoherente(valeur['etape'], manche, manchesJouees.length, configuration)
  );
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (!estObjet(valeur) || !estListeDeTextes(valeur['prenoms'])) {
    return false;
  }
  try {
    validerConfiguration(valeur as unknown as Configuration);
    return true;
  } catch {
    return false;
  }
}

function estTheme(valeur: unknown): valeur is Theme {
  return (
    estObjet(valeur) &&
    [valeur['sujet'], valeur['petit'], valeur['grand']].every(
      (texte) => typeof texte === 'string' && texte.trim() !== '',
    )
  );
}

/** Un numéro par joueur, de 1 à 10, tous différents. */
function sontNumeros(valeur: unknown, nombreJoueurs: number): valeur is number[] {
  return (
    Array.isArray(valeur) &&
    valeur.length === nombreJoueurs &&
    new Set(valeur).size === nombreJoueurs &&
    valeur.every(
      (numero) => estEntier(numero) && numero >= NUMERO_MINIMUM && numero <= NUMERO_MAXIMUM,
    )
  );
}

function estMancheJouee(valeur: unknown, nombreJoueurs: number): valeur is MancheJouee {
  return (
    estObjet(valeur) &&
    estOrdre(valeur['ordre'], nombreJoueurs) &&
    sontNumeros(valeur['numeros'], nombreJoueurs)
  );
}

/**
 * Tant que la manche se joue, il y a une manche jouée par manche déjà finie. À la révélation,
 * la manche en cours vient de s'y ajouter. La partie ne finit qu'à la dernière manche.
 */
function estEtapeCoherente(
  valeur: unknown,
  manche: number,
  jouees: number,
  configuration: Configuration,
): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const nombreJoueurs = configuration.prenoms.length;
  switch (valeur['phase']) {
    case 'lecture':
      return (
        jouees === manche - 1 &&
        estPosition(valeur['joueur'], nombreJoueurs) &&
        typeof valeur['vu'] === 'boolean'
      );
    case 'reponses':
      return jouees === manche - 1;
    case 'rangement':
      return jouees === manche - 1 && estOrdre(valeur['ordre'], nombreJoueurs);
    case 'revelation':
      return jouees === manche;
    case 'fin':
      return manche === configuration.manches && jouees === manche;
    default:
      return false;
  }
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estListeDeTextes(valeur: unknown): valeur is string[] {
  return Array.isArray(valeur) && valeur.every((element) => typeof element === 'string');
}

function estEntier(valeur: unknown): valeur is number {
  return Number.isInteger(valeur);
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return estEntier(valeur) && valeur >= 0 && valeur < nombre;
}
