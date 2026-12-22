import { estContrainte } from '../domaine/contraintes';
import { estDureeMinuteur } from '../domaine/minuteur';
import type {
  Configuration,
  Elimination,
  Joueur,
  PaireTiree,
  Partie,
  Role,
  StatutPartie,
  Vainqueur,
} from '../domaine/types';
import { VERSION_SESSION, type SessionIntrus } from './types';

const ROLES: readonly Role[] = ['civil', 'intrus', 'sans-mot', 'dindon'];
const STATUTS: readonly StatutPartie[] = ['en-cours', 'attente-devinette', 'terminee'];
const VAINQUEURS: readonly Vainqueur[] = ['civils', 'intrus', 'sans-mot'];

type Objet = Record<string, unknown>;

export function estSessionIntrus(valeur: unknown): valeur is SessionIntrus {
  if (!estObjet(valeur)) {
    return false;
  }
  const {
    version,
    configuration,
    partie,
    pairesJouees,
    tour,
    etape,
    contraintes,
    arriveeEcran,
    enquete,
  } = valeur;
  return (
    version === VERSION_SESSION &&
    estConfiguration(configuration) &&
    estPartie(partie) &&
    configuration.prenoms.length === partie.joueurs.length &&
    sontInseparablesCoherents(partie, configuration) &&
    estEnqueteurCoherent(partie, configuration, enquete) &&
    estListeDeTextes(pairesJouees) &&
    estEntier(tour) &&
    tour >= 1 &&
    estEtapeCoherente(etape, partie, configuration) &&
    sontContraintesCoherentes(contraintes, configuration, etape) &&
    (arriveeEcran === undefined || estEntier(arriveeEcran))
  );
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  return (
    estObjet(valeur) &&
    estListeDeTextes(valeur['prenoms']) &&
    estEntier(valeur['nombreIntrus']) &&
    typeof valeur['joueurSansMot'] === 'boolean' &&
    (valeur['dindon'] === undefined || typeof valeur['dindon'] === 'boolean') &&
    (valeur['inseparables'] === undefined || typeof valeur['inseparables'] === 'boolean') &&
    (valeur['intrusLeSait'] === undefined || typeof valeur['intrusLeSait'] === 'boolean') &&
    (valeur['contrainteDuTour'] === undefined || typeof valeur['contrainteDuTour'] === 'boolean') &&
    (valeur['minuteurDiscussion'] === undefined ||
      estDureeMinuteur(valeur['minuteurDiscussion'])) &&
    (valeur['voteSecret'] === undefined || typeof valeur['voteSecret'] === 'boolean') &&
    (valeur['enqueteur'] === undefined || typeof valeur['enqueteur'] === 'boolean') &&
    (valeur['indicesChronometres'] === undefined ||
      typeof valeur['indicesChronometres'] === 'boolean') &&
    estListeDeTextes(valeur['categories'])
  );
}

function estPartie(valeur: unknown): valeur is Partie {
  if (!estObjet(valeur)) {
    return false;
  }
  const { joueurs, paire, statut, vainqueur, eliminations } = valeur;
  if (!Array.isArray(joueurs) || !joueurs.every((joueur, index) => estJoueur(joueur, index))) {
    return false;
  }
  const nombreJoueurs = joueurs.length;
  return (
    estPaireTiree(paire) &&
    STATUTS.includes(statut as StatutPartie) &&
    (vainqueur === null || VAINQUEURS.includes(vainqueur as Vainqueur)) &&
    (statut === 'terminee') === (vainqueur !== null) &&
    Array.isArray(eliminations) &&
    eliminations.every((elimination) => estElimination(elimination, nombreJoueurs))
  );
}

function estJoueur(valeur: unknown, position: number): valeur is Joueur {
  return (
    estObjet(valeur) &&
    valeur['id'] === position &&
    typeof valeur['prenom'] === 'string' &&
    ROLES.includes(valeur['role'] as Role) &&
    (valeur['mot'] === null || typeof valeur['mot'] === 'string') &&
    typeof valeur['elimine'] === 'boolean' &&
    (valeur['inseparable'] === undefined || estEntier(valeur['inseparable'])) &&
    (valeur['enqueteur'] === undefined || valeur['enqueteur'] === true)
  );
}

