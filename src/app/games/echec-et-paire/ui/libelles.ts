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
    but: 'Prends les deux pièces de la paire secrète adverse, ou fais mat.',
    etapes: [
      'Le téléphone donne à chacun une paire secrète : ses tours, ses fous ou ses cavaliers.',
      'Jouez une vraie partie d’échecs, sur un vrai échiquier. Touche ta moitié de l’écran pour finir ton tour.',
      'Tu prends une tour, un fou ou un cavalier : déclare-le avec « J’ai pris… » avant de finir ton tour.',
      'Une pièce de la paire adverse, et le téléphone annonce « Touché : plus qu’une ».',
      'La deuxième, et tu gagnes : « Échec et paire ». Le mat gagne aussi.',
      'Une fois par partie, tant que le doute est permis, touche « J’accuse » et nomme la paire adverse. Juste : elle devient fragile, une seule prise suffit. Faux : c’est la tienne qui devient fragile.',
    ],
    details: [
      {
        titre: 'Les joueurs et le téléphone',
        lignes: [
          'Deux joueurs présents, l’un avec les blancs, l’autre avec les noirs. Les blancs commencent.',
          'Le téléphone est posé à côté. Il garde les secrets, compte les prises et tranche les accusations.',
        ],
      },
      {
        titre: 'La paire',
        lignes: [
          'Les deux joueurs peuvent avoir la même.',
          'Chacun la découvre à son tour, en gardant le doigt sur le bouton.',
          'Avec le réglage « Toucher pour afficher », un toucher la montre, un autre la cache.',
        ],
      },
      {
        titre: 'Les prises',
        lignes: [
          'Une prise non déclarée ne compte pas.',
          'Une seule prise déclarée par tour, et deux au plus par type de pièce.',
          'Au premier « Touché », le téléphone nomme le preneur. La paire devient connue de tous.',
          'Un pion qui arrive au bout devient toujours une dame.',
        ],
      },
      {
        titre: 'L’accusation',
        lignes: [
          'On accuse à son tour.',
          'Ta paire doit être intacte : ni fragile, ni touchée.',
          'On n’accuse que tant que le doute est permis. Tu as pris une tour et un fou sans « Touché » ? Sa paire, ce sont forcément les cavaliers. Tu ne peux plus accuser : prends ses deux pièces.',
          'Une prise ou une accusation par tour, pas les deux. L’autre attend le tour suivant.',
          'Si tu te trompes, ta paire devient fragile, mais son type reste secret.',
        ],
      },
      {
        titre: 'Le temps',
        lignes: [
          'Avec la pendule, chacun a son temps. S’il tombe à zéro, tu as perdu.',
          'Sans limite de temps, les temps ne s’affichent pas.',
        ],
      },
      {
        titre: 'La fin',
        lignes: [
          'Mat, abandon ou nulle : touchez « Fin de partie ».',
          'Nulle : personne ne gagne.',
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
      `Au 9ᵉ coup, Bruno garde ses fous collés à son roi. Léa touche ${cite(`J’accuse${INS}: les fous`)}.`,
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
    ? `Paire devinée${INS}: prends les deux pièces.`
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
