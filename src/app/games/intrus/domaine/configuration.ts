import { ErreurJeu } from './erreurs';
import type { Configuration, DonneesPaires } from './types';

const MINIMUM_JOUEURS = 3;
const MAXIMUM_JOUEURS = 12;
const MINIMUM_JOUEURS_POUR_DEUX_INTRUS = 6;
const MINIMUM_JOUEURS_POUR_SANS_MOT = 4;
const MINIMUM_JOUEURS_POUR_DINDON = 5;

export function validerConfiguration(configuration: Configuration, donnees: DonneesPaires): void {
  validerJoueurs(configuration.prenoms);
  validerRoles(configuration);
  validerCategories(configuration.categories, donnees);
}

function validerJoueurs(prenoms: readonly string[]): void {
  if (prenoms.length < MINIMUM_JOUEURS || prenoms.length > MAXIMUM_JOUEURS) {
    throw new ErreurJeu('NOMBRE_JOUEURS_INVALIDE');
  }
  const prenomsNettoyes = prenoms.map((prenom) => prenom.trim());
  if (prenomsNettoyes.some((prenom) => prenom === '')) {
    throw new ErreurJeu('PRENOM_VIDE');
  }
  const prenomsComparables = new Set(prenomsNettoyes.map((prenom) => prenom.toLowerCase()));
  if (prenomsComparables.size !== prenoms.length) {
    throw new ErreurJeu('PRENOM_EN_DOUBLE');
  }
}

function validerRoles({ prenoms, nombreIntrus, joueurSansMot, dindon = false }: Configuration): void {
  const nombreJoueurs = prenoms.length;
  const intrusAutorises = nombreJoueurs >= MINIMUM_JOUEURS_POUR_DEUX_INTRUS ? [1, 2] : [1];
  if (!intrusAutorises.includes(nombreIntrus)) {
    throw new ErreurJeu('NOMBRE_INTRUS_INVALIDE');
  }
  if (joueurSansMot && nombreJoueurs < MINIMUM_JOUEURS_POUR_SANS_MOT) {
    throw new ErreurJeu('SANS_MOT_INTERDIT');
  }
  if (dindon && nombreJoueurs < MINIMUM_JOUEURS_POUR_DINDON) {
    throw new ErreurJeu('DINDON_INTERDIT');
  }
  const adversaires = nombreIntrus + (joueurSansMot ? 1 : 0);
  const civils = nombreJoueurs - adversaires - (dindon ? 1 : 0);
  if (civils <= adversaires) {
    throw new ErreurJeu('CIVILS_INSUFFISANTS');
  }
}

function validerCategories(idsCategories: readonly string[], donnees: DonneesPaires): void {
  if (idsCategories.length === 0) {
    throw new ErreurJeu('AUCUNE_CATEGORIE');
  }
  const categories = idsCategories.map((id) => donnees.categories.find((categorie) => categorie.id === id));
  if (categories.some((categorie) => categorie === undefined)) {
    throw new ErreurJeu('CATEGORIE_INCONNUE');
  }
  if (categories.some((categorie) => categorie?.paires.length === 0)) {
    throw new ErreurJeu('CATEGORIE_VIDE');
  }
}
