import { validerConfiguration } from '../domaine/configuration';
import { estPiece } from '../domaine/de';
import type { Configuration } from '../domaine/types';
import { VERSION_SESSION, type SessionEchecsAuDe } from './types';

type Objet = Record<string, unknown>;

/** Contrôle complet d'une session relue du stockage : une session abîmée n'est pas reprise. */
export function estSessionEchecsAuDe(valeur: unknown): valeur is SessionEchecsAuDe {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, tours, etape } = valeur;
  if (
    version !== VERSION_SESSION ||
    !estConfiguration(configuration) ||
    !Number.isInteger(tours) ||
    (tours as number) < 0 ||
    !estObjet(etape)
  ) {
    return false;
  }
  switch (etape['phase']) {
    case 'tour':
      return estJoueur(etape['joueur']) && estTirage(etape['piece'], etape['lanceA']);
    case 'fin':
      return estIssue(etape['issue']);
    default:
      return false;
  }
}

/** Pas encore lancé (les deux `null`), ou une pièce tirée à une heure donnée. */
function estTirage(piece: unknown, lanceA: unknown): boolean {
  if (piece === null) {
    return lanceA === null;
  }
  return estPiece(piece) && typeof lanceA === 'number' && Number.isFinite(lanceA);
}

function estIssue(valeur: unknown): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  switch (valeur['comment']) {
    case 'nulle':
      return true;
    case 'victoire':
      return estJoueur(valeur['gagnant']);
    default:
      return false;
  }
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (
    !estObjet(valeur) ||
    !Array.isArray(valeur['prenoms']) ||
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
