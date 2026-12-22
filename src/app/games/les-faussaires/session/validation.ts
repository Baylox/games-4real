import { validerConfiguration } from '../domaine/configuration';
import { NOMBRE_DE_FAUSSAIRES } from '../domaine/nuit';
import type { Configuration } from '../domaine/types';
import { NUITS_AU_PLUS, vainqueur } from '../domaine/vote';
import { VERSION_SESSION, type SessionFaussaires } from './types';

type Objet = Record<string, unknown>;

export function estSessionFaussaires(valeur: unknown): valeur is SessionFaussaires {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, faussaires, premierAParler, nuits, votes, jours } = valeur;
  if (version !== VERSION_SESSION || !estConfiguration(configuration)) {
    return false;
  }
  const nombre = configuration.prenoms.length;
  if (
    !estListeDePositions(faussaires, nombre) ||
    faussaires.length !== NOMBRE_DE_FAUSSAIRES ||
    new Set(faussaires).size !== NOMBRE_DE_FAUSSAIRES ||
    !estPosition(premierAParler, nombre) ||
    !Array.isArray(jours) ||
    !jours.every((jour) => estJour(jour, nombre)) ||
    !Array.isArray(nuits) ||
    nuits.length < 1 ||
    nuits.length > NUITS_AU_PLUS
  ) {
    return false;
  }
  const designes = jours.map((jour: { designe: number }) => jour.designe);
  /** Ceux qui tiennent le téléphone le jour de ce rang : pas les faussaires démasqués avant. */
  const auTelephone = (rang: number): number[] =>
    Array.from({ length: nombre }, (_, id) => id).filter(
      (id) => !(faussaires.includes(id) && designes.slice(0, rang).includes(id)),
    );
  if (
    new Set(designes).size !== designes.length ||
    !nuits.every((nuit, rang) => estNuit(nuit, nombre, auTelephone(rang))) ||
    !estListeDeChoix(votes, nombre)
  ) {
    return false;
  }
  return estEtapeCoherente(valeur['etape'], {
    nombre,
    auTelephone: auTelephone(jours.length),
    votes,
    nuits: nuits.length,
    jours: jours.length,
    finie: vainqueur(faussaires, designes) !== null,
  });
}

interface Etat {
  readonly nombre: number;
  readonly auTelephone: readonly number[];
  readonly votes: readonly (number | null)[];
  readonly nuits: number;
  readonly jours: number;
  readonly finie: boolean;
}

/**
 * Chaque étape suppose ce qui la précède : une nuit de plus que de jours tant que la table n'a
 * désigné personne, autant de votes que de votants passés, un camp vainqueur à la fin.
 */
function estEtapeCoherente(valeur: unknown, etat: Etat): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const { nombre, auTelephone, votes, nuits, jours, finie } = etat;
  const { joueur } = valeur;
  const enCours = nuits === jours + 1 && !finie;
  const votesJusqua = (place: number): boolean =>
    votes.every((suspect, id) => (suspect !== null) === (auTelephone.includes(id) && id < place));
  switch (valeur['phase']) {
    case 'nuit':
      return (
        enCours &&
        estPosition(joueur, nombre) &&
        auTelephone.includes(joueur) &&
        (valeur['temps'] === 'lecture' || valeur['temps'] === 'confiance') &&
        typeof valeur['vu'] === 'boolean' &&
        votesJusqua(0)
      );
    case 'debat':
      return enCours && Number.isFinite(valeur['fin']) && votesJusqua(0);
    case 'vote':
      return (
        enCours &&
        estPosition(joueur, nombre) &&
        auTelephone.includes(joueur) &&
        votesJusqua(joueur)
      );
    case 'depouillement':
      return enCours && estPosition(valeur['designe'], nombre) && votesJusqua(nombre);
    case 'egalite':
      return (
        enCours &&
        estListeDePositions(valeur['exAequo'], nombre) &&
        valeur['exAequo'].length > 1 &&
        votesJusqua(nombre)
      );
    case 'revelation':
      return nuits === jours;
    case 'fin':
      return nuits === jours && finie;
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

function estNuit(valeur: unknown, nombre: number, lecteurs: readonly number[]): boolean {
  if (!estObjet(valeur) || !Array.isArray(valeur['telegrammes'])) {
    return false;
  }
  const telegrammes: unknown[] = valeur['telegrammes'];
  return (
    telegrammes.length === lecteurs.length &&
    telegrammes.every(
      (telegramme, rang) =>
        estObjet(telegramme) &&
        telegramme['lecteur'] === lecteurs[rang] &&
        estPosition(telegramme['sujet'], nombre) &&
        (telegramme['dit'] === 'honnete' || telegramme['dit'] === 'faussaire') &&
        typeof telegramme['truque'] === 'boolean' &&
        estListeDePositions(telegramme['par'], nombre),
    ) &&
    estListeDeChoix(valeur['confiances'], nombre)
  );
}

function estJour(valeur: unknown, nombre: number): valeur is { designe: number } {
  return (
    estObjet(valeur) &&
    estListeDeChoix(valeur['votes'], nombre) &&
    estPosition(valeur['designe'], nombre)
  );
}

/** Le choix de chaque joueur, jamais lui-même, ou `null`. */
function estListeDeChoix(valeur: unknown, nombre: number): valeur is (number | null)[] {
  return (
    Array.isArray(valeur) &&
    valeur.length === nombre &&
    valeur.every((choix, id) => choix === null || (estPosition(choix, nombre) && choix !== id))
  );
}

function estListeDePositions(valeur: unknown, nombre: number): valeur is number[] {
  return Array.isArray(valeur) && valeur.every((element) => estPosition(element, nombre));
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return Number.isInteger(valeur) && (valeur as number) >= 0 && (valeur as number) < nombre;
}
