import { listerPrenoms } from '../../../shared/ui/format';
import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { enAlerte, formaterPendule } from '../../la-pendule/domaine/temps';
import { CAMPS, type Camp as NomDeCamp } from '../../la-pendule/session/lecture';
import type { MoitieAffichee } from '../../la-pendule/ui/vue-partie';
import {
  battus,
  campAdverse,
  campDe,
  JOUEURS_A_L_ECHIQUIER,
  joueursDuCamp,
  verdict,
  votants,
  type Sort,
} from '../domaine/jugement';
import type { Camp } from '../domaine/types';
import { finAnnulable, joueurAuCoup, restantsA } from '../session/session';
import {
  DUREE_DU_DEBAT_EN_MS,
  QUESTIONS_PAR_JURE,
  type Defaite,
  type Instant,
  type SessionTaupe,
} from '../session/types';

export interface JoueurAffiche {
  /** Sa place dans la table. */
  readonly id: number;
  readonly prenom: string;
  readonly teinte: Teinte;
}

export interface LecteurAffiche extends JoueurAffiche {
  readonly taupe: boolean;
  readonly vu: boolean;
  readonly dernier: boolean;
}

export interface JureAffiche extends JoueurAffiche {
  /** Les questions qu'il peut encore poser. */
  readonly restantes: number;
}

export interface BattuAffiche extends JoueurAffiche {
  /** Le temps qu'il a pris sur la pendule de son camp. */
  readonly temps: string;
}

export type RoleAffiche = 'taupe' | NomDeCamp | 'jure';

/** Une ligne de l'écran de fin. */
export interface JoueurRevele extends JoueurAffiche {
  readonly role: RoleAffiche;
  /** Le prénom de celui qu'il a désigné, `null` s'il n'a pas voté. */
  readonly vote: string | null;
  readonly gagne: boolean;
}

export type VuePartie =
  | { readonly phase: 'roles'; readonly joueur: LecteurAffiche }
  | {
      readonly phase: 'pendule';
      readonly etat: 'pret' | 'tour' | 'pause';
      readonly apresRechargement: boolean;
      /** Les blancs, puis les noirs ; le prénom est celui du prochain à jouer dans le camp. */
      readonly moities: readonly MoitieAffichee[];
      /** Celui qui jouera après lui, dans chaque camp. */
      readonly partenaires: readonly string[];
      /** Les deux camps, prénoms réunis, pour dire qui gagne. */
      readonly camps: readonly MoitieAffichee[];
      /** Vrai s'il reste une question à un juré. */
      readonly jures: boolean;
    }
  | {
      readonly phase: 'question';
      readonly orateur: string | null;
      /** Celui dont le tour reprendra. */
      readonly auTrait: string;
      readonly jures: readonly JureAffiche[];
    }
  | {
      readonly phase: 'jugement';
      readonly comment: Defaite['comment'];
      readonly camp: NomDeCamp;
      readonly battus: readonly BattuAffiche[];
      readonly votants: readonly string[];
      /** Le temps de débat restant, `null` une fois écoulé. */
      readonly debat: string | null;
      readonly annulable: boolean;
    }
  | {
      readonly phase: 'vote';
      readonly votant: JoueurAffiche;
      readonly suspects: readonly JoueurAffiche[];
    }
  | { readonly phase: 'depouillement'; readonly nulle: boolean }
  | {
      readonly phase: 'fin';
      readonly sort: Sort;
      readonly taupe: string;
      readonly partenaire: string;
      /** Les voix contre la taupe, sur `votants`. */
      readonly voix: number;
      readonly votants: number;
      readonly vainqueursAuxEchecs: readonly string[];
      readonly joueurs: readonly JoueurRevele[];
    };

export type VueFin = Extract<VuePartie, { readonly phase: 'fin' }>;
export type VueJugement = Extract<VuePartie, { readonly phase: 'jugement' }>;
export type VueQuestion = Extract<VuePartie, { readonly phase: 'question' }>;

/** « 1:30 », à la seconde du dessus. */
function formaterDuree(millisecondes: number): string {
  const secondes = Math.ceil(millisecondes / 1_000);
  return `${Math.floor(secondes / 60)}:${String(secondes % 60).padStart(2, '0')}`;
}

/**
 * Ce que montre l'écran de la partie à `instant`. Avant la fin, la vue ne contient jamais la taupe,
 * sauf pour celui qui tient le téléphone et lit son propre rôle ; ni aucun vote.
 */