function estPaireTiree(valeur: unknown): valeur is PaireTiree {
  return (
    estObjet(valeur) &&
    ['identifiant', 'idCategorie', 'motCivil', 'motIntrus'].every(
      (cle) => typeof valeur[cle] === 'string',
    )
  );
}

function estElimination(valeur: unknown, nombreJoueurs: number): valeur is Elimination {
  return (
    estObjet(valeur) &&
    estPosition(valeur['joueur'], nombreJoueurs) &&
    ROLES.includes(valeur['role'] as Role) &&
    (valeur['emporte'] === undefined || estPosition(valeur['emporte'], nombreJoueurs))
  );
}

/**
 * Sans l'option, personne n'est lié. Avec elle, exactement deux civils le sont, l'un à l'autre,
 * et ils sont en jeu ou hors jeu ensemble. Une élimination emporte l'inséparable du joueur éliminé,
 * et personne d'autre.
 */
function sontInseparablesCoherents(partie: Partie, configuration: Configuration): boolean {
  const { joueurs, eliminations } = partie;
  const lies = joueurs.filter((joueur) => joueur.inseparable !== undefined);
  if (lies.length !== (configuration.inseparables === true ? 2 : 0)) {
    return false;
  }
  const liensCoherents = lies.every((joueur) => {
    const autre = joueurs.find((candidat) => candidat.id === joueur.inseparable);
    return (
      autre !== undefined &&
      autre.id !== joueur.id &&
      autre.inseparable === joueur.id &&
      joueur.role === 'civil' &&
      autre.role === 'civil' &&
      autre.elimine === joueur.elimine
    );
  });
  return (
    liensCoherents &&
    eliminations.every(
      (elimination) => elimination.emporte === joueurs[elimination.joueur].inseparable,
    )
  );
}

/**
 * Avec l'option, et seulement avec elle, un seul enquêteur, civil ordinaire (ni dindon ni
 * inséparable). Son enquête, s'il l'a faite, porte sur un autre joueur de la partie.
 */
function estEnqueteurCoherent(
  partie: Partie,
  configuration: Configuration,
  enquete: unknown,
): boolean {
  const enqueteurs = partie.joueurs.filter((joueur) => joueur.enqueteur === true);
  if (configuration.enqueteur !== true) {
    return enqueteurs.length === 0 && enquete === undefined;
  }
  const [enqueteur] = enqueteurs;
  if (
    enqueteurs.length !== 1 ||
    enqueteur.role !== 'civil' ||
    enqueteur.inseparable !== undefined
  ) {
    return false;
  }
  return (
    enquete === undefined ||
    (estObjet(enquete) &&
      estPosition(enquete['cible'], partie.joueurs.length) &&
      enquete['cible'] !== enqueteur.id)
  );
}

function estEtapeCoherente(valeur: unknown, partie: Partie, configuration: Configuration): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const nombreJoueurs = partie.joueurs.length;
  const derniereElimination = partie.eliminations.at(-1);
  switch (valeur['phase']) {
    case 'distribution':
      return (
        partie.statut === 'en-cours' &&
        estPosition(valeur['joueur'], nombreJoueurs) &&
        typeof valeur['motVu'] === 'boolean'
      );
    case 'indices':
      return (
        partie.statut === 'en-cours' &&
        estOrdreDuTour(valeur['ordre'], partie) &&
        estParoleCoherente(valeur['parole'], valeur['ordre'] as unknown[], configuration)
      );
    case 'vote':
      return (
        partie.statut === 'en-cours' &&
        estFinDeDiscussionCoherente(valeur['finDiscussion'], configuration) &&
        estScrutinCoherent(valeur['scrutin'], partie, configuration)
      );
    case 'revelation':
      return derniereElimination !== undefined && valeur['joueur'] === derniereElimination.joueur;
    case 'devinette':
      return (
        partie.statut === 'attente-devinette' &&
        (derniereElimination?.role === 'sans-mot' || derniereElimination?.role === 'intrus') &&
        valeur['joueur'] === derniereElimination.joueur &&
        (valeur['reponseDite'] === undefined || valeur['reponseDite'] === true) &&
        estReponseCoherente(valeur['reponse'])
      );
    case 'fin':
      return partie.statut === 'terminee';
    default:
      return false;
  }
}

