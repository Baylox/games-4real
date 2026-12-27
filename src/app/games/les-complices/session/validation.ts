import { validerConfiguration } from '../domaine/configuration';
import type { Configuration, Paire } from '../domaine/types';
import { MOTS_AVANT_LA_DISCUSSION } from './session';
import { VERSION_SESSION, type EtapeDeDiscussion, type SessionComplices } from './types';

type Objet = Record<string, unknown>;

export function estSessionComplices(valeur: unknown): valeur is SessionComplices {
  if (!estObjet(valeur)) {
    return false;
  }
  const { version, configuration, complices, alibis, questions, premiers, votes } = valeur;
  if (version !== VERSION_SESSION || !estConfiguration(configuration)) {
    return false;
  }
  const nombre = configuration.prenoms.length;
  return (
    estPaire(complices, nombre) &&
    estListeDeTextes(alibis, nombre) &&
    alibis[complices[0]] === alibis[complices[1]] &&
    estUnTourDeConsignes(questions, premiers, nombre) &&
    Array.isArray(votes) &&
    votes.length === nombre &&
    votes.every((vote) => vote === null || estPaire(vote, nombre)) &&
    estEtapeCoherente(
      valeur['etape'],
      votes as readonly (Paire | null)[],
      (questions as string[]).length,
    )
  );
}

/** Trois consignes, ou les deux questions d'une ancienne partie, et qui répond en premier à chacune. */
function estUnTourDeConsignes(questions: unknown, premiers: unknown, nombre: number): boolean {
  return (
    Array.isArray(premiers) &&
    premiers.every((joueur) => estPosition(joueur, nombre)) &&
    [2, 3].includes(premiers.length) &&
    estListeDeTextes(questions, premiers.length)
  );
}

/** Chaque étape suppose ce qui la précède : autant de votes que de votants passés. */
function estEtapeCoherente(
  valeur: unknown,
  votes: readonly (Paire | null)[],
  consignes: number,
): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const nombre = votes.length;
  const votesJusqua = (place: number): boolean =>
    votes.every((vote, id) => (vote !== null) === id < place);
  const { phase, joueur } = valeur;
  switch (phase) {
    case 'cartes':
      return estPosition(joueur, nombre) && typeof valeur['vu'] === 'boolean' && votesJusqua(0);
    case 'question':
    case 'debat':
      return estEtapeDeDiscussion(valeur, consignes) && votesJusqua(0);
    case 'relecture':
      return (
        estEtapeDeDiscussion(valeur['retour'], consignes) &&
        (joueur === null || estPosition(joueur, nombre)) &&
        votesJusqua(0)
      );
    case 'vote':
      return estPosition(joueur, nombre) && votesJusqua(joueur);
    case 'depouillement':
    case 'fin':
      return votesJusqua(nombre);
    default:
      return false;
  }
}

function estEtapeDeDiscussion(valeur: unknown, consignes: number): valeur is EtapeDeDiscussion {
  if (!estObjet(valeur)) {
    return false;
  }
  const { phase, numero, resteUnMot } = valeur;
  return phase === 'debat'
    ? resteUnMot === undefined || (resteUnMot === true && consignes > MOTS_AVANT_LA_DISCUSSION)
    : phase === 'question' && estPosition(numero, consignes);
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (
    !estObjet(valeur) ||
    !Array.isArray(valeur['prenoms']) ||
    !valeur['prenoms'].every((prenom) => typeof prenom === 'string') ||
    !['boolean', 'undefined'].includes(typeof valeur['avecAlibisFamille'])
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

function estListeDeTextes(valeur: unknown, longueur: number): valeur is string[] {
  return (
    Array.isArray(valeur) &&
    valeur.length === longueur &&
    valeur.every((texte) => typeof texte === 'string')
  );
}

function estPaire(valeur: unknown, nombre: number): valeur is Paire {
  return (
    Array.isArray(valeur) &&
    valeur.length === 2 &&
    valeur[0] !== valeur[1] &&
    valeur.every((id) => estPosition(id, nombre))
  );
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return Number.isInteger(valeur) && (valeur as number) >= 0 && (valeur as number) < nombre;
}
