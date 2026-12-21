import { validerConfiguration } from '../domaine/configuration';
import type { AncienneSerieDeCibles, ConfigurationEnregistree } from '../domaine/types';
import { VERSION_SESSION, type SessionChrono } from './types';

type Objet = Record<string, unknown>;

/** Contrôle complet d'une session relue du stockage : une session abîmée n'est pas reprise. */
export function estSessionChrono(valeur: unknown): valeur is SessionChrono {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, manche, joueur, temps, manchesJouees, etape } = valeur;
  if (version !== VERSION_SESSION || !estConfiguration(configuration)) {
    return false;
  }
  const nombre = configuration.prenoms.length;
  if (
    !estEntier(manche) ||
    manche < 1 ||
    manche > configuration.manches ||
    !estEntier(joueur) ||
    joueur < 0 ||
    joueur >= nombre ||
    !Array.isArray(temps) ||
    temps.length !== nombre ||
    !temps.every((valeur) => valeur === null || estTemps(valeur)) ||
    !Array.isArray(manchesJouees) ||
    !manchesJouees.every(
      (tempsDeLaManche) =>
        Array.isArray(tempsDeLaManche) &&
        tempsDeLaManche.length === nombre &&
        tempsDeLaManche.every(estTemps),
    ) ||
    !estObjet(etape)
  ) {
    return false;
  }
  // Pendant une manche, ceux qui précèdent le joueur en cours ont un temps, les autres non.
  const tempsJusquAuJoueur = (inclus: boolean): boolean =>
    temps.every((valeur, id) => (id < joueur || (inclus && id === joueur)) === (valeur !== null));
  const encore = manchesJouees.length === manche - 1;
  switch (etape['phase']) {
    case 'passage':
      return encore && tempsJusquAuJoueur(false);
    case 'essai':
      return encore && tempsJusquAuJoueur(false) && typeof etape['interrompu'] === 'boolean';
    case 'chrono':
      return encore && tempsJusquAuJoueur(false) && Number.isFinite(etape['depart']);
    case 'revelation':
      return manchesJouees.length === manche && joueur === nombre - 1 && tempsJusquAuJoueur(true);
    case 'fin':
      return manche === configuration.manches && manchesJouees.length === manche;
    default:
      return false;
  }
}

const ANCIENNES_SERIES_DE_CIBLES: readonly unknown[] = [
  'habituelles',
  'petits',
] satisfies AncienneSerieDeCibles[];

function estConfiguration(valeur: unknown): valeur is ConfigurationEnregistree {
  if (!estObjet(valeur) || !Array.isArray(valeur['prenoms'])) {
    return false;
  }
  if (!valeur['prenoms'].every((prenom) => typeof prenom === 'string')) {
    return false;
  }
  for (const option of ['sansDepasser', 'sansRepere']) {
    if (valeur[option] !== undefined && typeof valeur[option] !== 'boolean') {
      return false;
    }
  }
  // L'ancien choix des cibles : une partie enregistrée avec lui se termine avec ses cibles.
  if (valeur['cibles'] !== undefined && !ANCIENNES_SERIES_DE_CIBLES.includes(valeur['cibles'])) {
    return false;
  }
  try {
    validerConfiguration(valeur as unknown as ConfigurationEnregistree);
    return true;
  } catch {
    return false;
  }
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estEntier(valeur: unknown): valeur is number {
  return Number.isInteger(valeur);
}

function estTemps(valeur: unknown): valeur is number {
  return estEntier(valeur) && valeur >= 0;
}
