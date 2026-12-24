import type { ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import {
  avecInsecables,
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import { JOUEURS_MAXIMUM, JOUEURS_MINIMUM } from '../domaine/configuration';
import { partageDeLaNuit } from '../domaine/partage';
import { memePaire } from '../domaine/tirage';
import type { Camp, CodeErreur, Raison, Tuyau } from '../domaine/types';

const NOMBRES = ['aucun', 'un', 'deux', 'trois', 'quatre', 'cinq'];

const enTete = (texte: string): string => texte.charAt(0).toLocaleUpperCase('fr') + texte.slice(1);

const partageEnMots = (joueurs: string, nombre: number): string => {
  const { voleurs, appels } = partageDeLaNuit(nombre);
  return `À ${joueurs} joueurs : ${NOMBRES[voleurs]} voleurs, ${NOMBRES[appels]} appels.`;
};

/** Les règles affichées sur l'écran de configuration. Les nombres viennent du jeu. */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Des voleurs se cachent parmi vous : trouvez ceux qui ont volé.',
    etapes: [
      'Chacun lit son camp en secret : la maison (les honnêtes) ou la bande (les voleurs). Les voleurs se connaissent.',
      'Le téléphone fait semblant de sonner : personne n’appelle vraiment. La table choisit qui décroche. On ne décroche qu’une seule fois.',
      'Qui décroche joue la scène. Il répond à voix haute à des questions que lui seul voit.',
      'Il lit aussi un tuyau sur deux autres joueurs : même camp, ou camps opposés. Ce tuyau est toujours vrai.',
      'Il le raconte à la table. La maison dit toujours la vérité. La bande peut mentir.',
      'Un voleur qui décroche vole un tableau. À la fin, accusez ceux qui ont volé. Un innocent accusé, et la bande gagne.',
    ],
    details: [
      {
        titre: 'Combien de voleurs',
        lignes: [
          `Le jeu se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs.`,
          partageEnMots('5', 5),
          partageEnMots('6', 6),
          partageEnMots('7 ou 8', 7),
          'À 4 joueurs, un cinquième client dort. Le dormeur est de la maison ou de la bande. Il ne décroche pas et ne vote pas.',
        ],
      },
      {
        titre: 'Pourquoi décrocher',
        lignes: [
          'L’appel donne un indice à toute la table.',
          'Mais si c’est un voleur qui décroche, il vole, et son récit peut être faux.',
          'Écoutez aussi ses réponses : la table n’entend pas les questions.',
        ],
      },
      {
        titre: 'Qui décroche',
        lignes: [
          'Au premier appel, le téléphone tire au sort.',
          'Ensuite, parlez-en. À trois, chacun pointe du doigt une autre personne.',
          'La personne la plus pointée décroche.',
          'En cas d’égalité, la personne qui vient de raccrocher choisit, à voix haute.',
        ],
      },
      {
        titre: 'L’appel',
        lignes: [
          'Ne montre jamais l’écran. Prends ton temps.',
          'Trois questions s’affichent. Réponds ce que tu veux, sans dire de prénom.',
          'Le téléphone demande aussi un petit jeu : parler bas, sourire. Il le demande aux deux camps.',
          'Le tuyau parle de deux autres personnes. Elles sont du même camp, ou de camps opposés.',
          'La dernière question vient juste après le tuyau.',
        ],
      },
      {
        titre: 'Le récit',
        lignes: [
          'Dis deux prénoms, puis « même camp » ou « camps opposés ». Touche-les sur l’écran.',
          'Un voleur peut dire vrai, retourner le camp, ou changer les prénoms.',
          'Garde les questions pour toi : le téléphone les montrera à la fin.',
        ],
      },
      {
        titre: 'Le répondeur, à 7 ou 8',
        lignes: ['Après le deuxième appel, le répondeur donne un tuyau vrai à toute la table.'],
      },
      {
        titre: 'L’aube',
        lignes: [
          'Un tableau volé : pointez une personne. Deux tableaux : pointez-en deux, une par main.',
          'On accuse seulement ceux qui ont décroché. Tout le monde vote, jamais contre soi.',
          'Aucun tableau volé : la maison gagne. Volés à chaque appel : la bande gagne.',
          'En cas d’égalité, débattez encore, puis recommencez. Deuxième égalité : la bande s’échappe et gagne.',
        ],
      },
      {
        titre: 'Le reste',
        lignes: ['On peut relire sa carte pendant les débats.', 'Il n’y a aucun point à compter.'],
      },
    ],
  });
}

