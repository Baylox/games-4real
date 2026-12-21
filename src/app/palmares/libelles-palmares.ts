import type { PartiesDuJeu } from '../core/palmares/palmares';
import { aJeu, listerPrenoms } from '../shared/ui/format';

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const MOIS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

/** « jeudi 24 décembre 2026 », « vendredi 1er janvier 2027 », à l'heure de l'appareil. */
export function dateEnToutesLettres(date: number): string {
  const jour = new Date(date);
  const quantieme = jour.getDate() === 1 ? '1er' : String(jour.getDate());
  return `${JOURS[jour.getDay()]} ${quantieme} ${MOIS[jour.getMonth()]} ${jour.getFullYear()}`;
}

const formaterParties = (nombre: number): string =>
  `${nombre} ${nombre >= 2 ? 'parties' : 'partie'}`;

/**
 * « 5 parties : 3 à L’intrus et 2 au Complice ». Un jeu retiré depuis n'a plus de titre :
 * ses parties comptent, sous « un ancien jeu ».
 */
export function libelleDesParties(
  parties: readonly PartiesDuJeu[],
  titres: ReadonlyMap<string, string>,
): string {
  const connues = parties.filter((compte) => titres.has(compte.jeu));
  const anciennes = parties.filter((compte) => !titres.has(compte.jeu));
  const details = connues.map((compte) => ({
    nombre: compte.nombre,
    destination: aJeu(titres.get(compte.jeu) ?? ''),
  }));
  if (anciennes.length > 0) {
    details.push({
      nombre: anciennes.reduce((total, compte) => total + compte.nombre, 0),
      destination: anciennes.length === 1 ? 'à un ancien jeu' : 'à d’anciens jeux',
    });
    // L'ancien jeu garde sa place : celle de sa première apparition dans la soirée.
    const premier = parties.findIndex((compte) => !titres.has(compte.jeu));
    details.splice(premier, 0, ...details.splice(-1));
  }
  if (details.length === 0) {
    return '';
  }
  if (details.length === 1) {
    return `${formaterParties(details[0].nombre)} ${details[0].destination}`;
  }
  const total = details.reduce((somme, detail) => somme + detail.nombre, 0);
  return `${formaterParties(total)} : ${listerPrenoms(
    details.map((detail) => `${detail.nombre} ${detail.destination}`),
  )}`;
}

export function libelleDesVictoires(victoires: number): string {
  return victoires >= 2 ? `${victoires} soirées gagnées` : `${victoires} soirée gagnée`;
}
