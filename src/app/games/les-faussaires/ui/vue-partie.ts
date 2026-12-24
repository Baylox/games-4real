import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import type { Format } from '../domaine/format';
import type { FauxAnnonces } from '../domaine/nuit';
import type { Camp } from '../domaine/types';
import type { Bilan } from '../domaine/vote';
import {
  debatEnCours,
  depouillementEnCours,
  designationEnCours,
  egaliteEnCours,
  nuitEnCours,
  recitDeLaPartie,
  revelationDuJour,
  voteEnCours,
  type JourneeRacontee,
  type JoueurRevele,
  type JoueurVisible,
} from '../session/lecture';
import { formatDeLaPartie } from '../session/session';
import type { SessionFaussaires, SuiteDuDebat } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;

/**
 * Tout ce que les écrans reçoivent de la session. Avant la fin, jamais un secret d'un autre que celui
 * qui tient le téléphone, et rien ne dit jamais à un joueur que son télégramme est faux.
 */
export type VuePartie =
  | {
      readonly phase: 'lecture';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      readonly vu: boolean;
      readonly camp: Camp;
      /** Le prénom de l'autre faussaire, pour un faussaire, tant qu'il n'est pas démasqué. */
      readonly complice: string | null;
      /** L'honnête que l'autre faussaire a déjà truqué cette nuit, pour le second faussaire. */
      readonly dejaTruque: string | null;
      readonly sujet: string;
      readonly dit: Camp;
      readonly dernier: boolean;
      readonly derniereNuit: boolean;
    }
  | {
      readonly phase: 'confiance';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      readonly autres: readonly JoueurAffiche[];
      readonly dernier: boolean;
    }
  | {
      readonly phase: 'confirmation';
      readonly numero: number;
      readonly joueur: JoueurAffiche;
      readonly vu: boolean;
      /** Pour un faussaire, le prénom de l'honnête qui lira un faux ; `null` pour un honnête. */
      readonly victime: string | null;
      /** Le complice qu'un faussaire a touché : la victime l'a remplacé. */
      readonly complice: string | null;
      readonly dernier: boolean;
      readonly format: Format;
    }
  | {
      readonly phase: 'debat';
      readonly numero: number;
      readonly fin: number;
      readonly premier: JoueurAffiche;
      readonly faux: FauxAnnonces | null;
      readonly bilan: Bilan;
      readonly reveles: readonly AvecTeinte<JoueurRevele>[];
      readonly suite: SuiteDuDebat;
      readonly format: Format;
    }
  | {
      readonly phase: 'designation';
      readonly numero: number;
      readonly suspects: readonly JoueurAffiche[];
      readonly arbitre: string;
      readonly remplacant: string;
      readonly demasques: readonly string[];
    }
  | {
      readonly phase: 'vote';
      readonly numero: number;
      readonly votant: JoueurAffiche;
      readonly suspects: readonly JoueurAffiche[];
      readonly dernier: boolean;
    }
  | {
      readonly phase: 'egalite';
      readonly numero: number;
      readonly exAequo: readonly JoueurAffiche[];
      readonly voix: number;
      readonly arbitre: string;
      readonly demasques: readonly string[];
    }
  | {
      readonly phase: 'depouillement';
      readonly numero: number;
      readonly designe: string;
      readonly decompte: readonly {
        readonly joueur: JoueurAffiche;
        readonly voix: number;
      }[];
    }
  | {
      readonly phase: 'revelation';
      readonly numero: number;
      readonly designe: JoueurAffiche;
      readonly camp: Camp;
      readonly bilan: Bilan;
      readonly termine: boolean;
      readonly format: Format;
    }
  | {
      readonly phase: 'fin';
      readonly vainqueur: Camp;
      readonly faussaires: readonly JoueurAffiche[];
      readonly honnetes: readonly JoueurAffiche[];
      readonly journees: readonly JourneeRacontee[];
      readonly plusCrus: readonly { readonly prenom: string; readonly camp: Camp }[];
      readonly fois: number;
      readonly format: Format;
    };

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionFaussaires, teinteDe: TeinteDuPrenom): VuePartie {
  const avecTeinte = <T extends JoueurVisible>(joueur: T): AvecTeinte<T> => ({
    ...joueur,
    teinte: teinteDe(joueur.prenom),
  });
  const format = formatDeLaPartie(session);
  switch (session.etape.phase) {
    case 'nuit': {
      const {
        numero,
        joueur,
        temps,
        vu,
        camp,
        complice,
        dejaTruque,
        telegramme,
        autres,
        confirmation,
        dernier,
        derniereNuit,
      } = nuitEnCours(session);
      if (confirmation !== null) {
        return {
          phase: 'confirmation',
          numero,
          joueur: avecTeinte(joueur),
          vu,
          ...confirmation,
          dernier,
          format,
        };
      }
      return temps === 'confiance'
        ? {
            phase: 'confiance',
            numero,
            joueur: avecTeinte(joueur),
            autres: autres.map(avecTeinte),
            dernier,
          }
        : {
            phase: 'lecture',
            numero,
            joueur: avecTeinte(joueur),
            vu,
            camp,
            complice: complice?.prenom ?? null,
            dejaTruque,
            sujet: telegramme.sujet.prenom,
            dit: telegramme.dit,
            dernier,
            derniereNuit,
          };
    }
    case 'debat': {
      const debat = debatEnCours(session);
      return {
        phase: 'debat',
        ...debat,
        premier: avecTeinte(debat.premier),
        reveles: debat.reveles.map(avecTeinte),
        format,
      };
    }
    case 'designation': {
      const { numero, suspects, arbitre, remplacant, demasques } = designationEnCours(session);
      return {
        phase: 'designation',
        numero,
        suspects: suspects.map(avecTeinte),
        arbitre: arbitre.prenom,
        remplacant: remplacant.prenom,
        demasques: demasques.map(({ prenom }) => prenom),
      };
    }
    case 'vote': {
      const vote = voteEnCours(session);
      return {
        phase: 'vote',
        ...vote,
        votant: avecTeinte(vote.votant),
        suspects: vote.suspects.map(avecTeinte),
      };
    }
    case 'egalite': {
      const { numero, exAequo, voix, arbitre, demasques } = egaliteEnCours(session);
      return {
        phase: 'egalite',
        numero,
        exAequo: exAequo.map(avecTeinte),
        voix,
        arbitre: arbitre.prenom,
        demasques: demasques.map(({ prenom }) => prenom),
      };
    }
    case 'depouillement': {
      const { numero, designe, decompte } = depouillementEnCours(session);
      return {
        phase: 'depouillement',
        numero,
        designe: designe.prenom,
        decompte: decompte.map(({ joueur, voix }) => ({ joueur: avecTeinte(joueur), voix })),
      };
    }
    case 'revelation': {
      const revelation = revelationDuJour(session);
      return {
        phase: 'revelation',
        ...revelation,
        designe: avecTeinte(revelation.designe),
        format,
      };
    }
    case 'fin': {
      const { vainqueur, faussaires, honnetes, journees, lesPlusCrus, fois } =
        recitDeLaPartie(session);
      return {
        phase: 'fin',
        vainqueur,
        faussaires: faussaires.map(avecTeinte),
        honnetes: honnetes.map(avecTeinte),
        journees,
        plusCrus: lesPlusCrus.map(({ id, prenom }) => ({
          prenom,
          camp: faussaires.some((joueur) => joueur.id === id) ? 'faussaire' : 'honnete',
        })),
        fois,
        format,
      };
    }
  }
}
