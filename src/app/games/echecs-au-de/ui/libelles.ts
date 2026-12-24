import { reglesDuPari } from '../../../shared/paris/libelles-paris';
import {
  ecrireRegles,
  type ExempleDePartie,
  type ReglesDuJeu,
} from '../../../shared/ui/regles/regles';
import { JOUEURS_MINIMUM } from '../domaine/configuration';
import type { CodeErreur, Piece } from '../domaine/types';
import type { Camp } from '../session/lecture';
import type { Issue } from '../session/types';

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
    but: 'Prends le roi adverse, avec les pièces que le dé te donne.',
    etapes: [
      'Les blancs commencent, sur un vrai échiquier.',
      'À ton tour, touche « Lancer le dé ». Le téléphone tire une pièce.',
      'Joue une pièce de ce type, puis touche « Coup joué ».',
      'Si aucune ne peut bouger, touche « Relancer ».',
      'Il n’y a ni échec ni mat. On gagne en prenant le roi.',
    ],
    details: [
      {
        titre: 'Le dé',
        lignes: [
          'Pion, cavalier, fou, tour, dame ou roi : une chance sur six pour chacun.',
          'La pièce garde sa marche habituelle. S’il y en a plusieurs, choisis.',
          '« Relancer » sert si aucune pièce de ce type ne peut bouger, ou s’il n’en reste plus.',
          'Le dé tire alors une pièce pas encore écartée ce tour-ci. Relance autant de fois qu’il le faut.',
        ],
      },
      {
        titre: 'Le roi',
        lignes: ['On a le droit de laisser son roi en prise.'],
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
      `Léa a les blancs, Bruno les noirs. Léa touche ${cite('Lancer le dé')}${INS}: ${cite('Cavalier')}. Elle sort un cavalier et touche ${cite('Coup joué')}.`,
      `Bruno lance${INS}: ${cite('Pion')}. Il avance un pion, ${cite('Coup joué')}.`,
      `Léa lance${INS}: ${cite('Tour')}. Ses tours sont coincées derrière ses pions${INS}: elle touche ${cite('Relancer')}${INS}: ${cite('Pion')}. Elle avance un pion, ${cite('Coup joué')}.`,
      `Bruno lance${INS}: ${cite('Fou')}. Il sort son fou, qui vise le roi de Léa. Personne n’annonce ${cite('échec')}.`,
      `Léa lance${INS}: ${cite('Roi')}. Elle écarte son roi de la diagonale.`,
      `Bruno lance${INS}: ${cite('Dame')}. Il avance sa dame.`,
      `Léa lance${INS}: ${cite('Pion')}, avance un pion… et laisse son roi à portée de la dame.`,
      `Bruno lance${INS}: ${cite('Dame')}${INS}: il prend le roi de Léa.`,
      `Il touche ${cite('Fin de partie')}, puis ${cite('Bruno')}${INS}: Bruno gagne.`,
    ],
  };
}

/** Sous le réglage « Sons », sur l'écran de configuration. */
export function descriptionSons(): string {
  return 'Le bruit du dé qui roule, à chaque lancer et à chaque relance.';
}

/** Sous le réglage « Vibrations », sur l'écran de configuration. */
export function descriptionVibrations(): string {
  return 'Le téléphone vibre à chaque lancer et à chaque relance du dé.';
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
export function titreFin(gagnant: string | null): string {
  return gagnant === null ? 'Nulle' : `${gagnant} gagne`;
}

export function bilanFin(comment: Issue['comment']): string {
  return comment === 'victoire' ? 'Roi pris ou abandon, sur l’échiquier.' : 'Personne ne gagne.';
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
  }
}
