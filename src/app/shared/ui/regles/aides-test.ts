import { textesDesRegles, type ReglesDuJeu } from './regles';

const MOTS_PAR_PHRASE = 20;
const PHRASES_PAR_ETAPE = 4;
const ETAPES = 6;

const phrases = (texte: string): string[] =>
  texte
    .split(/(?<=[.!?…])\s+(?=[A-ZÀÉÊ«])/)
    .map((phrase) => phrase.trim())
    .filter((phrase) => phrase !== '');

const mots = (phrase: string): number =>
  phrase.split(/\s+/).filter((mot) => /[\p{L}\p{N}]/u.test(mot)).length;

/**
 * Ce qui rend des règles pénibles à lire ; une liste vide si tout va bien. Chaque jeu le vérifie
 * dans ses tests : un but en une phrase, peu d'étapes, des phrases courtes.
 */
export function fautesDeLectureFacile(regles: ReglesDuJeu): string[] {
  const fautes: string[] = [];
  if (phrases(regles.but).length !== 1) {
    fautes.push(`le but tient en une phrase : ${regles.but}`);
  }
  if (regles.etapes.length > ETAPES) {
    fautes.push(`${ETAPES} étapes au plus, il y en a ${regles.etapes.length}`);
  }
  for (const etape of regles.etapes) {
    if (phrases(etape).length > PHRASES_PAR_ETAPE) {
      fautes.push(`étape trop chargée : ${etape}`);
    }
  }
  for (const phrase of textesDesRegles(regles).flatMap(phrases)) {
    if (mots(phrase) > MOTS_PAR_PHRASE) {
      fautes.push(`phrase de ${mots(phrase)} mots : ${phrase}`);
    }
  }
  return fautes;
}
