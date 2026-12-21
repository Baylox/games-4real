import { ErreurJeu } from './erreurs';
import type { Configuration, DonneesPaires } from './types';

const MINIMUM_JOUEURS = 3;
const MAXIMUM_JOUEURS = 12;
const MINIMUM_JOUEURS_POUR_DEUX_INTRUS = 6;
const MINIMUM_JOUEURS_POUR_SANS_MOT = 4;
const MINIMUM_JOUEURS_POUR_DINDON = 5;
const MINIMUM_JOUEURS_POUR_INSEPARABLES = 6;
/** En dessous, une seule enquête dévoile presque toute la table. */
const MINIMUM_JOUEURS_POUR_ENQUETEUR = 5;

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

function validerRoles({
  prenoms,
  nombreIntrus,
  joueurSansMot,
  dindon = false,
  inseparables = false,
  enqueteur = false,
  voteSecret = false,
}: Configuration): void {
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
  if (inseparables && nombreJoueurs < MINIMUM_JOUEURS_POUR_INSEPARABLES) {
    throw new ErreurJeu('INSEPARABLES_INTERDITS');
  }
  if (enqueteur && nombreJoueurs < MINIMUM_JOUEURS_POUR_ENQUETEUR) {
    throw new ErreurJeu('ENQUETEUR_INTERDIT');
  }
  // L'enquête se fait pendant le vote secret, quand chacun tient le téléphone seul.
  if (enqueteur && !voteSecret) {
    throw new ErreurJeu('ENQUETEUR_SANS_VOTE_SECRET');
  }
  const adversaires = nombreIntrus + (joueurSansMot ? 1 : 0);
  const civils = nombreJoueurs - adversaires - (dindon ? 1 : 0);
  // Les inséparables sortent ensemble : la paire ne compte que pour un civil.
  const civilsComptes = civils - (inseparables ? 1 : 0);
  if (civilsComptes <= adversaires) {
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
