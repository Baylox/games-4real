import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { formaterPoints, listerPrenoms } from '../../../shared/ui/format';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM, MANCHES_POSSIBLES } from '../domaine/configuration';
import {
  POINTS_DU_COMPLICE_INAPERCU,
  POINTS_PAR_BONNE_REPONSE,
  POINTS_POUR_LE_COMPLICE_DESIGNE,
  type DetailDesPoints,
} from '../domaine/points';
import {
  JOUEURS_D_UNE_GRANDE_TABLE,
  QUESTIONS_PAR_MANCHE,
  QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE,
} from '../domaine/questions';
import type { CodeErreur } from '../domaine/types';

/** « 3 ou 5 », « 3, 5 ou 10 » */
function enumerer(nombres: readonly number[]): string {
  return `${nombres.slice(0, -1).join(', ')} ou ${nombres[nombres.length - 1]}`;
}

/** Le barème, tel que le donnent les règles et l'exemple. `e` accorde au féminin (« la complice »). */
function bareme(article: 'le' | 'la'): string {
  const e = article === 'la' ? 'e' : '';
  return (
    `${formaterPoints(POINTS_PAR_BONNE_REPONSE)} par bonne réponse ; ` +
    `${formaterPoints(POINTS_POUR_LE_COMPLICE_DESIGNE)} de plus pour chaque joueur qui a désigné ${article} complice ; ` +
    `${formaterPoints(POINTS_DU_COMPLICE_INAPERCU)} de plus pour ${article} complice si moins de la moitié des autres l’ont désigné${e}.`
  );
}

const OPTION_COMPLICE_RUINE = '«\u00a0Complice démasqué, complice ruiné\u00a0»';

/** Ce que change « Complice démasqué, complice ruiné », sans majuscule : repris sous la case et dans les règles. */
function effetCompliceDemasqueRuine(): string {
  return 'le complice démasqué (désigné par au moins la moitié des autres) ne marque rien de la manche, pas même ses bonnes réponses';
}

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): readonly string[] {
  return [
    'Chacun répond en secret à un petit quiz, mais un complice voit les bonnes réponses : à vous de le démasquer d’après les scores.',
    `De ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs présents (les joueurs en pause ne jouent pas), en ${enumerer(MANCHES_POSSIBLES)} manches. Un seul complice par manche, tiré au hasard à chaque manche.`,
    'Trois tours du téléphone par manche : les rôles, le quiz, le vote. Rôle, réponses et vote se font en secret ; l’écran de chacun se referme avant de passer le téléphone.',
    `Une manche compte ${QUESTIONS_PAR_MANCHE} questions, ${QUESTIONS_PAR_MANCHE_A_UNE_GRANDE_TABLE} à partir de ${JOUEURS_D_UNE_GRANDE_TABLE} joueurs, les mêmes pour toute la table. Pendant le quiz, le complice voit la bonne réponse de chaque question surlignée ; les autres non.`,
    'Les questions sont tirées au sort dans les familles cochées, et ne reviennent pas tant qu’il en reste d’autres. La famille «\u00a0Pour les petits\u00a0» réunit des questions faciles, dès 6 ans.',
    'Le téléphone corrige seul, affiche les scores de la manche à toute la table, puis recueille les votes et les compte seul.',
    `Points : ${bareme('le')}`,
    `Avec l’option ${OPTION_COMPLICE_RUINE}, ${effetCompliceDemasqueRuine()}.`,
    'À la fin de la partie, chacun voit les points qu’il a gagnés ; ils rejoignent le classement de la soirée.',
  ];
}

export interface Exemple {
  readonly intro: string;
  readonly etapes: readonly string[];
}

/** Une manche racontée pas à pas, affichée sous les règles. */
export function exempleDeManche(): Exemple {
  return {
    intro: 'Alice, Bruno, Chloé et David jouent.',
    etapes: [
      'Le téléphone fait le tour : chacun lit en secret son rôle. Chloé est la complice.',
      `Le téléphone refait le tour : chacun répond seul aux ${QUESTIONS_PAR_MANCHE} mêmes questions à trois choix (« Combien de pattes a une araignée ? 6, 8 ou 10 »). Chloé voit la bonne réponse surlignée.`,
      'Le téléphone affiche les scores : Alice 3/5, Bruno 2/5, Chloé 4/5, David 5/5.',
      'La table discute : « David, 5 sur 5, c’est louche… »',
      'Le téléphone refait le tour : chacun désigne en secret son suspect (pas soi-même).',
      `Révélation : ${bareme('la')}`,
    ],
  };
}

/** Sous la case « Complice démasqué, complice ruiné ». */
export function aideCompliceDemasqueRuine(): string {
  const effet = effetCompliceDemasqueRuine();
  return `${effet.charAt(0).toLocaleUpperCase('fr')}${effet.slice(1)}.`;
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
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer au Complice.`;
    case 'TROP_DE_JOUEURS':
      return `Le complice se joue à ${JOUEURS_MAXIMUM} joueurs au plus.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'NOMBRE_DE_MANCHES_INVALIDE':
      return `Choisis ${enumerer(MANCHES_POSSIBLES)} manches.`;
    case 'PAS_ASSEZ_DE_QUESTIONS':
      return 'Il n’y a pas assez de questions pour jouer.';
    case 'CHOIX_INVALIDE':
      return 'Cette réponse n’est pas l’un des trois choix.';
    case 'SUSPECT_INVALIDE':
      return 'Désigne un autre joueur que toi.';
    case 'AUCUNE_FAMILLE':
      return 'Coche au moins une famille de questions pour lancer la partie.';
    case 'COMPLICE_RUINE_INVALIDE':
      return `Coche ou décoche ${OPTION_COMPLICE_RUINE}.`;
  }
}

