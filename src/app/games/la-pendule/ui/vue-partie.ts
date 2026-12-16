import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { enAlerte, formaterPendule } from '../domaine/temps';
import type { Joueur } from '../domaine/types';
import { CAMPS, joueurVisible, resultatDeLaPartie, type Camp } from '../session/lecture';
import { restantsA } from '../session/session';
import type { Instant, Issue, SessionPendule } from '../session/types';

/** La moitié de l'écran d'un joueur : son prénom, sa couleur et son temps. */
export interface MoitieAffichee {
  readonly id: Joueur;
  readonly prenom: string;
  readonly teinte: Teinte;
  readonly camp: Camp;
  /** Le temps restant, tel que la pendule l'affiche. */
  readonly affichage: string;
  /** Sous 10 secondes : en rouge. */
  readonly alerte: boolean;
  /** C'est à lui de jouer : avant « Commencer », les blancs. */
  readonly auTrait: boolean;
}

export interface ResultatJoueurAffiche {
  readonly id: Joueur;
  readonly prenom: string;
  readonly teinte: Teinte;
  readonly camp: Camp;
  readonly affichage: string;
  readonly points: number;
}

export type VuePartie =
  | {
      readonly phase: 'pendule';
      /** `pret` : avant « Commencer » ; `tour` : un temps s'écoule ; `pause` : les deux sont arrêtés. */
      readonly etat: 'pret' | 'tour' | 'pause';
      readonly apresRechargement: boolean;
      /** Les blancs, puis les noirs. */
      readonly moities: readonly MoitieAffichee[];
    }
  | {
      readonly phase: 'fin';
      readonly comment: Issue['comment'];
      /** `null` pour une nulle. */
      readonly gagnant: string | null;
      readonly perdant: string | null;
      /** Les blancs, puis les noirs. */
      readonly joueurs: readonly ResultatJoueurAffiche[];
    };

/**
 * Ce que montre l'écran de la partie à `instant`. `teinteDe` donne la teinte d'un joueur d'après
 * son prénom : la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(
  session: SessionPendule,
  instant: Instant,
  teinteDe: TeinteDuPrenom,
): VuePartie {
  const { etape } = session;
  if (etape.phase === 'fin') {
    const resultat = resultatDeLaPartie(session);
    const perdant =
      resultat.gagnant === null ? null : resultat.joueurs[resultat.gagnant.id === 0 ? 1 : 0];
    return {
      phase: 'fin',
      comment: resultat.comment,
      gagnant: resultat.gagnant?.prenom ?? null,
      perdant: perdant?.prenom ?? null,
      joueurs: resultat.joueurs.map(({ id, prenom, camp, restant, points }) => ({
        id,
        prenom,
        teinte: teinteDe(prenom),
        camp,
        affichage: formaterPendule(restant),
        points,
      })),
    };
  }
  const restants = restantsA(session, instant);
  const auTrait: Joueur = etape.phase === 'pret' ? 0 : etape.joueur;
  return {
    phase: 'pendule',
    etat: etape.phase,
    apresRechargement: etape.phase === 'pause' && etape.apresRechargement,
    moities: ([0, 1] as const).map((id) => {
      const { prenom } = joueurVisible(session, id);
      return {
        id,
        prenom,
        teinte: teinteDe(prenom),
        camp: CAMPS[id],
        affichage: formaterPendule(restants[id]),
        alerte: enAlerte(restants[id]),
        auTrait: id === auTrait,
      };
    }),
  };
}
