import { campDe, fauxAnnonces, type FauxAnnonces } from '../domaine/nuit';
import type { Camp, Jour, Telegramme } from '../domaine/types';
import { arbitre, bilan, prochainNonDemasque, voixDe, type Bilan } from '../domaine/vote';
import { exigerPhase } from './phase';
import {
  campVainqueur,
  estDerniereNuit,
  faussairesDemasques,
  joueursAAccuser,
  joueursAuTelephone,
  joueursDeConfiance,
  joueursReveles,
  suiteDuDebat,
  suspectsDe,
} from './session';
import type { SessionFaussaires, SuiteDuDebat } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

/** Ce que voit celui qui tient le téléphone la nuit, et lui seul. Rien ne dit si c'est faux. */
export interface NuitVisible {
  /** À partir de 1. */
  readonly numero: number;
  readonly joueur: JoueurVisible;
  readonly temps: 'lecture' | 'confiance' | 'confirmation';
  readonly vu: boolean;
  readonly camp: Camp;
  /** Pour un faussaire, l'autre ; `null` pour un honnête, ou si l'autre est démasqué. */
  readonly complice: JoueurVisible | null;
  /** L'honnête que l'autre faussaire a truqué plus tôt cette nuit ; `null` s'il n'a pas encore choisi. */
  readonly dejaTruque: string | null;
  readonly telegramme: { readonly sujet: JoueurVisible; readonly dit: Camp };
  /** Ceux à qui il peut faire confiance. */
  readonly autres: readonly JoueurVisible[];
  /** Ce que change son choix, une fois le prénom touché ; `null` avant. */
  readonly confirmation: ConfirmationVisible | null;
  readonly dernier: boolean;
  readonly derniereNuit: boolean;
}

export interface ConfirmationVisible {
  /** Pour un faussaire, l'honnête qui lira un faux ; `null` pour un honnête. */
  readonly victime: string | null;
  /** Le complice qu'un faussaire a touché, remplacé par la victime. */
  readonly complice: string | null;
}

export interface JoueurRevele extends JoueurVisible {
  readonly camp: Camp;
}

export interface DebatVisible {
  readonly numero: number;
  readonly fin: number;
  readonly premier: JoueurVisible;
  /** Combien d'honnêtes ont pu lire un faux cette nuit. */
  readonly faux: FauxAnnonces | null;
  readonly bilan: Bilan;
  /** Les joueurs désignés les jours d'avant. */
  readonly reveles: readonly JoueurRevele[];
  readonly suite: SuiteDuDebat;
}

/** À une petite table, le vote au doigt. */
export interface DesignationVisible {
  readonly numero: number;
  readonly suspects: readonly JoueurVisible[];
  /** Celui qui tranche une égalité : le premier à avoir parlé. */
  readonly arbitre: JoueurVisible;
  /** Celui qui tranche si l'arbitre est lui-même ex æquo : son voisin, hors démasqués. */
  readonly remplacant: JoueurVisible;
  /** Les faussaires démasqués : ils ne montrent plus personne du doigt. */
  readonly demasques: readonly JoueurVisible[];
}

export interface VoteVisible {
  readonly numero: number;
  readonly votant: JoueurVisible;
  readonly suspects: readonly JoueurVisible[];
  readonly dernier: boolean;
}

export interface EgaliteVisible {
  readonly numero: number;
  readonly exAequo: readonly JoueurVisible[];
  /** Le nombre de voix de chacun des ex æquo. */
  readonly voix: number;
  readonly arbitre: JoueurVisible;
  /** Les faussaires démasqués : ils ne montrent plus personne du doigt. */
  readonly demasques: readonly JoueurVisible[];
}

export interface VoixVisibles {
  readonly joueur: JoueurVisible;
  readonly voix: number;
}

export interface DepouillementVisible {
  readonly numero: number;
  readonly designe: JoueurVisible;
  /** Ceux qui ont reçu des voix, du plus au moins. */
  readonly decompte: readonly VoixVisibles[];
}

export interface RevelationVisible {
  readonly numero: number;
  readonly designe: JoueurVisible;
  readonly camp: Camp;
  readonly bilan: Bilan;
  /** Vrai si un camp vient de gagner. */
  readonly termine: boolean;
}

