import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import type { MoitieAffichee } from '../../la-pendule/ui/vue-partie';
import { PIECES } from '../domaine/de';
import type { Joueur, Piece } from '../domaine/types';
import { CAMPS, joueurVisible, resultatDeLaPartie, type Camp } from '../session/lecture';
import type { Issue, SessionEchecsAuDe } from '../session/types';
import { annonceDeLaPiece, nomDePiece, symboleDePiece } from './libelles';

export interface JoueurAffiche {
  readonly id: Joueur;
  readonly prenom: string;
  readonly teinte: Teinte;
  readonly camp: Camp;
}

export interface PieceAffichee {
  readonly piece: Piece;
  readonly nom: string;
  /** Le symbole d'échecs, à la couleur du joueur au trait. */
  readonly symbole: string;
  /** Lue par les lecteurs d'écran au lancer. */
  readonly annonce: string;
}

export type VuePartie =
  | {
      readonly phase: 'tour';
      readonly auTrait: JoueurAffiche;
      /** `null` avant « Lancer le dé ». */
      readonly piece: PieceAffichee | null;
      /**
       * Faux avant le lancer, et une fois les cinq autres pièces écartées : la sixième est imposée,
       * le dé n'a plus rien à tirer.
       */
      readonly relancePossible: boolean;
      readonly tours: number;
      /**
       * Les blancs, puis les noirs, sous la forme qu'attend le choix de « Fin de partie » partagé
       * avec La pendule d'échecs (il n'y a pas de temps à afficher).
       */
      readonly joueurs: readonly MoitieAffichee[];
    }
  | {
      readonly phase: 'fin';
      readonly comment: Issue['comment'];
      /** `null` pour une nulle. */
      readonly gagnant: string | null;
      readonly tours: number;
      /** Les blancs, puis les noirs. */
      readonly joueurs: readonly JoueurAffiche[];
    };

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionEchecsAuDe, teinteDe: TeinteDuPrenom): VuePartie {
  const { etape } = session;
  const joueur = (id: Joueur): JoueurAffiche => {
    const { prenom } = joueurVisible(session, id);
    return { id, prenom, teinte: teinteDe(prenom), camp: CAMPS[id] };
  };
  if (etape.phase === 'fin') {
    const resultat = resultatDeLaPartie(session);
    return {
      phase: 'fin',
      comment: resultat.comment,
      gagnant: resultat.gagnant?.prenom ?? null,
      tours: resultat.tours,
      joueurs: resultat.joueurs.map(({ id }) => joueur(id)),
    };
  }
  const auTrait = joueur(etape.joueur);
  return {
    phase: 'tour',
    auTrait,
    piece:
      etape.piece === null
        ? null
        : {
            piece: etape.piece,
            nom: nomDePiece(etape.piece),
            symbole: symboleDePiece(etape.piece, auTrait.camp),
            annonce: annonceDeLaPiece(auTrait.prenom, etape.piece),
          },
    relancePossible: etape.piece !== null && (etape.ecartees ?? []).length < PIECES.length - 1,
    tours: session.tours,
    joueurs: ([0, 1] as const).map((id) => ({
      ...joueur(id),
      affichage: '',
      alerte: false,
      auTrait: id === etape.joueur,
    })),
  };
}
