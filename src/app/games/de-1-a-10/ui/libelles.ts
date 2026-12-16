import { DELAI_MASQUAGE_MS, type ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { formaterJoueurs, formaterPoints, listerPrenoms } from '../../../shared/ui/format';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, MANCHES_POSSIBLES } from '../domaine/configuration';
import { NUMERO_MAXIMUM, NUMERO_MINIMUM } from '../domaine/numeros';
import { BONUS_DU_CAPITAINE, POINTS_PAR_BONNE_PLACE } from '../domaine/points';
import type { CodeErreur, Theme } from '../domaine/types';

const NOM_DU_JEU = 'De 1 à 10';

/** Titre du réglage, cité dans les règles : les deux doivent rester le même mot. */
export const TITRE_REGLAGE_LECTURE = 'Lecture du numéro';

/** Le thème donné en exemple dans les règles : il figure dans les thèmes du jeu. */
const THEME_EXEMPLE: Theme = {
  sujet: 'Un cadeau de Noël',
  petit: 'le pire',
  grand: 'le plus beau',
};

/** « 3 ou 5 » */
function enumerer(nombres: readonly number[]): string {
  return nombres.length <= 1
    ? String(nombres[0] ?? '')
    : `${nombres.slice(0, -1).join(', ')} ou ${nombres[nombres.length - 1]}`;
}

/** « le pire » → « du pire », « la pire » → « de la pire », « les pires » → « des pires ». */
function de(borne: string): string {
  if (borne.startsWith('le ')) {
    return `du ${borne.slice(3)}`;
  }
  if (borne.startsWith('les ')) {
    return `des ${borne.slice(4)}`;
  }
  return `de ${borne}`;
}

/** « le plus beau » → « au plus beau », « les plus belles » → « aux plus belles ». */
function a(borne: string): string {
  if (borne.startsWith('le ')) {
    return `au ${borne.slice(3)}`;
  }
  if (borne.startsWith('les ')) {
    return `aux ${borne.slice(4)}`;
  }
  return `à ${borne}`;
}

/** « du pire (1) au plus beau (10) » */
export function echelleDuTheme(theme: Theme): string {
  return `${de(theme.petit)} (${NUMERO_MINIMUM}) ${a(theme.grand)} (${NUMERO_MAXIMUM})`;
}

/** « Un cadeau de Noël, du pire (1) au plus beau (10) » */
export function enonceDuTheme(theme: Theme): string {
  return `${theme.sujet}, ${echelleDuTheme(theme)}`;
}

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): readonly string[] {
  return [
    `Le téléphone affiche un thème et son échelle, par exemple «\u00a0${enonceDuTheme(THEME_EXEMPLE)}\u00a0».`,
    'À chaque manche, un capitaine est désigné, à tour de rôle dans l’ordre de la tablée.',
    `Le téléphone passe de main en main\u00a0: chacun, capitaine compris, lit en secret son numéro, de ${NUMERO_MINIMUM} à ${NUMERO_MAXIMUM}. Tous les numéros sont différents.`,
    `Le numéro se lit avec le bouton sous la papillote, jamais en touchant la papillote, selon le réglage «\u00a0${TITRE_REGLAGE_LECTURE}\u00a0».`,
    'Chacun donne à voix haute une réponse au thème qui correspond à son numéro, sans jamais dire de chiffre.',
    'Le capitaine range ensuite les joueurs sur le téléphone, du plus petit numéro au plus grand, en discutant avec la table.',
    `À la révélation, chaque joueur rangé à la bonne place marque ${formaterPoints(POINTS_PAR_BONNE_PLACE)}. Si tout l’ordre est juste, le capitaine marque ${formaterPoints(BONUS_DU_CAPITAINE)} de plus.`,
    `Une partie se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs, en ${enumerer(MANCHES_POSSIBLES)} manches. Les joueurs en pause ne jouent pas.`,
    'À la fin, celui qui a le plus de points gagne, et les points rejoignent le classement de la soirée.',
  ];
}

export function libelleNombreDeManches(manches: number): string {
  return `${manches} ${manches >= 2 ? 'manches' : 'manche'}`;
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer à ${NOM_DU_JEU}.`;
    case 'TROP_DE_JOUEURS':
      return `${NOM_DU_JEU} se joue à ${JOUEURS_MAXIMUM} joueurs au plus\u00a0: mets des joueurs en pause depuis la liste des joueurs.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'NOMBRE_DE_MANCHES_INVALIDE':
      return `Choisis ${enumerer(MANCHES_POSSIBLES)} manches.`;
    case 'AUCUN_THEME':
      return 'Il n’y a aucun thème à jouer.';
    case 'PLACE_INVALIDE':
      return 'Cette place n’existe pas.';
  }
}