/** Le résumé du volet des familles : le nom de la seule cochée, ou leur nombre. */
export function resumeFamilles(nomsCoches: readonly string[], total: number): string {
  const [premiere] = nomsCoches;
  if (premiere === undefined) {
    return 'Aucune famille';
  }
  if (nomsCoches.length >= total) {
    return 'Toutes les familles';
  }
  return nomsCoches.length === 1 ? premiere : `${nomsCoches.length} familles`;
}

export function descriptionSons(): string {
  return 'Deux notes quand le complice est dévoilé, et une fanfare à la fin de la partie.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand le complice est dévoilé.';
}

export function libelleManche(manche: number, manches: number): string {
  return `Manche ${manche} sur ${manches}`;
}

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function chapeauRole(prenom: string): string {
  return `${prenom}, garde l’écran pour toi. Les autres, regardez ailleurs.`;
}

export function consigneLecture(mode: ModeAffichageMot, visible: boolean): string {
  if (mode === 'toucher') {
    return visible ? 'Touche encore pour cacher ton rôle' : 'Touche ici pour lire ton rôle';
  }
  return visible ? 'Relâche pour cacher ton rôle' : 'Maintiens ici pour lire ton rôle';
}

/**
 * Le rôle lu sur le petit papier : quelques mots, pour que le papier ne grandisse pas à l'ouverture
 * et ne pousse pas le bouton de lecture hors du doigt.
 */
export function texteRole(complice: boolean): string {
  return complice ? 'Tu es complice' : 'Tu n’es pas complice';
}

export function legendeRole(): string {
  return 'Ton rôle';
}

export function libelleSuiteRole(dernier: boolean): string {
  return dernier ? 'Passer au quiz' : 'Joueur suivant';
}

/** `total` : le nombre de questions de la manche. */
export function chapeauPassageQuiz(prenom: string, total: number): string {
  return `${prenom}, réponds seul aux ${total} questions, sans montrer l’écran.`;
}

export function libelleCommencerLeQuiz(prenom: string): string {
  return `Je suis ${prenom}, je commence`;
}

/** `rang` : à partir de 0. */
export function libelleQuestion(rang: number, total: number): string {
  return `Question ${rang + 1} sur ${total}`;
}

export function aideComplice(): string {
  return 'Toi seul vois la bonne réponse, surlignée.';
}

/** Sous l'aide du complice, au quiz : ce qu'il gagne à ne pas tout réussir. */
export function conseilComplice(): string {
  return `Rate exprès une ou deux questions pour passer inaperçu\u00a0: ${formaterPoints(POINTS_DU_COMPLICE_INAPERCU)} de plus si moins de la moitié des autres te désignent.`;
}

export function titreScores(): string {
  return 'Les scores de la manche';
}

export function chapeauScores(): string {
  return 'Discutez : qui a l’air de connaître les réponses ? Puis passez au vote.';
}

export function libelleScore(bonnes: number, total: number): string {
  return `${bonnes}/${total}`;
}

export function chapeauVote(prenom: string): string {
  return `${prenom}, désigne en secret ton suspect.`;
}

export function titreConfirmationVote(prenom: string): string {
  return `Désigner ${prenom} ?`;
}

export function libelleConfirmationVote(prenom: string): string {
  return `Désigner ${prenom}`;
}

export function titreRevelation(prenom: string): string {
  return `${prenom} était complice`;
}

/**
 * Sous le titre de la révélation. Le jeu ne connaît pas le genre des joueurs : la phrase nomme
 * le complice au lieu d'accorder « démasqué » ou « désigné ».
 */
export function texteRevelation(
  prenom: string,
  voix: number,
  autres: number,
  demasque: boolean,
): string {
  if (voix === 0) {
    return `Raté\u00a0: personne n’a désigné ${prenom}.`;
  }
  const joueurs =
    voix >= 2 ? `${voix} joueurs sur ${autres} ont` : `${voix} joueur sur ${autres} a`;
  return demasque
    ? `Bien vu\u00a0: ${joueurs} désigné ${prenom}.`
    : `Raté\u00a0: seulement ${joueurs} désigné ${prenom}.`;
}

/** Sous le prénom, à la révélation : d'où viennent ses points. */
export function detailDesPoints(detail: DetailDesPoints, suspect: string, total: number): string {
  const morceaux = [
    `${libelleScore(detail.bonnesReponses, total)} au quiz`,
    `a désigné ${suspect}`,
  ];
  if (detail.aDesigneLeComplice) {
    return `${morceaux.join(', ')} : +${POINTS_POUR_LE_COMPLICE_DESIGNE}`;
  }
  if (detail.compliceRuine) {
    return `${[...morceaux, 'points annulés par les votes'].join(', ')}\u00a0: 0`;
  }
  if (detail.compliceInapercu) {
    return `${[...morceaux, 'bonus de complice'].join(', ')}\u00a0: +${POINTS_DU_COMPLICE_INAPERCU}`;
  }
  return morceaux.join(', ');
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
  return `${libelleNombreDeManches(manches)} jouées, ${manches} ${manches >= 2 ? 'complices dévoilés' : 'complice dévoilé'}.`;
}

export function libelleFoisComplice(fois: number): string {
  return fois === 0 ? 'jamais complice' : `complice ${fois} fois`;
}