export function vueDeLaPartie(
  session: SessionTaupe,
  instant: Instant,
  teinteDe: TeinteDuPrenom,
): VuePartie {
  const { configuration, etape, taupe } = session;
  const { prenoms } = configuration;
  const affiche = (id: number): JoueurAffiche => ({
    id,
    prenom: prenoms[id],
    teinte: teinteDe(prenoms[id]),
  });

  switch (etape.phase) {
    case 'roles':
      return {
        phase: 'roles',
        joueur: {
          ...affiche(etape.joueur),
          taupe: etape.joueur === taupe,
          vu: etape.vu,
          dernier: etape.joueur === JOUEURS_A_L_ECHIQUIER - 1,
        },
      };
    case 'pret':
    case 'tour':
    case 'pause': {
      const coup = etape.phase === 'pret' ? 0 : etape.coup;
      const restants = restantsA(session, instant);
      const auTrait = campDe(joueurAuCoup(coup));
      const prochains = ([0, 1] as const).map((camp) =>
        joueurAuCoup(camp === auTrait ? coup : coup + 1),
      );
      const moities = ([0, 1] as const).map((id) => ({
        id,
        prenom: prenoms[prochains[id]],
        teinte: teinteDe(prenoms[prochains[id]]),
        camp: CAMPS[id],
        affichage: formaterPendule(restants[id]),
        alerte: enAlerte(restants[id]),
        auTrait: id === auTrait,
      }));
      return {
        phase: 'pendule',
        etat: etape.phase,
        apresRechargement: etape.phase === 'pause' && etape.apresRechargement,
        moities,
        partenaires: prochains.map((id) => prenoms[joueurAuCoup(id + 2)]),
        camps: moities.map((moitie) => ({
          ...moitie,
          prenom: listerPrenoms(prenomsDuCamp(prenoms, moitie.id)),
        })),
        jures: session.questions.some((posees) => posees < QUESTIONS_PAR_JURE),
      };
    }
    case 'question':
      return {
        phase: 'question',
        orateur: etape.jure === null ? null : prenoms[etape.jure],
        auTrait: prenoms[joueurAuCoup(etape.coup)],
        jures: session.questions.map((posees, rang) => ({
          ...affiche(JOUEURS_A_L_ECHIQUIER + rang),
          restantes: QUESTIONS_PAR_JURE - posees,
        })),
      };
    case 'jugement': {
      const { comment, battu } = etape.issue;
      const reste = DUREE_DU_DEBAT_EN_MS - Math.max(0, instant.murale - etape.debut);
      return {
        phase: 'jugement',
        comment,
        camp: CAMPS[battu],
        battus: battus(battu).map((id) => ({
          ...affiche(id),
          temps: formaterDuree(session.tempsPris[id]),
        })),
        votants: votants(battu, prenoms.length).map((id) => prenoms[id]),
        debat: reste > 0 ? formaterDuree(reste) : null,
        annulable: finAnnulable(session),
      };
    }
    case 'vote': {
      const { battu } = etape.issue;
      return {
        phase: 'vote',
        votant: affiche(votants(battu, prenoms.length)[etape.votes.length]),
        suspects: battus(battu).map(affiche),
      };
    }
    case 'depouillement':
      return { phase: 'depouillement', nulle: etape.issue.comment === 'nulle' };
    case 'fin': {
      const { issue, votes } = etape;
      const battu = issue.comment === 'nulle' ? null : issue.battu;
      const { sort, gagnants } = verdict({ taupe, joueurs: prenoms.length, battu, votes });
      const urne = battu === null ? [] : votants(battu, prenoms.length);
      return {
        phase: 'fin',
        sort,
        taupe: prenoms[taupe],
        partenaire: prenoms[joueurAuCoup(taupe + 2)],
        voix: votes.filter((vote) => vote === taupe).length,
        votants: votes.length,
        vainqueursAuxEchecs: battu === null ? [] : prenomsDuCamp(prenoms, campAdverse(battu)),
        joueurs: prenoms.map((_, id) => {
          const rang = urne.indexOf(id);
          return {
            ...affiche(id),
            role: roleDe(id, taupe),
            vote: rang === -1 ? null : prenoms[votes[rang]],
            gagne: gagnants.includes(id),
          };
        }),
      };
    }
  }
}

const prenomsDuCamp = (prenoms: readonly string[], camp: Camp): string[] =>
  joueursDuCamp(camp).map((id) => prenoms[id]);

function roleDe(id: number, taupe: number): RoleAffiche {
  if (id === taupe) {
    return 'taupe';
  }
  return id < JOUEURS_A_L_ECHIQUIER ? CAMPS[campDe(id)] : 'jure';
}
