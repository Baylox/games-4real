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
    but: 'Des voleurs se cachent parmi vous : les honnêtes doivent les trouver, les voleurs doivent faire accuser un honnête.',
    etapes: [
      'Chacun lit son camp en secret sur le téléphone : honnête ou voleur. Les voleurs se connaissent entre eux. Les honnêtes ne savent pas qui est voleur.',
      'La nuit, le téléphone sonne : c’est un témoin, joué par l’écran. Personne n’appelle pour de vrai. Ce témoin sait qui est voleur. Il donne un indice vrai à la personne qui décroche.',
      'Le danger : si un voleur décroche, il vole aussi un tableau, sans que personne le voie. La première personne est tirée au sort. Ensuite, la table choisit. Personne ne décroche deux fois.',
      'La personne qui décroche cache l’écran. Elle répond à voix haute aux questions du témoin. Les autres écoutent. Puis elle lit son indice : deux autres joueurs sont du même camp, ou de camps opposés.',
      'Elle raccroche et dit son indice à toute la table. Un honnête le répète sans rien changer. Un voleur a le droit de mentir. Comparez les indices pour trouver qui ment.',
      'Après le dernier appel, l’écran compte les tableaux volés. Accusez autant de personnes que de tableaux. Toutes ont volé : les honnêtes gagnent. Un honnête parmi elles : les voleurs gagnent.',
    ],
    details: [
      {
        titre: 'Combien de voleurs',
        lignes: [
          `Le jeu se joue de ${JOUEURS_MINIMUM} à ${JOUEURS_MAXIMUM} joueurs.`,
          partageEnMots('5', 5),
          partageEnMots('6', 6),
          partageEnMots('7 ou 8', 7),
          'À 4 joueurs : deux voleurs, trois appels, et un cinquième client qui dort.',
          'Ce dormeur est peut-être un des deux voleurs. Il ne décroche pas et ne vote pas.',
        ],
      },
      {
        titre: 'Pourquoi décrocher',
        lignes: [
          'Sans appel, pas d’indice : c’est le seul moyen de savoir qui est du même camp.',
          'Les honnêtes veulent faire décrocher un honnête : il répétera son indice sans mentir.',
          'Les voleurs veulent décrocher aussi. Celui qui décroche peut mentir sur son indice.',
          'Deux voleurs qui décrochent sont plus durs à trouver qu’un seul.',
          'À 4, 7 ou 8 joueurs : si aucun voleur ne décroche, les voleurs perdent.',
        ],
      },
      {
        titre: 'Choisir qui décroche',
        lignes: [
          'Après un appel, une personne qui n’a pas décroché pose d’abord une question à celle qui vient de raccrocher.',
          'L’écran propose des questions. Vous pouvez aussi inventer la vôtre.',
          'Discutez, puis comptez jusqu’à trois. Chacun pointe du doigt une personne qui n’a pas encore décroché. Jamais soi-même.',
          'La personne la plus pointée décroche. Elle ne peut pas refuser.',
          'En cas d’égalité, la personne qui vient de raccrocher choisit entre les plus pointées, à voix haute.',
        ],
      },
      {
        titre: 'Pendant l’appel',
        lignes: [
          'Ne montre jamais l’écran. Ne lis pas les questions à voix haute.',
          'Le témoin pose trois questions. Réponds ce que tu veux, même si tu es honnête, mais sans dire de prénom.',
          'Avec une question, il demande aussi un petit jeu : parler bas, sourire. Il le demande aux deux camps, donc cela ne prouve rien.',
          'L’indice arrive avant la dernière question. Dis seulement « D’accord ».',
        ],
      },
      {
        titre: 'Dire son indice',
        lignes: [
          'Dis deux prénoms, puis « même camp » ou « camps opposés ». Touche ensuite ce que tu as dit.',
          'Un voleur peut dire vrai, changer les camps, changer les prénoms, ou les deux.',
          'Deux prénoms déjà annoncés ensemble ne s’annoncent plus, même par un voleur. Un vrai indice ne les redonne jamais.',
          'Indice oublié ? Touche « Relire mon indice » avant de valider. Après, rien ne change plus.',
          'Garde les questions du témoin pour toi : l’écran les montrera à la fin.',
        ],
      },
      {
        titre: 'Le répondeur, à 7 ou 8',
        lignes: [
          'Après le deuxième appel, le témoin laisse un message à toute la table. C’est un indice vrai, lu par tous.',
        ],
      },
      {
        titre: 'À l’aube, accuser',
        lignes: [
          'Comptez jusqu’à trois. Un tableau volé : chacun pointe une personne. Deux tableaux : deux personnes, une par main.',
          'On accuse seulement ceux qui ont décroché. Tout le monde vote, jamais contre soi.',
          'Un voleur qui n’a pas décroché n’a rien volé. Personne ne l’accuse, mais il gagne ou perd avec les voleurs.',
          'Aucun tableau volé : les honnêtes gagnent. Un tableau volé à chaque appel : les voleurs gagnent. Personne n’accuse.',
          'À 5 ou 6 joueurs, cela n’arrive jamais : il y a toujours quelqu’un à accuser.',
          'Égalité, et vous ne savez pas qui accuser : discutez encore, puis pointez de nouveau. Une seconde égalité : les voleurs gagnent.',
        ],
      },
      {
        titre: 'Le reste',
        lignes: [
          'On peut relire sa carte pendant les discussions.',
          'Il n’y a aucun point à compter.',
        ],
      },
    ],
  });
}

