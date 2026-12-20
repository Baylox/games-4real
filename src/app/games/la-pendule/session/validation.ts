import { validerConfiguration } from '../domaine/configuration';
import type { Configuration } from '../domaine/types';
import { VERSION_SESSION, type SessionPendule } from './types';

type Objet = Record<string, unknown>;

/** Contrôle complet d'une session relue du stockage : une session abîmée n'est pas reprise. */
export function estSessionPendule(valeur: unknown): valeur is SessionPendule {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, restants, etape } = valeur;
  if (
    version !== VERSION_SESSION ||
    !estConfiguration(configuration) ||
    !Array.isArray(restants) ||
    restants.length !== 2 ||
    !restants.every(estDuree) ||
    !estObjet(etape)
  ) {
    return false;
  }
  switch (etape['phase']) {
    case 'pret':
      return true;
    case 'tour':
      return estJoueur(etape['joueur']) && estInstant(etape['debut']);
    case 'pause':
      return estJoueur(etape['joueur']) && typeof etape['apresRechargement'] === 'boolean';
    case 'fin':
      return estIssue(etape['issue']);
    default:
      return false;
  }
}

function estIssue(valeur: unknown): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  switch (valeur['comment']) {
    case 'nulle':
      return true;
    case 'temps':
    case 'mat':
      return estJoueur(valeur['gagnant']);
    default:
      return false;
  }
}

function estInstant(valeur: unknown): boolean {
  return (
    estObjet(valeur) && Number.isFinite(valeur['murale']) && Number.isFinite(valeur['monotone'])
  );
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (
    !estObjet(valeur) ||
    !['undefined', 'boolean'].includes(typeof valeur['armageddon']) ||
    !Array.isArray(valeur['prenoms']) ||
    !Array.isArray(valeur['minutes']) ||
    !valeur['prenoms'].every((prenom) => typeof prenom === 'string')
  ) {
    return false;
  }
  try {
    validerConfiguration(valeur as unknown as Configuration);
    return true;
  } catch {
    return false;
  }
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estJoueur(valeur: unknown): boolean {
  return valeur === 0 || valeur === 1;
}

function estDuree(valeur: unknown): boolean {
  return typeof valeur === 'number' && Number.isFinite(valeur) && valeur >= 0;
}
