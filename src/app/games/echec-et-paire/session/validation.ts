import { ACCUSATIONS_PAR_JOUEUR, PIECES, PRISES_PAR_TYPE_AU_PLUS } from '../domaine/duel';
import { validerConfiguration } from '../domaine/configuration';
import type { Configuration } from '../domaine/types';
import { VERSION_SESSION, type SessionPaire } from './types';

type Objet = Record<string, unknown>;

const EFFETS = ['rate', 'touche', 'prise-notee', 'bien-vu', 'fausse-accusation'];

/** Contrôle complet d'une session relue du stockage : une session abîmée n'est pas reprise. */
export function estSessionPaire(valeur: unknown): valeur is SessionPaire {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, duel, restants, annonce, etape } = valeur;
  if (
    version !== VERSION_SESSION ||
    !estConfiguration(configuration) ||
    !estDuel(duel) ||
    !estDuo(restants, estDuree) ||
    !(annonce === null || estAnnonce(annonce)) ||
    !estObjet(etape)
  ) {
    return false;
  }
  switch (etape['phase']) {
    case 'decouverte':
      return estJoueur(etape['joueur']) && typeof etape['enMain'] === 'boolean';
    case 'pret':
      return true;
    case 'tour':
      return estJoueur(etape['joueur']) && estInstant(etape['debut']) && estActionDuTour(etape);
    case 'pause':
      return (
        estJoueur(etape['joueur']) &&
        estBooleen(etape['apresRechargement']) &&
        estActionDuTour(etape)
      );
    case 'fin':
      return estIssue(etape['issue']);
    default:
      return false;
  }
}

/**
 * Une prise déclarée ou une accusation, jamais les deux dans le même tour. Sans `accusationFaite`
 * (partie enregistrée avant la règle d'une action par tour), aucune accusation ce tour-ci.
 */
function estActionDuTour(etape: Objet): boolean {
  const { priseDeclaree, accusationFaite } = etape;
  return (
    estBooleen(priseDeclaree) &&
    (accusationFaite === undefined || estBooleen(accusationFaite)) &&
    !(priseDeclaree === true && accusationFaite === true)
  );
}

function estDuel(valeur: unknown): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const { paires, prises, accusations, fragiles, devinees, enSilence } = valeur;
  return (
    estDuo(paires, (paire) => PIECES.includes(paire as never)) &&
    estDuo(prises, estPrises) &&
    estDuo(
      accusations,
      (reste) =>
        Number.isInteger(reste) &&
        (reste as number) >= 0 &&
        (reste as number) <= ACCUSATIONS_PAR_JOUEUR,
    ) &&
    estDuo(fragiles, estBooleen) &&
    estDuo(devinees, estBooleen) &&
    (enSilence === undefined || estBooleen(enSilence))
  );
}

function estPrises(valeur: unknown): boolean {
  return (
    estObjet(valeur) &&
    PIECES.every((piece) => {
      const nombre = valeur[piece];
      return (
        Number.isInteger(nombre) &&
        (nombre as number) >= 0 &&
        (nombre as number) <= PRISES_PAR_TYPE_AU_PLUS
      );
    })
  );
}

function estAnnonce(valeur: unknown): boolean {
  return (
    estObjet(valeur) && EFFETS.includes(valeur['effet'] as string) && estJoueur(valeur['joueur'])
  );
}

function estIssue(valeur: unknown): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  switch (valeur['comment']) {
    case 'nulle':
      return true;
    case 'paire':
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

function estDuo(valeur: unknown, estElement: (element: unknown) => boolean): boolean {
  return Array.isArray(valeur) && valeur.length === 2 && valeur.every(estElement);
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estBooleen(valeur: unknown): boolean {
  return typeof valeur === 'boolean';
}

function estJoueur(valeur: unknown): boolean {
  return valeur === 0 || valeur === 1;
}

function estDuree(valeur: unknown): boolean {
  return typeof valeur === 'number' && Number.isFinite(valeur) && valeur >= 0;
}