export function libelleModeLecture(mode: ModeAffichageMot): string {
  return mode === 'toucher' ? 'Toucher pour afficher, toucher pour cacher' : 'Maintenir appuyé';
}

export function aideModeLecture(mode: ModeAffichageMot): string | null {
  return mode === 'toucher'
    ? `Le numéro se cache tout seul après ${DELAI_MASQUAGE_MS / 1000} secondes.`
    : null;
}

export function titreLecture(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function chapeauLecture(prenom: string, capitaine: boolean): string {
  const role = capitaine ? 'tu es le capitaine de cette manche. Garde' : 'garde';
  return `${prenom}, ${role} l’écran pour toi. Les autres, regardez ailleurs.`;
}

export function consigneLecture(mode: ModeAffichageMot, visible: boolean): string {
  if (mode === 'toucher') {
    return visible ? 'Touche encore pour cacher ton numéro' : 'Touche ici pour lire ton numéro';
  }
  return visible ? 'Relâche pour cacher ton numéro' : 'Maintiens ici pour lire ton numéro';
}

export function libelleSuiteLecture(dernier: boolean): string {
  return dernier ? 'Tout le monde a lu' : 'Joueur suivant';
}

export function libelleManche(manche: number, manches: number): string {
  return `Manche ${manche} sur ${manches}`;
}

export function annonceCapitaine(prenom: string): string {
  return `Capitaine\u00a0: ${prenom}`;
}

export function titreReponses(): string {
  return 'À vous de parler';
}

export function consigneReponses(): string {
  return 'Chacun donne à voix haute une réponse qui correspond à son numéro, sans jamais dire de chiffre.';
}

export function passageAuCapitaine(prenom: string): string {
  return `Quand tout le monde a parlé, passe le téléphone à ${prenom}, qui range les joueurs.`;
}

export function titreRangement(prenom: string): string {
  return `${prenom}, range les joueurs`;
}

export function consigneRangement(): string {
  return 'Du plus petit numéro, en haut, au plus grand, en bas. Discutes-en avec la table.';
}

export function libelleMonter(prenom: string): string {
  return `Monter ${prenom}`;
}

export function libelleDescendre(prenom: string): string {
  return `Descendre ${prenom}`;
}

/** Dit au lecteur d'écran où se trouve le joueur qu'on vient de déplacer. `place` : à partir de 1. */
export function annonceDeplacement(prenom: string, place: number, total: number): string {
  return `${prenom} est à la place ${place} sur ${total}.`;
}

export function titreRevelation(bienPlaces: number, total: number): string {
  if (bienPlaces >= total) {
    return 'Tout est dans l’ordre\u00a0!';
  }
  if (bienPlaces === 0) {
    return 'Personne n’est à sa place';
  }
  return `${formaterJoueurs(bienPlaces)} sur ${total} à ${bienPlaces >= 2 ? 'leur' : 'sa'} place`;
}

/** En toutes lettres à côté de la marque : la couleur seule ne dit rien à tout le monde. */
export function libellePlace(bienPlace: boolean): string {
  return bienPlace ? 'à sa place' : 'pas à sa place';
}

export function texteBonus(capitaine: string, sansFaute: boolean, bonus: number): string {
  return sansFaute
    ? `Ordre sans faute\u00a0: ${capitaine}, capitaine, marque ${formaterPoints(bonus)} de plus.`
    : `Pas de bonus pour ${capitaine}, capitaine\u00a0: il fallait tout l’ordre juste.`;
}

export function libelleSuiteRevelation(derniere: boolean): string {
  return derniere ? 'Voir les résultats' : 'Manche suivante';
}

/** `capitaineSuivant` : `null` après la dernière manche. */
export function consigneApresRevelation(capitaineSuivant: string | null): string {
  return capitaineSuivant === null
    ? 'C’était la dernière manche.'
    : `${capitaineSuivant} sera le capitaine de la manche suivante.`;
}

/** `gagnants` : ceux qui ont le plus de points. S'ils sont tous là, personne ne gagne. */
export function titreFin(gagnants: readonly string[], nombreJoueurs: number): string {
  if (gagnants.length >= nombreJoueurs) {
    return 'Égalité parfaite';
  }
  return `${listerPrenoms(gagnants)} ${gagnants.length >= 2 ? 'gagnent' : 'gagne'} la partie`;
}

export function bilanFin(manches: number): string {
  return `${libelleNombreDeManches(manches)} jouées.`;
}

/** Nombre de manches où le joueur a été rangé à la bonne place. */
export function libelleBonnesPlaces(nombre: number): string {
  return nombre === 0 ? 'jamais à sa place' : `${nombre} fois à sa place`;
}
