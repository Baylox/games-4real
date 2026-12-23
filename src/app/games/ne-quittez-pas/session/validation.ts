import { validerConfiguration } from '../domaine/configuration';
import { partageDeLaNuit, type Partage } from '../domaine/partage';
import type { Configuration, Tuyau } from '../domaine/types';
import { issueDuCompte } from '../domaine/verdict';
import { DERNIER_ECRAN, VERSION_SESSION, type SessionNuit } from './types';

type Objet = Record<string, unknown>;

export function estSessionNuit(valeur: unknown): valeur is SessionNuit {
  if (!estObjet(valeur) || valeur['version'] !== VERSION_SESSION) {
    return false;
  }
  const { configuration, voleurs, premier, fiches, appels, repondeur } = valeur;
  if (!estConfiguration(configuration)) {
    return false;
  }
  const nombre = configuration.prenoms.length;
  const partage = partageDeLaNuit(nombre);
  return (
    sontDesPlaces(voleurs, partage.sieges) &&
    voleurs.length === partage.voleurs &&
    estPlace(premier, nombre) &&
    Array.isArray(fiches) &&
    estNombreDAppels(fiches.length, nombre, partage) &&
    fiches.every(estFiche) &&
    Array.isArray(appels) &&
    appels.length <= fiches.length &&
    sontDesPlaces(
      appels.map((appel) => (estObjet(appel) ? appel['joueur'] : null)),
      nombre,
    ) &&
    appels.every(
      ({ tuyau, recit }) =>
        estTuyau(tuyau, partage.sieges) && (recit === null || estTuyau(recit, partage.sieges)),
    ) &&
    (repondeur === null || estTuyau(repondeur, partage.sieges)) &&
    estEtapeCoherente(valeur as unknown as SessionNuit)
  );
}

/** À 5 et à 6, une partie enregistrée avec un appel de moins se termine comme elle a commencé. */
const estNombreDAppels = (appels: number, nombre: number, partage: Partage): boolean =>
  appels === partage.appels || ((nombre === 5 || nombre === 6) && appels === partage.appels - 1);

/** Chaque étape suppose ce qui la précède : des appels racontés, la nuit finie, une accusation. */
function estEtapeCoherente(session: SessionNuit): boolean {
  const etape: unknown = session.etape;
  if (!estObjet(etape)) {
    return false;
  }
  const { appels, accuses } = session;
  const nombre = session.configuration.prenoms.length;
  const racontes = appels.filter(({ recit }) => recit !== null).length;
  const tousRacontes = racontes === appels.length;
  const debut = appels.length === 0;
  const nuitFinie = tousRacontes && appels.length === session.fiches.length;
  const enNuit = tousRacontes && !debut && !nuitFinie;
  const appeles = appels.map(({ joueur }) => joueur);
  const { vols, decide } = issueDuCompte(session.voleurs, appeles);
  const { phase } = etape;

  if (phase === 'nuit' || phase === 'fin') {
    const accusationTenue = decide
      ? accuses === null
      : accuses === 'egalite' ||
        (sontDesPlaces(accuses, nombre) &&
          accuses.length === vols &&
          accuses.every((id) => appeles.includes(id)));
    return (
      nuitFinie && accusationTenue && (phase === 'fin' || estPlace(etape['appel'], appels.length))
    );
  }
  if (accuses !== null) {
    return false;
  }
  const estEtapeDeTable = (table: unknown): boolean => {
    if (!estObjet(table)) {
      return false;
    }
    switch (table['phase']) {
      case 'annonce':
        return debut;
      case 'debat':
        return enNuit;
      case 'accusation':
        return nuitFinie && !decide && estTour(table['tour']);
      default:
        return false;
    }
  };
  switch (phase) {
    case 'cartes':
      return debut && estPlace(etape['joueur'], nombre) && typeof etape['vu'] === 'boolean';
    case 'relecture':
      return (
        estEtapeDeTable(etape['retour']) &&
        (etape['joueur'] === null || estPlace(etape['joueur'], nombre))
      );
    case 'sonnerie':
      return (
        (debut || enNuit) &&
        typeof etape['tirage'] === 'boolean' &&
        estPlace(etape['joueur'], nombre) &&
        !appeles.includes(etape['joueur'])
      );
    case 'appel':
      return (
        !debut && racontes === appels.length - 1 && estPlace(etape['ecran'], DERNIER_ECRAN + 1)
      );
    case 'recit':
      return !debut && racontes === appels.length - 1;
    case 'repondeur':
      return enNuit && session.repondeur !== null;
    case 'designation':
      return enNuit;
    case 'aube':
    case 'compte':
      return nuitFinie;
    case 'accuses':
      return nuitFinie && !decide && estTour(etape['tour']);
    default:
      return estEtapeDeTable(etape);
  }
}

const estTour = (valeur: unknown): boolean => valeur === 1 || valeur === 2;

function estFiche(valeur: unknown): boolean {
  if (!estObjet(valeur) || !estObjet(valeur['jeu'])) {
    return false;
  }
  const { questions, jeu } = valeur as { questions: unknown; jeu: Objet };
  return (
    Array.isArray(questions) &&
    questions.length === 3 &&
    questions.every((texte) => typeof texte === 'string') &&
    (jeu['question'] === 0 || jeu['question'] === 1) &&
    typeof jeu['texte'] === 'string'
  );
}

function estTuyau(valeur: unknown, sieges: number): valeur is Tuyau {
  return (
    estObjet(valeur) &&
    typeof valeur['memeCamp'] === 'boolean' &&
    sontDesPlaces(valeur['paire'], sieges) &&
    valeur['paire'].length === 2
  );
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

const estPlace = (valeur: unknown, nombre: number): valeur is number =>
  Number.isInteger(valeur) && (valeur as number) >= 0 && (valeur as number) < nombre;

/** Des places différentes, toutes dans la tablée. */
const sontDesPlaces = (valeur: unknown, nombre: number): valeur is number[] =>
  Array.isArray(valeur) &&
  valeur.every((id) => estPlace(id, nombre)) &&
  new Set(valeur).size === valeur.length;
