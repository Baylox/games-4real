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
  const { version, configuration, tours, restants, etape } = valeur;
  if (
    version !== VERSION_SESSION ||
    !estConfiguration(configuration) ||
    !Number.isInteger(tours) ||
    (tours as number) < 0 ||
    !estObjet(etape)
  ) {
    return false;
  }
  // Avec la pendule, deux temps restants, jamais négatifs ; sans elle (et dans les parties
  // enregistrées avant l'option), aucun temps, ni attente de « Commencer », ni pause.
  const avecPendule = configuration.avecPendule === true;
  if (avecPendule ? !estDuoDeDurees(restants) : restants !== undefined) {
    return false;
  }
  switch (etape['phase']) {
    case 'pret':
      return avecPendule;
    case 'tour':
      return (
        estDuTour(etape) &&
        estHeureDuCoupJoue(etape['coupJoueA'], etape['piece']) &&
        (avecPendule ? estInstant(etape['debut']) : etape['debut'] === undefined)
      );
    case 'pause':
      return (
        avecPendule &&
        estDuTour(etape) &&
        etape['coupJoueA'] === undefined &&
        typeof etape['apresRechargement'] === 'boolean'
      );
    case 'fin':
      return estIssue(etape['issue'], avecPendule);
    default:
      return false;
  }
}

/** Le joueur au trait et le dé de son tour. */
function estDuTour(etape: Objet): boolean {
  return (
    estJoueur(etape['joueur']) &&
    estTirage(etape['piece'], etape['lanceA']) &&
    sontEcartees(etape['ecartees'], etape['piece'])
  );
}

/** Pas encore lancé (les deux `null`), ou une pièce tirée à une heure donnée. */
function estTirage(piece: unknown, lanceA: unknown): boolean {
  if (piece === null) {
    return lanceA === null;
  }
  return estPiece(piece) && typeof lanceA === 'number' && Number.isFinite(lanceA);
}

/**
 * Absentes (partie enregistrée avant cette liste), ou des pièces distinctes, écartées après un
 * lancer : ni la pièce tirée, ni une liste sans pièce tirée.
 */
function sontEcartees(ecartees: unknown, piece: unknown): boolean {
  if (ecartees === undefined) {
    return true;
  }
  return (
    Array.isArray(ecartees) &&
    ecartees.every(estPiece) &&
    new Set(ecartees).size === ecartees.length &&
    (ecartees.length === 0 || (estPiece(piece) && !ecartees.includes(piece)))
  );
}

/** Absente, ou une heure gardée seulement tant que le dé n'est pas lancé. */
function estHeureDuCoupJoue(coupJoueA: unknown, piece: unknown): boolean {
  if (coupJoueA === undefined) {
    return true;
  }
  return piece === null && typeof coupJoueA === 'number' && Number.isFinite(coupJoueA);
}

/** Le temps ne tombe qu'avec la pendule. */
function estIssue(valeur: unknown, avecPendule: boolean): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  switch (valeur['comment']) {
    case 'nulle':
      return true;
    case 'victoire':
      return estJoueur(valeur['gagnant']);
    case 'temps':
      return avecPendule && estJoueur(valeur['gagnant']);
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

function estDuoDeDurees(valeur: unknown): boolean {
  return (
    Array.isArray(valeur) &&
    valeur.length === 2 &&
    valeur.every((duree) => typeof duree === 'number' && Number.isFinite(duree) && duree >= 0)
  );
}

function estInstant(valeur: unknown): boolean {
  return (
    estObjet(valeur) && Number.isFinite(valeur['murale']) && Number.isFinite(valeur['monotone'])
  );
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estJoueur(valeur: unknown): boolean {
  return valeur === 0 || valeur === 1;
}
