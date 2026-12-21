import { formaterPoints, listerPrenoms } from '../../../shared/ui/format';
import { CIBLES_PAR_SERIE } from '../domaine/cible';
import {
  JOUEURS_MAXIMUM,
  JOUEURS_MINIMUM,
  MANCHES_PAR_DEFAUT,
  MANCHES_POSSIBLES,
} from '../domaine/configuration';
import { classerLesTemps, POINTS_DU_PILE, POINTS_PAR_RANG } from '../domaine/points';
import { DUREE_VISIBLE_EN_MS, ecartALaCible } from '../domaine/temps';
import type { CodeErreur, SerieDeCibles } from '../domaine/types';

/** Espace insécable, avant « : », « ; », « ! », « ? », « s » et à l'intérieur des guillemets. */
const INS = ' ';

const SECONDES_VISIBLES = DUREE_VISIBLE_EN_MS / 1_000;

/** « 3 ou 5 », « 3, 5 ou 10 » */
function enumerer(nombres: readonly number[]): string {
  return `${nombres.slice(0, -1).join(', ')} ou ${nombres[nombres.length - 1]}`;
}

function cite(texte: string): string {
  return `«${INS}${texte}${INS}»`;
}

/** Une durée en centièmes, au centième, sans unité : « 9,62 ». */
function enSecondes(centiemes: number): string {
  const secondes = Math.floor(centiemes / 100);
  return `${secondes},${String(centiemes % 100).padStart(2, '0')}`;
}

/** Un temps en centièmes, tel que l'écran l'affiche : « 9,62 s ». */
export function formaterTemps(centiemes: number): string {
  return `${enSecondes(centiemes)}${INS}s`;
}

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): readonly string[] {
  const [premier, deuxieme, troisieme] = POINTS_PAR_RANG;
  const { habituelles, petits } = CIBLES_PAR_SERIE;
  return [
    'Arrête le chrono le plus près possible de la cible, sans le voir.',
    `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs présents (les joueurs en pause ne jouent pas), dans l’ordre de la tablée. ${enumerer(MANCHES_POSSIBLES)} manches (${MANCHES_PAR_DEFAUT} par défaut).`,
    `La cible change à chaque manche${INS}: ${habituelles.join(', ')} secondes, puis on recommence (${habituelles.slice(0, 2).join(', ')}…). Avec les cibles ${cite(libelleSerieDeCibles('petits'))}${INS}: ${petits.join(', ')} secondes.`,
    `Chaque joueur a un essai par manche${INS}: il touche ${cite('Partir')}, le chrono s’affiche puis disparaît au bout de ${SECONDES_VISIBLES} secondes${INS}; il compte dans sa tête et touche ${cite('Stop')}.`,
    `Compter à voix haute, taper du pied ou regarder une autre horloge est interdit${INS}: la table y veille.`,
    `Classement de la manche par écart à la cible${INS}: ${premier} points au plus proche, ${deuxieme} au deuxième, ${troisieme} au troisième${INS}; des ex æquo au centième marquent autant (et le rang suivant est sauté). ${cite('Pile')} (moins de ${formaterTemps(1)} d’écart)${INS}: ${POINTS_DU_PILE} points de plus.`,
    `Option ${cite('Sans dépasser')}${INS}: qui touche ${cite('Stop')} après la cible ne marque rien dans la manche et n’est pas classé${INS}; les points vont aux plus proches restés sous la cible. Un ${cite('pile')} n’a pas dépassé.`,
    `Option ${cite('Sans repère')}${INS}: le chrono reste caché dès que le joueur touche ${cite('Partir')}, et il compte seul depuis zéro.`,
    `Les points vont au classement de la soirée${INS}; en fin de partie, le téléphone montre les points de chacun et le classement.`,
    `Un essai coupé avant ${cite('Stop')} (page rechargée, écran quitté, téléphone verrouillé, appel reçu, autre appli ouverte, ${cite('Abandonner la partie')} touché) est annulé et recommence.`,
  ];
}

export interface Exemple {
  readonly intro: string;
  readonly etapes: readonly string[];
}

