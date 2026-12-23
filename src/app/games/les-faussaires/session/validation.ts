import { validerConfiguration } from '../domaine/configuration';
import { formatDe, type Format } from '../domaine/format';
import type { Configuration } from '../domaine/types';
import { vainqueur } from '../domaine/vote';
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
  const format = formatDe(nombre);
  if (
    !estListeDePositions(faussaires, nombre) ||
    faussaires.length !== format.nombreDeFaussaires ||
    new Set(faussaires).size !== format.nombreDeFaussaires ||
    !estPosition(premierAParler, nombre) ||
    !Array.isArray(jours) ||
    !jours.every((jour) => estJour(jour, nombre)) ||
    !Array.isArray(nuits) ||
    nuits.length < 1 ||
    nuits.length > format.nuits
  ) {
    return false;
  }
  const designes = jours.map((jour: { designe: number }) => jour.designe);
  /** Les nuits qu'aucune accusation ne suit. */
  const nuitsSansAccusation = format.accusation === 'fin' ? format.nuits - 1 : 0;
  /** Ceux qui tiennent le téléphone après tant d'accusations : pas les faussaires démasqués. */
  const auTelephone = (accusations: number): number[] =>
    Array.from({ length: nombre }, (_, id) => id).filter(
      (id) => !(faussaires.includes(id) && designes.slice(0, accusations).includes(id)),
    );
  if (
    new Set(designes).size !== designes.length ||
    !nuits.every((nuit, rang) =>
      estNuit(nuit, nombre, auTelephone(Math.max(0, rang - nuitsSansAccusation))),
    ) ||
    !estListeDeChoix(votes, nombre)
  ) {
    return false;
  }
  return estEtapeCoherente(valeur['etape'], {
    nombre,
    format,
    nuitsSansAccusation,
    auTelephone: auTelephone(jours.length),
    votes,
    confiances: nuits[nuits.length - 1].confiances,
    nuits: nuits.length,
    jours: jours.length,
    finie: vainqueur(faussaires, designes, format.erreursPourPerdre) !== null,
  });
}

interface Etat {
  readonly nombre: number;
  readonly format: Format;
  readonly nuitsSansAccusation: number;
  readonly auTelephone: readonly number[];
  readonly votes: readonly (number | null)[];
  /** Les prénoms touchés pendant la nuit en cours. */
  readonly confiances: readonly (number | null)[];
  readonly nuits: number;
  readonly jours: number;
  readonly finie: boolean;
}

/**
 * Chaque étape suppose ce qui la précède : la dernière nuit sans accusation tant que la table n'a
 * désigné personne, autant de votes que de votants passés, un camp vainqueur à la fin.
 */
function estEtapeCoherente(valeur: unknown, etat: Etat): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const { nombre, format, nuitsSansAccusation, auTelephone, votes, nuits, jours, finie } = etat;
  const { confiances } = etat;
  const { joueur } = valeur;
  /** Les accusations déjà faites avant la nuit en cours. */
  const enCours = jours === Math.max(0, nuits - 1 - nuitsSansAccusation) && !finie;
  const accusationPossible = enCours && nuits > nuitsSansAccusation;
  const accusee = nuits === jours + nuitsSansAccusation;
  const auDoigt = format.vote === 'doigt';
  const votesJusqua = (place: number): boolean =>
    votes.every((suspect, id) => (suspect !== null) === (auTelephone.includes(id) && id < place));
  switch (valeur['phase']) {
    case 'nuit':
      return (
        enCours &&
        estPosition(joueur, nombre) &&
        auTelephone.includes(joueur) &&
        (valeur['temps'] === 'lecture' ||
          valeur['temps'] === 'confiance' ||
          (valeur['temps'] === 'confirmation' && confiances[joueur] !== null)) &&
        (valeur['complice'] === undefined || estPosition(valeur['complice'], nombre)) &&
        typeof valeur['vu'] === 'boolean' &&
        votesJusqua(0)
      );
    case 'debat':
      return enCours && Number.isFinite(valeur['fin']) && votesJusqua(0);
    case 'designation':
      return auDoigt && accusationPossible && votesJusqua(0);
    case 'vote':
      return (
        !auDoigt &&
        accusationPossible &&
        estPosition(joueur, nombre) &&
        auTelephone.includes(joueur) &&
        votesJusqua(joueur)
      );
    case 'depouillement':
      return (
        !auDoigt &&
        accusationPossible &&
        estPosition(valeur['designe'], nombre) &&
        votesJusqua(nombre)
      );
    case 'egalite':
      return (
        !auDoigt &&
        accusationPossible &&
        estListeDePositions(valeur['exAequo'], nombre) &&
        valeur['exAequo'].length > 1 &&
        votesJusqua(nombre)
      );
    case 'revelation':
      return jours > 0 && accusee;
    case 'fin':
      return accusee && finie;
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
