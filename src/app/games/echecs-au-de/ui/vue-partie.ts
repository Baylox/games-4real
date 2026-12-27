import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { adversaire } from '../../la-pendule/domaine/horloge';
import { enAlerte, formaterPendule } from '../../la-pendule/domaine/temps';
import type { MoitieAffichee } from '../../la-pendule/ui/vue-partie';
import { PIECES } from '../domaine/de';
import type { Joueur, Piece } from '../domaine/types';
import { CAMPS, joueurVisible, resultatDeLaPartie, type Camp } from '../session/lecture';
import { restantsA } from '../session/session';
import type { Issue, Moment, SessionEchecsAuDe } from '../session/types';
import { annonceDeLaPiece, nomDePiece, symboleDePiece } from './libelles';

export interface JoueurAffiche {
  readonly id: Joueur;
  readonly prenom: string;
  readonly teinte: Teinte;
  readonly camp: Camp;
}

export interface ResultatJoueurAffiche extends JoueurAffiche {
  /** Le temps qui lui restait, avec la pendule ; vide sans elle. */
  readonly affichage: string;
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
      /**
       * `tour` : le dé se lance et, avec la pendule, un temps s'écoule. Avec la pendule seulement,
       * `pret` : elle attend « Commencer » ; `pause` : les deux temps sont arrêtés.
       */
      readonly etat: 'pret' | 'tour' | 'pause';
      readonly apresRechargement: boolean;
      readonly avecPendule: boolean;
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
       * Les blancs, puis les noirs, avec leur temps sous la forme de La pendule d’échecs (vide sans
       * la pendule) ; c'est aussi ce qu'attend le choix de « Fin de partie » qu'elle partage.
       */
      readonly joueurs: readonly MoitieAffichee[];
    }
  | {
      readonly phase: 'fin';
      readonly comment: Issue['comment'];
      /** `null` pour une nulle. */
      readonly gagnant: string | null;
      readonly perdant: string | null;
      readonly avecPendule: boolean;
      readonly tours: number;
      /** Les blancs, puis les noirs. */
      readonly joueurs: readonly ResultatJoueurAffiche[];
    };

/**
 * Ce que montre l'écran de la partie à `maintenant`. `teinteDe` donne la teinte d'un joueur
 * d'après son prénom : la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(
  session: SessionEchecsAuDe,
  teinteDe: TeinteDuPrenom,
  maintenant: Moment,
): VuePartie {
  const { etape } = session;
  const avecPendule = session.configuration.avecPendule === true;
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
      perdant:
        resultat.gagnant === null ? null : resultat.joueurs[adversaire(resultat.gagnant.id)].prenom,
      avecPendule,
      tours: resultat.tours,
      joueurs: resultat.joueurs.map(({ id, restant }) => ({
        ...joueur(id),
        affichage: restant === null ? '' : formaterPendule(restant),
      })),
    };
  }
  const restants = restantsA(session, maintenant);
  const tirage = etape.phase === 'pret' ? null : etape;
  const auTrait = joueur(tirage?.joueur ?? 0);
  const piece = tirage?.piece ?? null;
  return {
    phase: 'tour',
    etat: etape.phase,
    apresRechargement: etape.phase === 'pause' && etape.apresRechargement,
    avecPendule,
    auTrait,
    piece:
      piece === null
        ? null
        : {
            piece,
            nom: nomDePiece(piece),
            symbole: symboleDePiece(piece, auTrait.camp),
            annonce: annonceDeLaPiece(auTrait.prenom, piece),
          },
    relancePossible: piece !== null && (tirage?.ecartees ?? []).length < PIECES.length - 1,
    tours: session.tours,
    joueurs: ([0, 1] as const).map((id) => ({
      ...joueur(id),
      affichage: restants === null ? '' : formaterPendule(restants[id]),
      alerte: restants !== null && enAlerte(restants[id]),
      auTrait: id === auTrait.id,
    })),
  };
}