/** La manche de l'issue, racontée pas à pas sous les règles, avec les points du domaine. */
export function exempleDeManche(): Exemple {
  const cible = CIBLES_PAR_SERIE.habituelles[0];
  const [alice, bruno, chloe] = [962, 1_041, 1_008];
  const temps = [alice, bruno, chloe];
  const ecarts = temps.map((valeur) => ecartALaCible(valeur, cible));
  const [pointsAlice, pointsBruno, pointsChloe] = classerLesTemps(temps, cible).map(
    (place) => place.points,
  );
  const sansDepasser = classerLesTemps(temps, cible, true);
  const prenoms = ['Alice', 'Bruno', 'Chloé'];
  const depasses = prenoms.filter((_, joueur) => sansDepasser[joueur].rang === null);
  const [gagnant] = prenoms.filter((_, joueur) => sansDepasser[joueur].rang === 1);
  const pointsGagnant = sansDepasser[prenoms.indexOf(gagnant)].points;
  return {
    intro: `Alice, Bruno et Chloé jouent${INS}; la cible est ${cible} secondes.`,
    etapes: [
      `Alice touche ${cite('Partir')}. Le chrono s’affiche, puis disparaît au bout de ${SECONDES_VISIBLES} secondes.`,
      `Elle compte dans sa tête, en silence, et touche ${cite('Stop')}${INS}: ${formaterTemps(alice)}.`,
      `Bruno fait de même${INS}: ${formaterTemps(bruno)}. Chloé${INS}: ${formaterTemps(chloe)}.`,
      `Au plus près de ${cible} secondes${INS}: Chloé (${enSecondes(ecarts[2])} d’écart) marque ${formaterPoints(pointsChloe)}, Alice (${enSecondes(ecarts[0])}) ${formaterPoints(pointsAlice)}, Bruno (${enSecondes(ecarts[1])}) ${formaterPoints(pointsBruno)}.`,
      `Un ${cite('pile')} (moins de ${formaterTemps(1)} d’écart) rapporte ${POINTS_DU_PILE} points de plus.`,
      `Avec l’option ${cite('Sans dépasser')}, ${listerPrenoms(depasses)} ont dépassé ${cible} secondes${INS}: ils ne marquent rien. ${gagnant} marque ${formaterPoints(pointsGagnant)}.`,
    ],
  };
}

/** Le libellé de chaque série de cibles, sur l'écran de configuration. */
export function libelleSerieDeCibles(serie: SerieDeCibles): string {
  return serie === 'petits' ? 'Pour les petits' : 'Habituelles';
}

/** Le rappel, sous le choix, des secondes de la série choisie. */
export function aideCibles(serie: SerieDeCibles): string {
  return `Cibles${INS}: ${CIBLES_PAR_SERIE[serie].join(', ')} secondes.`;
}

/** L'aide sous la case « Sans dépasser », sur l'écran de configuration. */
export function descriptionSansDepasser(): string {
  return `Qui touche ${cite('Stop')} après la cible ne marque rien dans la manche. Un ${cite('pile')} compte toujours.`;
}

/** L'aide sous la case « Sans repère », sur l'écran de configuration. */
export function descriptionSansRepere(): string {
  return `Le chrono reste caché dès ${cite('Partir')}${INS}: tu comptes seul depuis zéro.`;
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer au Chrono à l’aveugle.`;
    case 'TROP_DE_JOUEURS':
      return `Le chrono à l’aveugle se joue à ${JOUEURS_MAXIMUM} joueurs au plus.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'NOMBRE_DE_MANCHES_INVALIDE':
      return `Choisis ${enumerer(MANCHES_POSSIBLES)} manches.`;
    case 'SERIE_DE_CIBLES_INVALIDE':
      return `Choisis les cibles ${cite(libelleSerieDeCibles('habituelles'))} ou ${cite(libelleSerieDeCibles('petits'))}.`;
  }
}

export function descriptionSons(): string {
  return `Un claquement au ${cite('Stop')}, une fanfare à la révélation de chaque manche, et une autre à la fin de la partie.`;
}

