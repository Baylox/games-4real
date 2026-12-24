import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { adversaire } from '../../la-pendule/domaine/horloge';
import { enAlerte, formaterPendule } from '../../la-pendule/domaine/temps';
import type { MoitieAffichee } from '../../la-pendule/ui/vue-partie';
import {
  paireAdverseDeduite,
  paireConnueDeTous,
  peutAccuser,
  peutPrendre,
  PIECES,
} from '../domaine/duel';
import type { Joueur, Piece } from '../domaine/types';
import { CAMPS, joueurVisible, resultatDeLaPartie, type Camp } from '../session/lecture';
import { restantsA } from '../session/session';
import type { Instant, Issue, SessionPaire } from '../session/types';
import { etatDeLaPaire, texteAnnonce, texteSecret } from './libelles';

/** Ce que peut faire le joueur au trait, pendant son tour. */
export interface ActionsAffichees {
  /** « J’ai pris… » : chaque pièce, grisée après deux prises de ce type. */
  readonly prises: readonly { readonly piece: Piece; readonly possible: boolean }[];
  /** Faux une fois la prise du tour déclarée ou une accusation faite : une action par tour. */
  readonly prendrePossible: boolean;
  /** Les accusations qui lui restent. */
  readonly accusations: number;
  /**
   * Faux quand il n'en a plus, que sa propre paire n'est plus intacte, qu'il connaît déjà la paire
   * adverse, ou qu'il a déjà déclaré une prise ce tour-ci.
   */
  readonly accuserPossible: boolean;
  /** Paire adverse trouvée par élimination, et ses deux pièces à prendre : on ne peut plus l'accuser. */
  readonly paireDeduite: boolean;
}

/** Ce qu'Échec et paire ajoute à la moitié d'un joueur, sous sa pendule. */
export interface CoteAffiche {
  readonly id: Joueur;
  /**
   * « Paire secrète », « Paire fragile » ou « Touché : les fous » : jamais une paire secrète. En
   * silence, une paire touchée reste « Paire secrète » ou « Paire fragile ».
   */
  readonly etat: string;
  /** `null` hors du tour de ce joueur. */
  readonly actions: ActionsAffichees | null;
}

export interface ResultatJoueurAffiche {
  readonly id: Joueur;
  readonly prenom: string;
  readonly teinte: Teinte;
  readonly camp: Camp;
  /** Sa paire, révélée : « Les fous ». */
  readonly paire: string;
  /** Le temps qui lui restait, s'il y avait la pendule. */
  readonly affichage: string;
}

export type VuePartie =
  | {
      readonly phase: 'decouverte';
      readonly id: Joueur;
      readonly prenom: string;
      readonly teinte: Teinte;
      /** Faux : « Passe le téléphone à … » ; vrai : il tient le téléphone. */
      readonly enMain: boolean;
      /** Sa paire, seulement quand il tient le téléphone : l'écran ne la montre qu'à l'appui. */
      readonly paire: Piece | null;
    }
  | {
      readonly phase: 'pendule';
      readonly etat: 'pret' | 'tour' | 'pause';
      readonly apresRechargement: boolean;
      readonly avecPendule: boolean;
      /** Les blancs, puis les noirs. */
      readonly moities: readonly MoitieAffichee[];
      /** Les blancs, puis les noirs. */
      readonly cotes: readonly CoteAffiche[];
      /** La dernière annonce du téléphone, sur les deux moitiés. */
      readonly annonce: string | null;
    }
  | {
      readonly phase: 'fin';
      readonly comment: Issue['comment'];
      /** `null` pour une nulle. */
      readonly gagnant: string | null;
      readonly perdant: string | null;
      readonly avecPendule: boolean;
      /** Les blancs, puis les noirs. */
      readonly joueurs: readonly ResultatJoueurAffiche[];
    };

/**
 * Ce que montre l'écran de la partie à `instant`. Une paire n'y figure que pour le joueur qui
 * tient le téléphone pendant la découverte, une fois touchée (connue de tous, sauf en silence), et à
 * la fin.
 */
export function vueDeLaPartie(
  session: SessionPaire,
  instant: Instant,
  teinteDe: TeinteDuPrenom,
): VuePartie {
  const { etape, configuration, duel } = session;
  if (etape.phase === 'decouverte') {
    const { prenom } = joueurVisible(session, etape.joueur);
    return {
      phase: 'decouverte',
      id: etape.joueur,
      prenom,
      teinte: teinteDe(prenom),
      enMain: etape.enMain,
      paire: etape.enMain ? duel.paires[etape.joueur] : null,
    };
  }
  if (etape.phase === 'fin') {
    const resultat = resultatDeLaPartie(session);
    const perdant =
      resultat.gagnant === null ? null : resultat.joueurs[adversaire(resultat.gagnant.id)];
    return {
      phase: 'fin',
      comment: resultat.comment,
      gagnant: resultat.gagnant?.prenom ?? null,
      perdant: perdant?.prenom ?? null,
      avecPendule: configuration.avecPendule,
      joueurs: resultat.joueurs.map(({ id, prenom, camp, paire, restant }) => ({
        id,
        prenom,
        teinte: teinteDe(prenom),
        camp,
        paire: texteSecret(paire),
        affichage: formaterPendule(restant),
      })),
    };
  }
  const restants = restantsA(session, instant);
  const auTrait: Joueur = etape.phase === 'pret' ? 0 : etape.joueur;
  return {
    phase: 'pendule',
    etat: etape.phase,
    apresRechargement: etape.phase === 'pause' && etape.apresRechargement,
    avecPendule: configuration.avecPendule,
    moities: ([0, 1] as const).map((id) => {
      const { prenom } = joueurVisible(session, id);
      return {
        id,
        prenom,
        teinte: teinteDe(prenom),
        camp: CAMPS[id],
        affichage: configuration.avecPendule ? formaterPendule(restants[id]) : '',
        alerte: configuration.avecPendule && enAlerte(restants[id]),
        auTrait: id === auTrait,
      };
    }),
    cotes: ([0, 1] as const).map((id) => ({
      id,
      etat: etatDeLaPaire({
        fragile: duel.fragiles[id],
        touchee: paireConnueDeTous(duel, id) ? duel.paires[id] : null,
      }),
      actions:
        etape.phase === 'tour' && etape.joueur === id
          ? {
              prises: PIECES.map((piece) => ({ piece, possible: peutPrendre(duel, id, piece) })),
              prendrePossible: !etape.priseDeclaree && etape.accusationFaite !== true,
              accusations: duel.accusations[id],
              accuserPossible: !etape.priseDeclaree && peutAccuser(duel, id),
              paireDeduite: paireAdverseDeduite(duel, id) && !duel.fragiles[adversaire(id)],
            }
          : null,
    })),
    annonce: session.annonce === null ? null : texteAnnonce(session.annonce, configuration.prenoms),
  };
}