/** Une partie racontée pas à pas : `libelles.test.ts` la vérifie avec les vraies règles. */
export function exempleDePartie(): ExempleDePartie {
  const { intro, etapes } = {
    intro: 'Hélène, Paul, Karim, Julie et Sophie jouent. Karim et Sophie sont de la bande.',
    etapes: [
      'Le téléphone tire Paul au sort. « Oui, bonsoir. » « Non, ils me regardent tous. »',
      'Il raccroche et dit vrai : « Hélène et Sophie, camps opposés. »',
      'Sophie rit : « Donc c’est Hélène ou moi. Bonsoir, Hélène. »',
      'La table choisit Karim. Son tuyau : Paul et Julie sont du même camp.',
      'Karim ment : « Paul et Sophie, même camp. » Il vole aussi un tableau.',
      'Julie et Sophie sont à égalité. Karim vient de raccrocher : il choisit Julie.',
      'Julie dit vrai : « Karim et Sophie, même camp. »',
      'Hélène décroche en dernier. Elle dit vrai : « Paul et Karim, camps opposés. »',
      'L’aube : un tableau a disparu. Accusez une personne : Paul, Karim, Julie ou Hélène.',
      'Karim et Sophie pointent Julie. Les autres pointent Karim. Il avait volé : la maison gagne.',
    ],
  };
  return { intro: avecInsecables(intro), etapes: etapes.map(avecInsecables) };
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer à Ne quittez pas.`;
    case 'TROP_DE_JOUEURS':
      return `Ne quittez pas se joue à ${JOUEURS_MAXIMUM} joueurs au plus. Mets les autres en pause.`;
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'PRENOM_EN_DOUBLE':
      return 'Deux joueurs portent le même prénom.';
    case 'LISTE_TROP_COURTE':
      return 'Il n’y a pas assez de questions pour cette partie.';
    case 'CHOIX_INVALIDE':
      return 'Touche un des prénoms proposés.';
    case 'PAIRE_DEJA_SORTIE':
      return 'Ces deux prénoms ont déjà été dits ensemble. Changes-en un.';
  }
}

export function descriptionSons(): string {
  return 'La sonnerie de chaque appel, et deux notes à la fin.';
}

export function descriptionVibrations(): string {
  return 'Le téléphone vibre quand une carte s’ouvre.';
}

export function consigneLecture(mode: ModeAffichageMot, visible: boolean): string {
  if (mode === 'toucher') {
    return visible ? 'Touche encore pour cacher ta carte' : 'Touche ici pour lire ta carte';
  }
  return visible ? 'Relâche pour cacher ta carte' : 'Maintiens ici pour lire ta carte';
}

export const libelleDuCamp = (voleur: boolean): string => (voleur ? 'La bande' : 'La maison');

/** La ligne du milieu, pour la maison : elle sait combien ils sont, pas qui. */
export const texteDesVoleurs = (nombre: number): string =>
  `${enTete(NOMBRES[nombre])} voleurs se cachent.`;

export const aideDeLaCarte = (voleur: boolean): string =>
  avecInsecables(
    voleur
      ? 'Tu as le droit de mentir. Conseil : essaie de décrocher, toi aussi.'
      : 'Dis toujours la vérité. Conseil : méfie-toi de qui veut décrocher.',
  );

export const libelleApresLecture = (dernier: boolean): string =>
  dernier ? 'Commencer la nuit' : 'Joueur suivant';

/** À lire à voix haute avant le premier appel : le strict nécessaire. */
export function annonceDeLaNuit(nombre: number, appels: number): readonly string[] {
  const { voleurs, dormeur } = partageDeLaNuit(nombre);
  return [
    `${enTete(NOMBRES[voleurs])} voleurs se cachent parmi vous.`,
    `Le téléphone va sonner ${NOMBRES[appels]} fois.`,
    'Un voleur qui décroche vole un tableau.',
    'La maison dit toujours la vérité. La bande peut mentir.',
    ...(dormeur ? ['Le dormeur a un camp, lui aussi. Il ne décroche pas.'] : []),
  ];
}

/**
 * Juste avant de raccrocher : ce que chaque camp a le droit de dire. Les deux phrases ont la même
 * longueur et la même forme : de loin, l'écran ne dit pas qui le tient.
 */
export const aideDuRecit = (voleur: boolean): string =>
  voleur
    ? 'Dis vrai, retourne le camp, ou change les prénoms.'
    : 'Dis vrai, répète le tuyau, et ne change aucun mot.';

export const libelleNumeroDAppel = (numero: number, total: number): string =>
  `Appel ${numero} sur ${total}`;

export const libelleMemeCamp = (memeCamp: boolean): string =>
  memeCamp ? 'Même camp' : 'Camps opposés';

export function texteDuCompte(vols: number): string {
  switch (vols) {
    case 0:
      return 'Aucun tableau n’a disparu.';
    case 1:
      return 'Un tableau a disparu.';
    default:
      return `${enTete(NOMBRES[vols])} tableaux ont disparu.`;
  }
}

/** Rien ou tout a disparu : il n'y a personne à accuser. */
export const chapeauDuCompte = (vols: number): string =>
  vols === 0 ? 'Aucun voleur n’a décroché.' : 'Seuls des voleurs ont décroché.';

/** Ce qui entoure les prénoms de ceux qu'on peut accuser. */
export const accusationAttendue = (
  vols: number,
): { readonly debut: string; readonly liaison: string } =>
  vols === 1
    ? { debut: 'Accusez une personne\u00a0:', liaison: 'ou' }
    : { debut: `Accusez ${NOMBRES[vols]} personnes parmi`, liaison: 'et' };

export const signalDeLAccusation = (vols: number): string =>
  vols === 1
    ? 'Parlez-en. Puis, à trois, chacun pointe une personne.'
    : `Parlez-en. Puis, à trois, chacun pointe ${NOMBRES[vols]} personnes, une par main.`;

export const consigneDesAccuses = (vols: number): string =>
  vols === 1
    ? 'Touche la personne la plus pointée.'
    : `Touche les ${NOMBRES[vols]} personnes les plus pointées.`;

export const libelleApresLAppel = (numero: number, total: number): string =>
  numero === total ? 'Qui a gagné\u00a0?' : 'Appel suivant';

export const titreFin = (vainqueur: Camp): string =>
  vainqueur === 'maison' ? 'La maison gagne' : 'La bande gagne';

export function chapeauFin(raison: Raison, vols: number): string {
  switch (raison) {
    case 'aucun-vol':
      return 'Aucun voleur n’a décroché de la nuit.';
    case 'tout-vole':
      return 'Un tableau a disparu à chaque appel.';
    case 'demasques':
      return vols === 1
        ? 'La table a trouvé le voleur.'
        : `La table a trouvé les ${NOMBRES[vols]} voleurs.`;
    case 'innocent-accuse':
      return 'La table a accusé un innocent.';
    case 'egalite':
      return 'La table n’a pas su choisir. La bande s’est échappée.';
  }
}

/** Le récit face au vrai tuyau. La maison n'a pas le droit de mentir : elle s'est trompée. */
export function verdictDuRecit(tuyau: Tuyau, recit: Tuyau, voleur: boolean): string {
  if (memePaire(tuyau.paire, recit.paire) && tuyau.memeCamp === recit.memeCamp) {
    return 'C’était vrai.';
  }
  return voleur ? 'C’était faux.' : 'C’était une erreur.';
}