/** Le mot écrit dans une ancienne version, jamais vide ; absent depuis que la réponse se dit. */
function estReponseCoherente(valeur: unknown): boolean {
  return valeur === undefined || (typeof valeur === 'string' && valeur.trim() !== '');
}

/** Un vote a son heure de fin de discussion si, et seulement si, le minuteur est choisi. */
function estFinDeDiscussionCoherente(valeur: unknown, configuration: Configuration): boolean {
  return configuration.minuteurDiscussion === undefined ? valeur === undefined : estEntier(valeur);
}

/**
 * Un vote secret n'existe qu'avec la variante. Ses candidats sont des joueurs en jeu, au moins
 * deux, tous ceux en jeu au premier vote. Chaque voix va à un candidat autre que son votant, et il
 * n'y a jamais plus de voix que de votants. Personne ne tient le téléphone une fois tout le monde
 * passé.
 */
function estScrutinCoherent(
  valeur: unknown,
  partie: Partie,
  configuration: Configuration,
): boolean {
  if (valeur === undefined) {
    return true;
  }
  if (configuration.voteSecret !== true || !estObjet(valeur)) {
    return false;
  }
  const { candidats, voix, enMain, revote } = valeur;
  const enJeu = partie.joueurs.filter((joueur) => !joueur.elimine).map((joueur) => joueur.id);
  if (
    !Array.isArray(candidats) ||
    !Array.isArray(voix) ||
    typeof enMain !== 'boolean' ||
    typeof revote !== 'boolean'
  ) {
    return false;
  }
  const candidatsCoherents =
    candidats.length >= 2 &&
    new Set(candidats).size === candidats.length &&
    candidats.every((id) => enJeu.includes(id as number)) &&
    (revote || candidats.length === enJeu.length);
  const voixCoherentes =
    voix.length <= enJeu.length &&
    voix.every((cible, rang) => candidats.includes(cible) && cible !== enJeu[rang]);
  return candidatsCoherents && voixCoherentes && !(enMain && voix.length === enJeu.length);
}

/** Avec les indices chronométrés, et seulement avec eux, la parole est à un joueur de l'ordre, une fois le chrono lancé. */
function estParoleCoherente(
  valeur: unknown,
  ordre: readonly unknown[],
  configuration: Configuration,
): boolean {
  return (
    valeur === undefined ||
    (configuration.indicesChronometres === true && estPosition(valeur, ordre.length))
  );
}

/** Avec la variante, un tour d'indices a forcément sa contrainte. */
function sontContraintesCoherentes(
  valeur: unknown,
  configuration: Configuration,
  etape: unknown,
): boolean {
  if (valeur === undefined) {
    return !(
      configuration.contrainteDuTour === true &&
      estObjet(etape) &&
      etape['phase'] === 'indices'
    );
  }
  if (!Array.isArray(valeur) || !valeur.every(estContrainte)) {
    return false;
  }
  return !(estObjet(etape) && etape['phase'] === 'indices') || valeur.length > 0;
}

function estOrdreDuTour(valeur: unknown, partie: Partie): boolean {
  const enJeu = partie.joueurs.filter((joueur) => !joueur.elimine).map((joueur) => joueur.id);
  return (
    Array.isArray(valeur) &&
    valeur.length === enJeu.length &&
    new Set(valeur).size === valeur.length &&
    valeur.every((id) => enJeu.includes(id as number))
  );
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