export interface TelegrammeRaconte {
  readonly lecteur: JoueurVisible;
  readonly sujet: JoueurVisible;
  readonly dit: Camp;
  readonly truque: boolean;
  readonly par: readonly JoueurVisible[];
}

export interface VoteRaconte {
  readonly votant: JoueurVisible;
  readonly suspect: JoueurVisible;
}

export interface JourneeRacontee {
  readonly numero: number;
  readonly telegrammes: readonly TelegrammeRaconte[];
  /** Vide à une petite table, où l'on vote au doigt. */
  readonly votes: readonly VoteRaconte[];
  /** `null` un jour sans accusation. */
  readonly accusation: { readonly designe: JoueurVisible; readonly camp: Camp } | null;
}

export interface RecitDeLaPartie {
  readonly vainqueur: Camp;
  readonly faussaires: readonly JoueurVisible[];
  readonly honnetes: readonly JoueurVisible[];
  readonly journees: readonly JourneeRacontee[];
  /** Ceux à qui les honnêtes se sont le plus fiés, ex æquo compris. */
  readonly lesPlusCrus: readonly JoueurVisible[];
  /** Combien de fois chacun d'eux a été choisi. */
  readonly fois: number;
}

export function nuitEnCours(session: SessionFaussaires): NuitVisible {
  const etape = exigerPhase(session, 'nuit');
  const { joueur } = etape;
  const camp = campDe(session.faussaires, joueur);
  const { telegrammes, confiances } = session.nuits[session.nuits.length - 1];
  const sien = telegrammes.find((telegramme) => telegramme.lecteur === joueur) as Telegramme;
  const autreFaussaire = session.faussaires.find(
    (id) => id !== joueur && !faussairesDemasques(session).includes(id),
  );
  return {
    numero: session.nuits.length,
    joueur: visible(session, joueur),
    temps: etape.temps,
    vu: etape.vu,
    camp,
    complice:
      camp === 'faussaire' && autreFaussaire !== undefined
        ? visible(session, autreFaussaire)
        : null,
    dejaTruque:
      camp === 'faussaire' && autreFaussaire !== undefined
        ? prenomDe(session, confiances[autreFaussaire])
        : null,
    telegramme: { sujet: visible(session, sien.sujet), dit: sien.dit },
    autres: joueursDeConfiance(session, joueur).map((id) => visible(session, id)),
    confirmation:
      etape.temps === 'confirmation'
        ? {
            victime: camp === 'faussaire' ? prenomDe(session, confiances[joueur]) : null,
            complice: prenomDe(session, etape.complice),
          }
        : null,
    dernier: joueur === joueursAuTelephone(session).at(-1),
    derniereNuit: estDerniereNuit(session),
  };
}

export function debatEnCours(session: SessionFaussaires): DebatVisible {
  const etape = exigerPhase(session, 'debat');
  const reveles = joueursReveles(session);
  return {
    numero: session.nuits.length,
    fin: etape.fin,
    premier: visible(session, premierDuJour(session)),
    faux: fauxAnnonces(session.configuration.prenoms.length, session.faussaires, session.nuits),
    bilan: bilan(session.faussaires, reveles),
    reveles: reveles.map((id) => ({
      ...visible(session, id),
      camp: campDe(session.faussaires, id),
    })),
    suite: suiteDuDebat(session),
  };
}

export function designationEnCours(session: SessionFaussaires): DesignationVisible {
  exigerPhase(session, 'designation');
  const premier = premierDuJour(session);
  const demasques = faussairesDemasques(session);
  return {
    numero: session.nuits.length,
    suspects: joueursAAccuser(session).map((id) => visible(session, id)),
    arbitre: visible(session, premier),
    remplacant: visible(
      session,
      prochainNonDemasque(premier + 1, demasques, session.configuration.prenoms.length),
    ),
    demasques: demasques.map((id) => visible(session, id)),
  };
}

/** Celui qui vote ne voit ni les votes des autres ni aucun camp caché. */
export function voteEnCours(session: SessionFaussaires): VoteVisible {
  const { joueur } = exigerPhase(session, 'vote');
  return {
    numero: session.nuits.length,
    votant: visible(session, joueur),
    suspects: suspectsDe(session, joueur).map((id) => visible(session, id)),
    dernier: joueur === joueursAuTelephone(session).at(-1),
  };
}

