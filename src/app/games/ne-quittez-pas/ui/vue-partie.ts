import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import { partageDeLaNuit } from '../domaine/partage';
import type { Camp, Paire, Raison, Tuyau } from '../domaine/types';
import { issueDuCompte, verdict } from '../domaine/verdict';
import { ontDecroche, pairesRacontees, peuventDecrocher } from '../session/session';
import { ECRAN_DU_TUYAU, type Appel, type SessionNuit, type Tour } from '../session/types';
import { aideDuRecit, questionsApresLAppel, verdictDuRecit } from './libelles';

/** Un prénom ne va jamais sans sa couleur. */
export interface JoueurAffiche {
  readonly id: number;
  readonly prenom: string;
  readonly teinte: Teinte;
}

export interface TuyauAffiche {
  readonly un: JoueurAffiche;
  readonly deux: JoueurAffiche;
  readonly memeCamp: boolean;
}

/** Ce que la table a entendu : les récits de chacun, et le répondeur à 7 et 8. */
export interface RecitsAffiches {
  readonly recits: readonly { readonly joueur: JoueurAffiche; readonly recit: TuyauAffiche }[];
  readonly repondeur: TuyauAffiche | null;
}

/** Un appel à livre ouvert, une fois la nuit finie. */
export interface AppelRaconte {
  readonly joueur: JoueurAffiche;
  readonly questions: readonly string[];
  readonly jeu: string;
  readonly tuyau: TuyauAffiche;
  readonly recit: TuyauAffiche;
  readonly jugement: string;
  readonly vole: boolean;
}

/** Ce que lit celui qui tient le téléphone : les mêmes écrans dans les deux camps. */
export type ContenuDeLAppel =
  | { readonly genre: 'question'; readonly texte: string; readonly jeu: string | null }
  | { readonly genre: 'tuyau'; readonly message: TuyauAffiche }
  | { readonly genre: 'raccrocher'; readonly message: TuyauAffiche; readonly aide: string };

interface CarteAffichee {
  readonly joueur: JoueurAffiche;
  readonly voleur: boolean;
  /** Les autres voleurs, pour un voleur seulement. */
  readonly complices: readonly JoueurAffiche[];
  readonly nombreDeVoleurs: number;
}

export interface FinAffichee {
  readonly phase: 'fin';
  readonly vainqueur: Camp;
  /** Tout le camp vainqueur, dans l'ordre de la tablée. */
  readonly gagnants: readonly JoueurAffiche[];
  readonly raison: Raison;
  readonly vols: number;
  readonly voleurs: readonly JoueurAffiche[];
  readonly accuses: readonly JoueurAffiche[] | null;
  readonly appels: readonly AppelRaconte[];
}

/**
 * Tout ce que les écrans reçoivent de la session. Avant que la nuit soit rejouée, aucun camp n'y
 * figure, sauf pour celui qui tient le téléphone : sur sa carte, et dans l'aide avant de raccrocher.
 */
export type VuePartie =
  | (CarteAffichee & {
      readonly phase: 'cartes';
      readonly vu: boolean;
      readonly dernier: boolean;
    })
  | (CarteAffichee & { readonly phase: 'relecture' })
  | { readonly phase: 'choix-relecture'; readonly joueurs: readonly JoueurAffiche[] }
  | { readonly phase: 'annonce'; readonly nombre: number; readonly total: number }
  | {
      readonly phase: 'sonnerie';
      readonly joueur: JoueurAffiche;
      readonly tirage: boolean;
      readonly numero: number;
      readonly total: number;
    }
  | {
      readonly phase: 'appel';
      readonly joueur: JoueurAffiche;
      readonly numero: number;
      readonly ecran: number;
      readonly contenu: ContenuDeLAppel;
    }
  | {
      readonly phase: 'recit';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      readonly autres: readonly JoueurAffiche[];
      /** Les paires déjà racontées : personne ne les redit. */
      readonly racontees: readonly Paire[];
    }
  | { readonly phase: 'repondeur'; readonly message: TuyauAffiche }
  | (RecitsAffiches & {
      readonly phase: 'debat';
      readonly numero: number;
      readonly total: number;
      readonly candidats: readonly JoueurAffiche[];
      /** Celui qui vient de raccrocher : la table lui pose une question, proposée ou inventée. */
      readonly interroge: JoueurAffiche;
      readonly questions: readonly string[];
    })
  | {
      readonly phase: 'designation';
      readonly candidats: readonly JoueurAffiche[];
      /** Celui qui vient de raccrocher : il choisit en cas d'égalité. */
      readonly arbitre: JoueurAffiche;
    }
  | { readonly phase: 'aube' }
  | {
      readonly phase: 'compte';
      readonly vols: number;
      readonly decide: boolean;
      readonly candidats: readonly JoueurAffiche[];
    }
  | (RecitsAffiches & {
      readonly phase: 'accusation';
      readonly tour: Tour;
      readonly vols: number;
      readonly candidats: readonly JoueurAffiche[];
    })
  | {
      readonly phase: 'accuses';
      readonly tour: Tour;
      readonly vols: number;
      readonly candidats: readonly JoueurAffiche[];
    }
  | {
      readonly phase: 'nuit';
      readonly numero: number;
      readonly total: number;
      readonly appel: AppelRaconte;
    }
  | FinAffichee;

/** Le cinquième client, à 4 joueurs. */
export const LE_DORMEUR = 'Le dormeur';

/** Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom. */
export function vueDeLaPartie(session: SessionNuit, teinteDe: TeinteDuPrenom): VuePartie {
  const { etape, configuration, voleurs, appels, fiches } = session;
  const { prenoms } = configuration;
  const { sieges } = partageDeLaNuit(prenoms.length);
  const total = fiches.length;
  const voir = (id: number): JoueurAffiche => {
    const prenom = prenoms[id] ?? LE_DORMEUR;
    return { id, prenom, teinte: teinteDe(prenom) };
  };
  const afficher = ({ paire, memeCamp }: Tuyau): TuyauAffiche => ({
    un: voir(paire[0]),
    deux: voir(paire[1]),
    memeCamp,
  });
  const carte = (id: number): CarteAffichee => {
    const voleur = voleurs.includes(id);
    return {
      joueur: voir(id),
      voleur,
      complices: voleur ? voleurs.filter((autre) => autre !== id).map(voir) : [],
      nombreDeVoleurs: voleurs.length,
    };
  };
  const entendu = (): RecitsAffiches => ({
    recits: appels.flatMap(({ joueur, recit }) =>
      recit === null ? [] : [{ joueur: voir(joueur), recit: afficher(recit) }],
    ),
    repondeur: session.repondeur === null ? null : afficher(session.repondeur),
  });
  const raconter = (appel: Appel, rang: number): AppelRaconte => {
    const recit = appel.recit ?? appel.tuyau;
    const vole = voleurs.includes(appel.joueur);
    return {
      joueur: voir(appel.joueur),
      questions: fiches[rang].questions,
      jeu: fiches[rang].jeu.texte,
      tuyau: afficher(appel.tuyau),
      recit: afficher(recit),
      jugement: verdictDuRecit(appel.tuyau, recit, vole),
      vole,
    };
  };
  const { vols, decide } = issueDuCompte(voleurs, ontDecroche(session));
  const accusables = ontDecroche(session).map(voir);

  switch (etape.phase) {
    case 'cartes':
      return {
        phase: 'cartes',
        ...carte(etape.joueur),
        vu: etape.vu,
        dernier: etape.joueur === prenoms.length - 1,
      };
    case 'annonce':
      return { phase: 'annonce', nombre: prenoms.length, total };
    case 'relecture':
      return etape.joueur === null
        ? { phase: 'choix-relecture', joueurs: prenoms.map((_, id) => voir(id)) }
        : { phase: 'relecture', ...carte(etape.joueur) };
    case 'sonnerie':
      return {
        phase: 'sonnerie',
        joueur: voir(etape.joueur),
        tirage: etape.tirage,
        numero: appels.length + 1,
        total,
      };
    case 'appel': {
      const rang = appels.length - 1;
      return {
        phase: 'appel',
        joueur: voir(appels[rang].joueur),
        numero: rang + 1,
        ecran: etape.ecran,
        contenu: contenuDeLAppel(session, etape.ecran, afficher(appels[rang].tuyau)),
      };
    }
    case 'recit': {
      const { joueur } = appels[appels.length - 1];
      return {
        phase: 'recit',
        numero: appels.length,
        joueur: voir(joueur),
        autres: Array.from({ length: sieges }, (_, id) => id)
          .filter((id) => id !== joueur)
          .map(voir),
        racontees: pairesRacontees(session),
      };
    }
    case 'repondeur':
      return { phase: 'repondeur', message: afficher(session.repondeur as Tuyau) };
    case 'debat':
      return {
        phase: 'debat',
        numero: appels.length + 1,
        total,
        candidats: peuventDecrocher(session).map(voir),
        interroge: voir(appels[appels.length - 1].joueur),
        questions: questionsApresLAppel(appels.length),
        ...entendu(),
      };
    case 'designation':
      return {
        phase: 'designation',
        candidats: peuventDecrocher(session).map(voir),
        arbitre: voir(appels[appels.length - 1].joueur),
      };
    case 'aube':
      return { phase: 'aube' };
    case 'compte':
      return { phase: 'compte', vols, decide, candidats: accusables };
    case 'accusation':
      return { phase: 'accusation', tour: etape.tour, vols, candidats: accusables, ...entendu() };
    case 'accuses':
      return {
        phase: 'accuses',
        tour: etape.tour,
        vols,
        candidats: accusables,
      };
    case 'nuit':
      return {
        phase: 'nuit',
        numero: etape.appel + 1,
        total,
        appel: raconter(appels[etape.appel], etape.appel),
      };
    case 'fin': {
      const issue = verdict(voleurs, ontDecroche(session), session.accuses);
      return {
        phase: 'fin',
        ...issue,
        gagnants: prenoms
          .map((_, id) => id)
          .filter((id) => voleurs.includes(id) === (issue.vainqueur === 'voleurs'))
          .map(voir),
        vols,
        voleurs: voleurs.map(voir),
        accuses: Array.isArray(session.accuses) ? session.accuses.map(voir) : null,
        appels: appels.map(raconter),
      };
    }
  }
}

function contenuDeLAppel(
  session: SessionNuit,
  ecran: number,
  message: TuyauAffiche,
): ContenuDeLAppel {
  const rang = session.appels.length - 1;
  const { questions, jeu } = session.fiches[rang];
  if (ecran < ECRAN_DU_TUYAU) {
    return {
      genre: 'question',
      texte: questions[ecran],
      jeu: jeu.question === ecran ? jeu.texte : null,
    };
  }
  if (ecran === ECRAN_DU_TUYAU) {
    return { genre: 'tuyau', message };
  }
  return ecran === ECRAN_DU_TUYAU + 1
    ? { genre: 'question', texte: questions[2], jeu: null }
    : {
        genre: 'raccrocher',
        message,
        aide: aideDuRecit(session.voleurs.includes(session.appels[rang].joueur)),
      };
}
