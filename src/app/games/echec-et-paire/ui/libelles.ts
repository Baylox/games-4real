import { reglesDuPari } from '../../../shared/paris/libelles-paris';
import {
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import { DELAI_MASQUAGE_MS, type ModeAffichageMot } from '../../../core/preferences/affichage-mot';
import { dePrenom } from '../../../shared/ui/format';
import { messageConfiguration as messageDeLaPendule } from '../../la-pendule/ui/libelles';
import { JOUEURS_MINIMUM } from '../domaine/configuration';
import { adversaire } from '../../la-pendule/domaine/horloge';
import type { CodeErreur, Piece } from '../domaine/types';
import type { Annonce, Issue } from '../session/types';

/** Espace insécable, avant « : », « ; », « ! », « ? » et à l'intérieur des guillemets. */
const INS = ' ';

/** Les erreurs qu'un réglage de l'écran de configuration peut causer. */
export type CodeErreurConfiguration = Exclude<
  CodeErreur,
  | 'HORS_DE_SON_TOUR'
  | 'DEUX_PRISES_AU_PLUS'
  | 'PRISE_DEJA_DECLAREE'
  | 'UNE_ACTION_PAR_TOUR'
  | 'PLUS_D_ACCUSATION'
  | 'PAIRE_DEJA_CONNUE'
  | 'PAIRE_PAS_INTACTE'
>;

function cite(texte: string): string {
  return `«${INS}${texte}${INS}»`;
}

const PIECES_AU_SINGULIER: Readonly<Record<Piece, string>> = {
  tour: 'Tour',
  fou: 'Fou',
  cavalier: 'Cavalier',
};

const PAIRES: Readonly<Record<Piece, string>> = {
  tour: 'les tours',
  fou: 'les fous',
  cavalier: 'les cavaliers',
};

/** « Touché, Bruno : plus qu’une » : l'annonce nomme le preneur. */
function touche(prenom: string): string {
  return `Touché, ${prenom}${INS}: plus qu’une`;
}

/**
 * Les règles affichées sur l'écran de configuration, celles de l'issue. Les nombres viennent du
 * domaine : une règle qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Prends les deux pièces de la paire secrète de ton adversaire, ou fais-le mat.',
    etapes: [
      'Une paire, ce sont tes deux tours, tes deux fous ou tes deux cavaliers. Le téléphone tire la tienne au sort et te la montre en secret.',
      'Jouez une vraie partie d’échecs, le téléphone à côté de l’échiquier. Ton coup joué, touche ta moitié de l’écran : c’est à l’autre.',
      'Tu prends une tour, un fou ou un cavalier ? Avant de toucher ta moitié, touche « J’ai pris… », puis la pièce prise.',
      'Le téléphone répond « Manqué » si elle n’est pas de la paire adverse. Si elle en est, il répond « Touché : plus qu’une ». Prends la seconde, et tu gagnes.',
      'Une fois par partie, tant que le doute est permis, tu peux toucher « J’accuse » et nommer la paire adverse.',
      'Accusation juste : la paire adverse devient fragile, et une seule de ses pièces te suffit. Accusation fausse : c’est ta paire qui devient fragile.',
    ],
    details: [
      {
        titre: 'Les joueurs et le téléphone',
        lignes: [
          'Deux joueurs présents : l’un a les blancs, l’autre les noirs. Les blancs commencent.',
          'Avant la partie, le téléphone passe de l’un à l’autre, et chacun lit sa paire. Les autres regardent ailleurs.',
          'Ensuite, posez-le à côté de l’échiquier. Chaque joueur a sa moitié de l’écran face à lui.',
          'Les règles des échecs ne changent pas. En échec, tu dois sauver ton roi, même si une prise te tente.',
        ],
      },
      {
        titre: 'La paire',
        lignes: [
          'Les deux joueurs peuvent avoir la même.',
          'Pour la lire, garde le doigt sur le bouton. Avec le réglage « Toucher pour afficher », un toucher la montre, un autre la cache.',
          'Retiens-la : une fois le téléphone passé, elle ne se montre plus.',
          'Ne la dis pas. Protège parfois d’autres pièces, pour tromper l’autre.',
        ],
      },
      {
        titre: 'Les prises',
        lignes: [
          'Prendre un pion ou une dame ne se déclare pas.',
          'Tu as fini ton tour sans déclarer ta prise ? Elle ne compte pas.',
          'Une seule prise déclarée par tour, et deux au plus par type de pièce.',
          'Avant de choisir la pièce, « Annuler » referme le choix. Après, la prise est comptée pour de bon.',
          'Au premier « Touché », le téléphone nomme le preneur et montre de quelle paire il s’agit. Elle est alors connue de tous.',
          'Un pion qui arrive au bout devient toujours une dame.',
        ],
      },
      {
        titre: 'L’accusation',
        lignes: [
          'On accuse à son tour, avant ou après avoir joué son coup.',
          'Le doute est permis tant que tes prises laissent au moins deux types possibles. Après un « Touché », la paire est connue : plus d’accusation.',
          'Tu as pris une tour et un fou, et deux fois « Manqué » ? Ce sont forcément les cavaliers. Tu ne peux plus accuser : il te faut les deux.',
          'Pour accuser, ta propre paire doit être intacte : ni touchée, ni fragile. Si l’autre t’en a déjà pris une pièce, c’est trop tard.',
          'Une prise déclarée ou une accusation par tour, pas les deux. Si tu accuses, tu ne peux plus déclarer de prise ce tour-ci : elle ne comptera pas.',
          'Si tu te trompes, ta paire devient fragile, mais son type reste secret. Il n’y a pas de seconde accusation.',
        ],
      },
      {
        titre: 'Le temps',
        lignes: [
          'Avec la pendule, chacun a son temps. Le tien s’écoule quand c’est à toi de jouer. S’il tombe à zéro, tu as perdu.',
          'Sans limite de temps, les temps ne s’affichent pas.',
        ],
      },
      {
        titre: 'La fin',
        lignes: [
          'La paire est prise : le téléphone arrête la partie et affiche « Échec et paire ».',
          'Mat ou abandon : touchez « Fin de partie », puis le prénom du vainqueur.',
          'Nulle : touchez « Fin de partie », puis « Nulle ». Personne ne gagne.',
        ],
      },
      {
        titre: 'Si la page est rechargée',
        lignes: [
          'Les paires, les prises et les accusations sont gardées.',
          'Avec la pendule, le temps écoulé est décompté et la partie reprend en pause.',
        ],
      },
      {
        titre: 'L’option « Touché en silence »',
        lignes: [descriptionToucheEnSilence()],
      },
      reglesDuPari(true),
    ],
  });
}

/** Sous l'option, sur l'écran de configuration, et reprise dans les règles. */
export function descriptionToucheEnSilence(): string {
  return `Le téléphone ne dit plus ${cite('Touché')}. Toute prise qui ne gagne pas s’annonce ${cite('Prise notée')}. Seul le joueur touché sait qu’on a visé juste. Sa paire reste secrète. Chacun peut toujours accuser et être accusé.`;
}

/** Le résumé du volet des variantes, replié. */
export function resumeVariantes(toucheEnSilence: boolean): string {
  return toucheEnSilence ? 'Touché en silence' : 'Aucune';
}

/** La partie de l'issue, racontée coup par coup sous les règles. */
export function exempleDePartie(): ExempleDePartie {
  return {
    intro: 'Bruno joue contre Léa, qui a les blancs.',
    etapes: [
      'Bruno a les fous comme paire, Léa a les tours. Chacun le voit en secret sur le téléphone.',
      `Au 4ᵉ coup, Léa prend un cavalier et le déclare${INS}: ${cite('Manqué, Léa')}.`,
      `Il reste un doute${INS}: les tours ou les fous${INS}? Bruno garde ses fous collés à son roi. Au 9ᵉ coup, Léa touche ${cite(`J’accuse${INS}: les fous`)}.`,
      `Le téléphone répond${INS}: ${cite(`Accusation juste${INS}: la paire de Bruno est fragile`)}${INS}: une seule prise suffira.`,
      `Au 12ᵉ coup, Bruno prend une tour à Léa${INS}: ${cite(touche('Bruno'))}.`,
      'Léa cache sa dernière tour derrière ses pions.',
      `Au 15ᵉ coup, Léa prend un fou${INS}: ${cite(`Échec et paire${INS}: Léa gagne`)}.`,
    ],
  };
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreurConfiguration): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer à Échec et paire.`;
    case 'SILENCE_INVALIDE':
      return `Coche ou décoche l’option ${cite('Touché en silence')}.`;
    default:
      return messageDeLaPendule(code);
  }
}

/** « Tour », « Fou », « Cavalier » : la pièce qu'on vient de prendre. */
export function nomDeLaPiece(piece: Piece): string {
  return PIECES_AU_SINGULIER[piece];
}

/** « les tours », « les fous », « les cavaliers » : une paire. */
export function nomDeLaPaire(piece: Piece): string {
  return PAIRES[piece];
}

export function libelleTemps(avecPendule: boolean): string {
  return avecPendule ? 'Avec la pendule' : 'Sans limite de temps';
}

export function titrePassage(prenom: string): string {
  return `Passe le téléphone à ${prenom}`;
}

export function chapeauPassage(prenom: string): string {
  return `${prenom}, garde l’écran pour toi. Les autres, regardez ailleurs.`;
}

export function titreLecture(prenom: string): string {
  return `${prenom}, ta paire secrète`;
}

export function chapeauLecture(mode: ModeAffichageMot): string {
  const geste =
    mode === 'toucher'
      ? 'Touche le bouton pour la voir'
      : 'Garde le doigt sur le bouton pour la voir';
  return `${geste}. Tu peux la relire avant de passer le téléphone. Ensuite, elle ne se montre plus.`;
}

export function consigneLecture(mode: ModeAffichageMot, ouverte: boolean): string {
  if (mode === 'toucher') {
    return ouverte ? 'Touche pour cacher ta paire' : 'Touche ici pour voir ta paire';
  }
  return ouverte ? 'Relâche pour cacher ta paire' : 'Maintiens ici pour voir ta paire';
}

/** Les deux façons de lire sa paire : les mêmes mots qu'à L’intrus, la préférence étant commune. */
export function libelleModeAffichage(mode: ModeAffichageMot): string {
  return mode === 'toucher' ? 'Toucher pour afficher, toucher pour cacher' : 'Maintenir appuyé';
}

/** Résumé du volet « Affichage du mot » replié. */
export function resumeModeAffichage(mode: ModeAffichageMot): string {
  return mode === 'toucher' ? 'Toucher pour afficher' : 'Maintenir appuyé';
}

export function aideModeToucher(): string {
  return `La paire se cache d’elle-même après ${DELAI_MASQUAGE_MS / 1000} secondes.`;
}

/** La paire telle qu'elle s'affiche pendant l'appui : « Les fous ». */
export function texteSecret(piece: Piece): string {
  const paire = nomDeLaPaire(piece);
  return paire.charAt(0).toLocaleUpperCase('fr') + paire.slice(1);
}

export function legendeSecret(): string {
  return 'Ta paire';
}

/**
 * La dernière annonce du téléphone, sur les deux moitiés : elle nomme le joueur, pour se lire de
 * la même façon des deux côtés. `prenoms` : les blancs, puis les noirs.
 */
export function texteAnnonce(annonce: Annonce, prenoms: readonly string[]): string {
  switch (annonce.effet) {
    case 'rate':
      return `Manqué, ${prenoms[annonce.joueur]}`;
    case 'prise-notee':
      return `Prise notée, ${prenoms[annonce.joueur]}`;
    case 'touche':
      return touche(prenoms[annonce.joueur]);
    case 'bien-vu':
      return `Accusation juste${INS}: la paire ${dePrenom(prenoms[adversaire(annonce.joueur)])} est fragile`;
    case 'fausse-accusation':
      return `Accusation fausse${INS}: la paire ${dePrenom(prenoms[annonce.joueur])} devient fragile`;
  }
}

/**
 * Ce que tout le monde voit d'une paire : secrète, fragile, ou touchée. Seule une paire touchée
 * est nommée : elle est connue de tous.
 */
export function etatDeLaPaire(etat: {
  readonly fragile: boolean;
  readonly touchee: Piece | null;
}): string {
  if (etat.touchee !== null) {
    return `Touché${INS}: ${nomDeLaPaire(etat.touchee)}`;
  }
  return etat.fragile ? 'Paire fragile' : 'Paire secrète';
}

/** Sous la moitié du joueur au trait, au-dessus de « J’ai pris… » et « J’accuse ». */
export function consigneDuTour(paireDeduite: boolean): string {
  return paireDeduite
    ? `Paire adverse trouvée${INS}: prends ses deux pièces.`
    : 'Une prise ou une accusation, pas les deux.';
}

export function libelleAccuser(restantes: number): string {
  return `J’accuse (${restantes})`;
}

/** `gagnant` : `null` pour une nulle. */
export function titreFin(comment: Issue['comment'], gagnant: string | null): string {
  if (comment === 'nulle' || gagnant === null) {
    return 'Nulle';
  }
  switch (comment) {
    case 'paire':
      return `Échec et paire${INS}: ${gagnant} gagne`;
    case 'temps':
      return `${gagnant} gagne au temps`;
    case 'mat':
      return `${gagnant} gagne`;
  }
}

/** `gagnant` et `perdant` : `null` pour une nulle. */
export function bilanFin(
  comment: Issue['comment'],
  gagnant: string | null,
  perdant: string | null,
): string {
  switch (comment) {
    case 'paire':
      return `${gagnant ?? ''} a pris la paire ${dePrenom(perdant ?? '')}.`;
    case 'temps':
      return `Le temps ${dePrenom(perdant ?? '')} est tombé à zéro.`;
    case 'mat':
      return 'Mat ou abandon, sur l’échiquier.';
    case 'nulle':
      return 'Personne ne gagne.';
  }
}

export function descriptionSons(): string {
  return `Un son au ${cite('Touché')}, à chaque accusation et à la victoire${INS}; avec la pendule, un bip à chaque seconde, sous les 10 dernières.`;
}

export function descriptionVibrations(): string {
  return `Le téléphone vibre au ${cite('Touché')}, à chaque accusation, à la victoire et quand un temps tombe à zéro.`;
}