export function egaliteEnCours(session: SessionFaussaires): EgaliteVisible {
  const { exAequo } = exigerPhase(session, 'egalite');
  const demasques = faussairesDemasques(session);
  return {
    numero: session.nuits.length,
    exAequo: exAequo.map((id) => visible(session, id)),
    voix: voixDe(session.votes)[exAequo[0]],
    arbitre: visible(
      session,
      arbitre(premierDuJour(session), exAequo, demasques, session.configuration.prenoms.length),
    ),
    demasques: demasques.map((id) => visible(session, id)),
  };
}

/** Les voix de chacun, sans dire qui a voté contre qui, ni le camp du joueur désigné. */
export function depouillementEnCours(session: SessionFaussaires): DepouillementVisible {
  const { designe } = exigerPhase(session, 'depouillement');
  return {
    numero: session.nuits.length,
    designe: visible(session, designe),
    decompte: voixDe(session.votes)
      .map((voix, id) => ({ joueur: visible(session, id), voix }))
      .filter(({ voix }) => voix > 0)
      .sort((a, b) => b.voix - a.voix || a.joueur.id - b.joueur.id),
  };
}

export function revelationDuJour(session: SessionFaussaires): RevelationVisible {
  exigerPhase(session, 'revelation');
  const jour = session.jours[session.jours.length - 1];
  return {
    numero: session.nuits.length,
    designe: visible(session, jour.designe),
    camp: campDe(session.faussaires, jour.designe),
    bilan: bilan(session.faussaires, joueursReveles(session)),
    termine: campVainqueur(session) !== null,
  };
}

/** Toute la partie à livre ouvert, une fois finie. */
export function recitDeLaPartie(session: SessionFaussaires): RecitDeLaPartie {
  exigerPhase(session, 'fin');
  const { faussaires, configuration, nuits, jours } = session;
  const joueurs = configuration.prenoms.map((_, id) => visible(session, id));
  const citations = joueurs.map(
    ({ id }) =>
      nuits
        .flatMap((nuit) => nuit.confiances.filter((_, joueur) => !faussaires.includes(joueur)))
        .filter((choix) => choix === id).length,
  );
  const fois = Math.max(...citations);
  /** À 4, la table n'accuse qu'après la dernière nuit : les jours d'avant n'ont pas d'accusation. */
  const joursSansAccusation = nuits.length - jours.length;
  return {
    vainqueur: campVainqueur(session) as Camp,
    faussaires: joueurs.filter(({ id }) => faussaires.includes(id)),
    honnetes: joueurs.filter(({ id }) => !faussaires.includes(id)),
    journees: nuits.map(({ telegrammes }, rang) => {
      const jour: Jour | undefined = jours[rang - joursSansAccusation];
      return {
        numero: rang + 1,
        telegrammes: telegrammes.map(({ lecteur, sujet, dit, truque, par }) => ({
          lecteur: visible(session, lecteur),
          sujet: visible(session, sujet),
          dit,
          truque,
          par: par.map((id) => visible(session, id)),
        })),
        votes: (jour?.votes ?? []).flatMap((suspect, votant) =>
          suspect === null
            ? []
            : [{ votant: visible(session, votant), suspect: visible(session, suspect) }],
        ),
        accusation:
          jour === undefined
            ? null
            : { designe: visible(session, jour.designe), camp: campDe(faussaires, jour.designe) },
      };
    }),
    lesPlusCrus: joueurs.filter(({ id }) => citations[id] === fois),
    fois,
  };
}

/** Qui parle en premier aujourd'hui : chaque jour le voisin du précédent, sauf s'il est démasqué. */
function premierDuJour(session: SessionFaussaires): number {
  return prochainNonDemasque(
    session.premierAParler + session.nuits.length - 1,
    faussairesDemasques(session),
    session.configuration.prenoms.length,
  );
}

function prenomDe(session: SessionFaussaires, id: number | null | undefined): string | null {
  return id === null || id === undefined ? null : session.configuration.prenoms[id];
}

function visible(session: SessionFaussaires, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
