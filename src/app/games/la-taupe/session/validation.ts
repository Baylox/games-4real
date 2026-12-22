import { validerConfiguration } from '../domaine/configuration';
import { battus, JOUEURS_A_L_ECHIQUIER, votants } from '../domaine/jugement';
import type { Camp, Configuration } from '../domaine/types';
import { QUESTIONS_PAR_JURE, VERSION_SESSION, type SessionTaupe } from './types';

type Objet = Record<string, unknown>;

/** Contrôle complet d'une session relue du stockage : une session abîmée n'est pas reprise. */
export function estSessionTaupe(valeur: unknown): valeur is SessionTaupe {
  if (!estObjet(valeur) || valeur['version'] !== VERSION_SESSION) {
    return false;
  }
  const { configuration, taupe, restants, tempsPris, questions, etape } = valeur;
  if (!estConfiguration(configuration)) {
    return false;
  }
  const joueurs = configuration.prenoms.length;
  return (
    estPlace(taupe, 0, JOUEURS_A_L_ECHIQUIER) &&
    estListe(restants, 2, estDuree) &&
    estListe(tempsPris, JOUEURS_A_L_ECHIQUIER, estDuree) &&
    estListe(questions, joueurs - JOUEURS_A_L_ECHIQUIER, (nombre) =>
      estPlace(nombre, 0, QUESTIONS_PAR_JURE + 1),
    ) &&
    estObjet(etape) &&
    estEtape(etape, joueurs)
  );
}

function estEtape(etape: Objet, joueurs: number): boolean {
  const { phase, joueur, vu, arrivee, coup, debut, apresRechargement, jure, issue, votes } = etape;
  switch (phase) {
    case 'roles':
      return (
        estPlace(joueur, 0, JOUEURS_A_L_ECHIQUIER) && typeof vu === 'boolean' && estHeure(arrivee)
      );
    case 'pret':
      return true;
    case 'tour':
      return estCoup(coup) && estInstant(debut);
    case 'pause':
      return estCoup(coup) && typeof apresRechargement === 'boolean';
    case 'question':
      return estCoup(coup) && (jure === null || estPlace(jure, JOUEURS_A_L_ECHIQUIER, joueurs));
    case 'jugement':
      return estDefaite(issue) && estCoup(coup) && estHeure(debut);
    case 'vote':
      return (
        estDefaite(issue) &&
        estVotes(votes, issue.battu) &&
        votes.length < votants(issue.battu, joueurs).length &&
        estHeure(arrivee)
      );
    case 'depouillement':
      return estCoup(coup) && estIssueVotee(issue, votes, joueurs) && estHeure(arrivee);
    case 'fin':
      return estIssueVotee(issue, votes, joueurs) && estHeure(arrivee);
    default:
      return false;
  }
}

/** Une nulle sans vote, ou une défaite sur laquelle tout le monde a voté. */
function estIssueVotee(issue: unknown, votes: unknown, joueurs: number): boolean {
  if (estDefaite(issue)) {
    return estVotes(votes, issue.battu) && votes.length === votants(issue.battu, joueurs).length;
  }
  return (
    estObjet(issue) && issue['comment'] === 'nulle' && Array.isArray(votes) && votes.length === 0
  );
}

function estDefaite(valeur: unknown): valeur is { comment: 'temps' | 'mat'; battu: Camp } {
  return (
    estObjet(valeur) &&
    (valeur['comment'] === 'temps' || valeur['comment'] === 'mat') &&
    (valeur['battu'] === 0 || valeur['battu'] === 1)
  );
}

function estVotes(valeur: unknown, battu: Camp): valeur is readonly number[] {
  return Array.isArray(valeur) && valeur.every((vote) => battus(battu).includes(vote as number));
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

function estListe(
  valeur: unknown,
  longueur: number,
  estElement: (element: unknown) => boolean,
): boolean {
  return Array.isArray(valeur) && valeur.length === longueur && valeur.every(estElement);
}

/** Un entier de `minimum` compris à `borne` exclue. */
function estPlace(valeur: unknown, minimum: number, borne: number): boolean {
  return Number.isInteger(valeur) && Number(valeur) >= minimum && Number(valeur) < borne;
}

const estCoup = (valeur: unknown): boolean => estPlace(valeur, 0, Infinity);

const estHeure = (valeur: unknown): boolean => Number.isFinite(valeur);

const estDuree = (valeur: unknown): boolean => estHeure(valeur) && Number(valeur) >= 0;

function estInstant(valeur: unknown): boolean {
  return estObjet(valeur) && estHeure(valeur['murale']) && estHeure(valeur['monotone']);
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}
