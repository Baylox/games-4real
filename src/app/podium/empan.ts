// Largeur d'un caractère en em, par famille, dans la police du site en graisse 650 : chaque
// famille prend la largeur de son caractère le plus large (mesures dans empan.test.ts).
// L'estimation ne passe donc jamais sous la largeur réelle : mieux vaut un prénom un rien
// plus petit qu'un prénom coupé.
const FAMILLES: readonly (readonly [RegExp, number])[] = [
  [/[iîïíìjlI.'’]/, 0.3],
  [/[frt-]/, 0.42],
  [/[W]/, 0.98],
  [/[œŒÆ]/, 1.05],
  [/[mwæM]/, 0.88],
];
const LARGEUR_CAPITALE = 0.79;
const LARGEUR_COURANTE = 0.6;

function largeurDuCaractere(caractere: string): number {
  const famille = FAMILLES.find(([lettres]) => lettres.test(caractere));
  if (famille !== undefined) {
    return famille[1];
  }
  return caractere !== caractere.toLowerCase() ? LARGEUR_CAPITALE : LARGEUR_COURANTE;
}

const largeurDuMorceau = (morceau: string): number =>
  Array.from(morceau).reduce((somme, caractere) => somme + largeurDuCaractere(caractere), 0);

/**
 * Largeur estimée, en em, du plus long morceau insécable d'un prénom : un prénom ne se coupe
 * qu'à l'espace ou après un trait d'union. Sert à choisir une taille de texte à laquelle ce
 * morceau tient sur sa marche du podium, sans jamais être coupé en plein mot.
 */
export function empanDuPrenom(prenom: string): number {
  const empan = Math.max(LARGEUR_COURANTE, ...morceauxInsecables(prenom).map(largeurDuMorceau));
  return Math.round(empan * 100) / 100;
}

/**
 * Nombre de caractères du plus long morceau insécable d'un prénom. « Lecture facile » ajoute un
 * espace après chaque caractère : la taille du prénom en tient compte (podium.component.scss).
 * Ajouté à l'empan, ce compte couvre toujours le morceau le plus large, espace compris.
 */
export function lettresDuPrenom(prenom: string): number {
  return Math.max(1, ...morceauxInsecables(prenom).map((morceau) => Array.from(morceau).length));
}

const morceauxInsecables = (prenom: string): string[] => prenom.split(/\s+|(?<=-)/);
