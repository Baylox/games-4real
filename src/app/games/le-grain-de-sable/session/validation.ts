import { ECART_MAXIMUM, NOMBRE_DE_MANCHES } from '../domaine/chrono';
import { validerConfiguration } from '../domaine/configuration';
import type { Configuration, MancheJouee } from '../domaine/types';
import { dejaGagneeParLaTable } from '../domaine/verdict';
import { VERSION_SESSION, type SessionGrain } from './types';

type Objet = Record<string, unknown>;

/** Contrôle complet d'une session relue du stockage : une session abîmée n'est pas reprise. */
export function estSessionGrain(valeur: unknown): valeur is SessionGrain {
  if (
    !estObjet(valeur) ||
    valeur['version'] !== VERSION_SESSION ||
    !estConfiguration(valeur['configuration'])
  ) {
    return false;
  }
  const nombre = valeur['configuration'].prenoms.length;
  const { saboteur, questions, manche, joueur, ecarts, annonces, manchesJouees, votes, etape } =
    valeur;
  return (
    estPosition(saboteur, nombre) &&
    Array.isArray(questions) &&
    questions.length === nombre * NOMBRE_DE_MANCHES &&
    questions.every((question) => typeof question === 'string') &&
    estPosition(joueur, nombre) &&
    estEntier(manche) &&
    manche >= 1 &&
    manche <= NOMBRE_DE_MANCHES &&
    estListeDEcarts(ecarts, nombre) &&
    estListeDEcarts(annonces, nombre) &&
    Array.isArray(manchesJouees) &&
    manchesJouees.every((jouee) => estMancheJouee(jouee, nombre)) &&
    Array.isArray(votes) &&
    votes.every((suspect, votant) => estPosition(suspect, nombre) && suspect !== votant) &&
    estObjet(etape) &&
    estEtapeCoherente(etape, { nombre, manche, joueur, ecarts, annonces, manchesJouees, votes })
  );
}

interface Etat {
  readonly nombre: number;
  readonly manche: number;
  readonly joueur: number;
  readonly ecarts: readonly (number | null)[];
  readonly annonces: readonly (number | null)[];
  readonly manchesJouees: readonly MancheJouee[];
  readonly votes: readonly unknown[];
}

/** Chaque étape suppose ce qui la précède : les joueurs déjà passés ont un écart, les autres non. */
function estEtapeCoherente(etape: Objet, etat: Etat): boolean {
  const { nombre, manche, joueur, ecarts, annonces, manchesJouees, votes } = etat;
  const ecartsJusqua = (fin: number): boolean =>
    ecarts.every((ecart, id) => (ecart !== null) === id < fin);
  const enCours = manchesJouees.length === manche - 1 && votes.length === 0;
  const jouee = manchesJouees.length === manche && ecartsJusqua(nombre);
  switch (etape['phase']) {
    case 'roles':
      return enCours && manche === 1 && ecartsJusqua(0) && typeof etape['vu'] === 'boolean';
    case 'passage':
      return enCours && ecartsJusqua(joueur);
    case 'essai':
      return enCours && ecartsJusqua(joueur) && typeof etape['interrompu'] === 'boolean';
    case 'chrono':
      return (
        enCours &&
        ecartsJusqua(joueur) &&
        Number.isFinite(etape['depart']) &&
        (etape['ecart'] === null || estEcart(etape['ecart']))
      );
    case 'ecart':
      return enCours && ecartsJusqua(joueur + 1) && typeof etape['vu'] === 'boolean';
    case 'annonces':
      return (
        enCours && ecartsJusqua(nombre) && (annonces[joueur] === null || !annonces.includes(null))
      );
    case 'bilan':
      return jouee && votes.length === 0;
    case 'debat':
      return jouee && manche === NOMBRE_DE_MANCHES && votes.length === 0;
    case 'vote':
      return jouee && manche === NOMBRE_DE_MANCHES && votes.length === joueur;
    case 'fin':
      return (
        jouee &&
        (votes.length === nombre || (votes.length === 0 && dejaGagneeParLaTable(manchesJouees)))
      );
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
    validerConfiguration({ prenoms: valeur['prenoms'] });
    return true;
  } catch {
    return false;
  }
}

function estMancheJouee(valeur: unknown, nombre: number): valeur is MancheJouee {
  const complete = (liste: unknown): boolean =>
    estListeDEcarts(liste, nombre) && !liste.includes(null);
  return (
    estObjet(valeur) &&
    complete(valeur['ecarts']) &&
    (valeur['annonces'] === null || complete(valeur['annonces']))
  );
}

function estListeDEcarts(valeur: unknown, nombre: number): valeur is (number | null)[] {
  return (
    Array.isArray(valeur) &&
    valeur.length === nombre &&
    valeur.every((ecart) => ecart === null || estEcart(ecart))
  );
}

function estEcart(valeur: unknown): valeur is number {
  return estEntier(valeur) && valeur >= 0 && valeur <= ECART_MAXIMUM;
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return estEntier(valeur) && valeur >= 0 && valeur < nombre;
}

function estEntier(valeur: unknown): valeur is number {
  return Number.isInteger(valeur);
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}