export function descriptionVibrations(): string {
  return `Le téléphone vibre au ${cite('Stop')} et à la révélation de la manche.`;
}

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function libelleManche(manche: number, manches: number): string {
  return `Manche ${manche} sur ${manches}`;
}

export function consignePassage(prenom: string, cible: number): string {
  return `${prenom}, touche ${cite('C’est moi')} quand tu tiens le téléphone${INS}: la cible de la manche est ${cible} secondes.`;
}

export function tourDe(prenom: string): string {
  return `À toi, ${prenom}${INS}!`;
}

export function libelleCible(cible: number): string {
  return `Cible${INS}: ${cible} secondes`;
}

/** `sansDepasser` et `sansRepere` : les options « Sans dépasser » et « Sans repère » de la partie. */
export function consigneEssai(cible: number, sansDepasser = false, sansRepere = false): string {
  const depart = sansRepere
    ? `le chrono reste caché dès le départ. Compte dans ta tête depuis zéro`
    : `le chrono s’affiche ${SECONDES_VISIBLES} secondes, puis se cache. Compte dans ta tête`;
  return `Touche ${cite('Partir')}${INS}: ${depart}, en silence, et touche ${cite('Stop')} à ${cible} secondes${sansDepasser ? ', sans dépasser' : ''}.`;
}

export function messageInterrompu(): string {
  return `L’essai a été coupé avant ${cite('Stop')}${INS}: il est annulé. Recommence-le depuis le début.`;
}

/** `visible` : le chrono s'affiche encore. Une fois caché, ce texte ne change plus. */
export function consigneChrono(visible: boolean): string {
  return visible
    ? 'Regarde bien le rythme, le chrono va se cacher.'
    : 'Compte dans ta tête, en silence.';
}

/** `premiers` : les plus proches de la cible, ex æquo compris. Vide si tout le monde a dépassé. */
export function titreRevelation(premiers: readonly string[]): string {
  if (premiers.length === 0) {
    return 'Personne ne remporte la manche';
  }
  return `${listerPrenoms(premiers)} ${premiers.length >= 2 ? 'remportent' : 'remporte'} la manche`;
}

export function texteRevelation(cible: number, sansDepasser = false): string {
  return `Au plus près de ${cible} secondes${sansDepasser ? ', sans dépasser' : ''}.`;
}

/** Le temps d'un joueur et son écart à la cible, en centièmes. */
export function detailDuTemps(temps: number, ecart: number): string {
  return ecart === 0
    ? `${formaterTemps(temps)}, pile sur la cible`
    : `${formaterTemps(temps)}, à ${formaterTemps(ecart)} de la cible`;
}

export function libelleRang(rang: number): string {
  return `Rang ${rang}`;
}

/** À la place du rang, pour qui a dépassé la cible avec « Sans dépasser ». */
export function libelleDepasse(): string {
  return 'Dépassé';
}

/** `cibleSuivante` : `null` après la dernière manche. */
export function consigneRevelation(cibleSuivante: number | null): string {
  return cibleSuivante === null
    ? 'C’était la dernière manche.'
    : `Manche suivante, cible ${cibleSuivante} secondes.`;
}

export function libelleSuiteRevelation(derniere: boolean): string {
  return derniere ? 'Voir les résultats' : 'Manche suivante';
}

/** `gagnants` : ceux qui ont le plus de points. S'ils sont tous là, personne ne gagne. */
export function titreFin(gagnants: readonly string[], nombreJoueurs: number): string {
  if (gagnants.length >= nombreJoueurs) {
    return 'Égalité parfaite';
  }
  return `${listerPrenoms(gagnants)} ${gagnants.length >= 2 ? 'gagnent' : 'gagne'} la partie`;
}

export function bilanFin(manches: number): string {
  return `${manches} ${manches >= 2 ? 'manches jouées' : 'manche jouée'}.`;
}

export function libellePiles(nombre: number): string {
  return nombre === 0 ? `aucun ${cite('pile')}` : `${nombre} ${cite('pile')}`;
}