/** Une partie racontée pas à pas : `libelles.test.ts` la vérifie avec les vraies règles. */
export function exempleDePartie(): ExempleDePartie {
  const { intro, etapes } = {
    intro:
      'Hélène, Paul, Karim, Julie et Sophie jouent. Karim et Sophie sont les voleurs. Les autres ne le savent pas.',
    etapes: [
      'Premier appel : Paul, tiré au sort, décroche. L’écran lui demande : « Vous pouvez parler ? » Il répond : « Non, ils me regardent tous. »',
      'Il lit son indice et raccroche. Il est honnête, donc il le répète : « Hélène et Sophie, camps opposés. »',
      'Si Paul dit vrai, Hélène ou Sophie est voleuse. La table ne sait pas encore laquelle.',
      'Deuxième appel : la table choisit Karim. C’est un voleur : en décrochant, il vole un tableau.',
      'Son indice dit : Paul et Julie, même camp. Il ment : « Paul et Sophie, même camp. »',
      'Troisième appel : Julie. Elle est honnête et dit vrai : « Karim et Sophie, même camp. »',
      'Quatrième et dernier appel : Hélène. Elle dit vrai aussi : « Paul et Karim, camps opposés. »',
      'L’écran compte : un tableau volé. Un seul voleur a donc décroché. L’autre est Sophie, la seule qui n’a pas décroché.',
      'Qui est du camp de Sophie ? Karim a dit Paul. Julie a dit Karim. L’un des deux ment.',
      'Si c’était Paul, Julie serait honnête, et Karim serait voleur aussi : un de trop. La table accuse Karim. Il a volé : les honnêtes gagnent.',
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

export const libelleDuCamp = (voleur: boolean): string => (voleur ? 'Voleur' : 'Honnête');

/** La ligne du milieu, pour un honnête : il sait combien ils sont, pas qui. */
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

/** À lire à voix haute avant le premier appel : le but de chaque camp, et le strict nécessaire. */
export function annonceDeLaNuit(nombre: number, appels: number): readonly string[] {
  const { voleurs, dormeur } = partageDeLaNuit(nombre);
  return [
    `${enTete(NOMBRES[voleurs])} voleurs se cachent parmi vous.`,
    'Le but des honnêtes : trouver qui a volé.',
    'Le but des voleurs : faire accuser un honnête.',
    `Un témoin va téléphoner ${NOMBRES[appels]} fois. Décrocher donne un indice vrai. Mais un voleur qui décroche vole un tableau.`,
    'Un honnête dit toujours la vérité. Un voleur peut mentir.',
    ...(dormeur ? ['Le dormeur a un camp, lui aussi. Il ne décroche pas.'] : []),
  ].map(avecInsecables);
}

/**
 * Juste avant de raccrocher : ce que chaque camp a le droit de dire. Les deux phrases ont, à une lettre
 * près, la même longueur et les mêmes coupures de ligne dans tous les affichages : de loin, l'écran ne
 * dit pas qui le tient.
 */
export const aideDuRecit = (voleur: boolean): string =>
  voleur ? 'Tu peux modifier le camp ou les prénoms.' : 'Tu dois respecter le camp et les prénoms.';

/**
 * Ce que la table peut demander à celui qui vient de raccrocher : des questions où il doit prendre
 * parti, et que la table pourra lui rappeler. Avant lui, personne n'a pu mentir au premier appel.
 */
export const questionsApresLAppel = (appelsPasses: number): readonly string[] =>
  [
    '« Qui ne doit surtout pas décrocher ? »',
    '« Si tu devais accuser maintenant, ce serait qui ? »',
    ...(appelsPasses > 1 ? ['« Qui a menti avant toi ? »'] : []),
  ].map(avecInsecables);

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
    ? 'Parlez-en. Puis, à trois, chacun pointe une personne. Jamais soi-même.'
    : `Parlez-en. Puis, à trois, chacun pointe ${NOMBRES[vols]} personnes, une par main. Jamais soi-même.`;

export const consigneDesAccuses = (vols: number): string =>
  vols === 1
    ? 'Touche la personne la plus pointée.'
    : `Touche les ${NOMBRES[vols]} personnes les plus pointées.`;

export const libelleApresLAppel = (numero: number, total: number): string =>
  numero === total ? 'Qui a gagné\u00a0?' : 'Appel suivant';

export const titreFin = (vainqueur: Camp): string =>
  vainqueur === 'honnetes' ? 'Les honnêtes gagnent' : 'Les voleurs gagnent';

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
      return 'La table a accusé un honnête.';
    case 'egalite':
      return 'La table n’a pas su choisir. Les voleurs se sont échappés.';
  }
}

/**
 * Le récit face au vrai indice : un récit changé peut tomber juste par hasard, on ne dit donc pas
 * qu'il est faux. Un honnête n'a pas le droit de mentir : il s'est trompé.
 */
export function verdictDuRecit(tuyau: Tuyau, recit: Tuyau, voleur: boolean): string {
  if (memePaire(tuyau.paire, recit.paire) && tuyau.memeCamp === recit.memeCamp) {
    return 'C’était bien son indice.';
  }
  return voleur ? 'Ce n’était pas son indice.' : 'Ce n’était pas son indice\u00a0: une erreur.';
}
