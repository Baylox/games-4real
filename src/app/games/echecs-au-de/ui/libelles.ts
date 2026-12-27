import { reglesDuPari } from '../../../shared/paris/libelles-paris';
import { dePrenom } from '../../../shared/ui/format';
import {
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import { messageConfiguration as messageDeLaPendule } from '../../la-pendule/ui/libelles';
import { JOUEURS_MINIMUM } from '../domaine/configuration';
import type { CodeErreur, Piece } from '../domaine/types';
import type { Camp } from '../session/lecture';
import type { Issue } from '../session/types';

/** Les mêmes mots qu'à La pendule d’échecs : la pendule est la même. */
export { annonceAlerte, libelleAjout, messagePause } from '../../la-pendule/ui/libelles';

/** Espace insécable, avant « : », « ; », « ! », « ? » et à l'intérieur des guillemets. */
const INS = '\u00a0';

function cite(texte: string): string {
  return `«${INS}${texte}${INS}»`;
}

const NOMS: Readonly<Record<Piece, string>> = {
  pion: 'Pion',
  cavalier: 'Cavalier',
  fou: 'Fou',
  tour: 'Tour',
  dame: 'Dame',
  roi: 'Roi',
};

/** « un cavalier », « une tour » ; le roi est unique : « son roi ». */
const AVEC_ARTICLE: Readonly<Record<Piece, string>> = {
  pion: 'un pion',
  cavalier: 'un cavalier',
  fou: 'un fou',
  tour: 'une tour',
  dame: 'une dame',
  roi: 'son roi',
};

/** Les symboles d'échecs Unicode, pièces blanches puis pièces noires. */
const SYMBOLES: Readonly<Record<Camp, Readonly<Record<Piece, string>>>> = {
  blancs: { pion: '♙', cavalier: '♘', fou: '♗', tour: '♖', dame: '♕', roi: '♔' },
  noirs: { pion: '♟', cavalier: '♞', fou: '♝', tour: '♜', dame: '♛', roi: '♚' },
};

/** Sélecteur de variante « texte » : sans lui, certains téléphones dessinent le pion en émoji. */
const EN_TEXTE = '\uFE0E';

/**
 * Les règles affichées sur l'écran de configuration. Les nombres viennent du domaine : une règle
 * qui change dans le jeu change ici aussi.
 */
export function reglesDuJeu(): ReglesDuJeu {
  return ecrireRegles({
    but: 'Prends le roi de ton adversaire, en jouant seulement les pièces que le dé te donne.',
    etapes: [
      'Posez le téléphone à côté d’un vrai échiquier. Les blancs commencent.',
      'À ton tour, touche « Lancer le dé ». Le téléphone affiche une pièce : pion, cavalier, fou, tour, dame ou roi.',
      'Joue une de tes pièces de ce type, celle que tu veux. Touche ensuite « Coup joué » : c’est à l’autre.',
      'Si aucune pièce de ce type ne peut bouger, touche « Relancer ». Le téléphone en tire une autre.',
      'Ici, il n’y a ni échec ni mat : personne ne te prévient que ton roi est menacé.',
      'Le premier qui prend le roi de l’autre gagne. Touchez « Fin de partie », puis le prénom du vainqueur.',
    ],
    details: [
      {
        titre: 'Le dé',
        lignes: [
          'Au premier lancer, une chance sur six pour chaque pièce.',
          'Chaque pièce garde sa marche habituelle.',
          '« Relancer » sert si aucune pièce de ce type ne peut bouger, ou si tu n’en as plus. Jamais parce que le coup te déplaît.',
          'Le dé tire alors une pièce pas encore écartée ce tour-ci. Relance autant de fois qu’il le faut.',
          'Tu as relancé et aucune de tes pièces, d’aucun type, ne peut bouger ? La partie est nulle.',
        ],
      },
      {
        titre: 'Le roi',
        lignes: [
          'On a le droit de laisser son roi en prise, ou de l’y mettre.',
          'Tu peux prendre le roi seulement avec la pièce que le dé te donne.',
        ],
      },
      {
        titre: 'Les coups spéciaux',
        lignes: [
          'Le roque compte comme un coup du roi.',
          'La prise en passant compte comme un coup de pion.',
          'Un pion arrivé au bout devient la pièce de ton choix.',
        ],
      },
      {
        titre: 'Avec la pendule',
        lignes: [
          'Chacun a son temps. Le tien compte pendant tout ton tour, relances comprises.',
          'Touchez « Commencer » pour lancer le temps des blancs. « Pause » arrête les deux temps.',
          '« Coup joué » arrête ton temps, y ajoute l’ajout choisi et lance celui de l’autre.',
          'Si ton temps tombe à zéro, tu as perdu.',
          'Si la page est rechargée, le temps écoulé est décompté et la partie reprend en pause.',
        ],
      },
      {
        titre: 'Finir autrement',
        lignes: [
          'On peut abandonner, ou se mettre d’accord sur une nulle, avec « Fin de partie ».',
          'Nulle : personne ne gagne.',
        ],
      },
      reglesDuPari(false),
    ],
  });
}

/** La partie de l'issue, racontée pas à pas sous les règles. */
export function exempleDePartie(): ExempleDePartie {
  return {
    intro: 'Le téléphone est posé à côté de l’échiquier, entre Léa et Bruno.',
    etapes: [
      `Léa a les blancs, Bruno les noirs. Léa touche ${cite('Lancer le dé')}${INS}: ${cite('Tour')}. Ses deux tours sont coincées derrière ses pions.`,
      `Elle touche ${cite('Relancer')}${INS}: ${cite('Pion')}. Elle avance le pion placé devant son fou, côté roi, puis touche ${cite('Coup joué')}.`,
      `Bruno lance${INS}: ${cite('Pion')}. Il avance de deux cases le pion de son roi. ${cite('Coup joué')}.`,
      `Léa lance${INS}: ${cite('Cavalier')}. Elle sort un cavalier.`,
      `Bruno lance${INS}: ${cite('Dame')}. Sa dame vise le roi de Léa, en diagonale. Personne n’annonce ${cite('échec')}.`,
      `Léa lance${INS}: ${cite('Cavalier')}. Un pion aurait protégé son roi, mais elle doit jouer un cavalier.`,
      `Bruno lance${INS}: ${cite('Dame')} encore${INS}! Elle prend le roi de Léa.`,
      `Il touche ${cite('Fin de partie')}, puis ${cite('Bruno')}${INS}: Bruno gagne.`,
    ],
  };
}

/**
 * À la place de « Relancer », une fois les cinq autres pièces écartées : la sixième est imposée,
 * et les règles disent que la partie est nulle si elle ne peut pas bouger non plus.
 */
export function consigneSansRelance(): string {
  return `Plus de relance. Si elle ne bouge pas non plus, la partie est nulle${INS}: touche ${cite('Fin de partie')}.`;
}

/** Sous le réglage « Sons », sur l'écran de configuration. */
export function descriptionSons(): string {
  return `Le bruit du dé qui roule, à chaque lancer et à chaque relance${INS}; avec la pendule, un bip à chaque seconde, sous les 10 dernières.`;
}

/** Sous le réglage « Vibrations », sur l'écran de configuration. */
export function descriptionVibrations(): string {
  return 'Le téléphone vibre à chaque lancer et à chaque relance du dé, et quand un temps tombe à zéro.';
}

/** Le choix du temps, sur l'écran de configuration, comme à Échec et paire. */
export function libelleTemps(avecPendule: boolean): string {
  return avecPendule ? 'Avec la pendule' : 'Sans limite de temps';
}

/** Avec la pendule, avant « Commencer ». `blancs` : le prénom de celui qui a les blancs. */
export function consignePret(blancs: string): string {
  return `${blancs} a les blancs. Touche ${cite('Commencer')} pour lancer son temps.`;
}

export function nomDePiece(piece: Piece): string {
  return NOMS[piece];
}

/** Le symbole d'échecs de la pièce, à la couleur du joueur qui doit la jouer. */
export function symboleDePiece(piece: Piece, camp: Camp): string {
  return `${SYMBOLES[camp][piece]}${EN_TEXTE}`;
}

/** Lu par les lecteurs d'écran quand la pièce est tirée. */
export function annonceDeLaPiece(prenom: string, piece: Piece): string {
  return `${prenom} doit jouer ${AVEC_ARTICLE[piece]}.`;
}

/** Lu par les lecteurs d'écran quand le trait passe, après « Coup joué ». */
export function annonceDuTrait(prenom: string, camp: Camp): string {
  return `À ${prenom} de jouer, les ${camp}.`;
}

export function libelleCamp(camp: Camp): string {
  return camp === 'blancs' ? 'Blancs' : 'Noirs';
}

/** « 0 tour joué », « 1 tour joué », « 12 tours joués ». */
export function libelleTours(tours: number): string {
  return tours >= 2 ? `${tours}${INS}tours joués` : `${tours}${INS}tour joué`;
}

/** `gagnant` : `null` pour une nulle. */
export function titreFin(comment: Issue['comment'], gagnant: string | null): string {
  if (gagnant === null) {
    return 'Nulle';
  }
  return comment === 'temps' ? `${gagnant} gagne au temps` : `${gagnant} gagne`;
}

/** `perdant` : `null` pour une nulle. */
export function bilanFin(comment: Issue['comment'], perdant: string | null): string {
  switch (comment) {
    case 'victoire':
      return 'Roi pris ou abandon, sur l’échiquier.';
    case 'temps':
      return `Le temps ${dePrenom(perdant ?? '')} est tombé à zéro.`;
    case 'nulle':
      return 'Personne ne gagne.';
  }
}

export function messageJoueursManquants(): string {
  return `${messageConfiguration('PAS_ASSEZ_DE_JOUEURS')} Ajoute ceux qui manquent.`;
}

export function messageConfiguration(code: CodeErreur): string {
  switch (code) {
    case 'PAS_ASSEZ_DE_JOUEURS':
      return `Il faut au moins ${JOUEURS_MINIMUM} joueurs pour jouer à Échecs au dé.`;
    case 'DEUX_JOUEURS_ATTENDUS':
      return 'Choisis un joueur pour les blancs et un pour les noirs.';
    case 'PRENOM_VIDE':
      return 'Un joueur n’a pas de prénom.';
    case 'MEME_JOUEUR':
      return 'Choisis deux joueurs différents.';
    case 'TEMPS_INVALIDE':
    case 'AJOUT_INVALIDE':
      return messageDeLaPendule(code);
  }
}
