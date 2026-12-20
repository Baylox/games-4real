import type { IdContrainte } from '../domaine/contraintes';
import { reponseJuste } from '../domaine/devinette';
import { calculerPoints } from '../domaine/points';
import type { Joueur, Role, Vainqueur } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { suiteApresRevelation, type SuiteRevelation } from './session';
import type { SessionIntrus } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

export interface JoueurADistribuer extends JoueurVisible {
  readonly mot: string | null;
  /** Seul rôle connu de son propriétaire : faux pour tous les autres joueurs. */
  readonly dindon: boolean;
  /** Avec la variante « L'intrus le sait », vrai pour chaque intrus, qui ne lit que son propre rôle. */
  readonly intrus: boolean;
  /** Prénom de son inséparable, que lui seul lit sous son mot : `null` pour tous les autres joueurs. */
  readonly inseparable: string | null;
  readonly motVu: boolean;
  readonly dernier: boolean;
}

/** L'inséparable sorti avec le joueur que le vote a éliminé. */
export interface InseparableRevele extends JoueurVisible {
  readonly role: Role;
}

export interface JoueurRevele extends JoueurVisible {
  readonly role: Role;
  /** `null` quand le joueur éliminé n'avait pas d'inséparable. */
  readonly inseparable: InseparableRevele | null;
  readonly suite: SuiteRevelation;
}

export interface DevinetteEnCours extends JoueurVisible {
  readonly motCivil: string;
  /** Rôle de celui qui devine : il décide de qui gagne si le mot est trouvé. */
  readonly role: 'intrus' | 'sans-mot';
  /** La réponse proposée et son verdict, ou `null` tant que rien n'a été proposé. */
  readonly verdict: VerdictDevinette | null;
}

export interface VerdictDevinette {
  readonly reponse: string;
  readonly juste: boolean;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly role: Role;
  readonly elimine: boolean;
  /** Vrai pour les deux joueurs liés de la partie. */
  readonly inseparable: boolean;
  readonly points: number;
}

export interface ResultatPartie {
  readonly vainqueur: Vainqueur;
  readonly motCivil: string;
  readonly motIntrus: string;
  readonly nombreIntrus: number;
  readonly joueurs: readonly ResultatJoueur[];
}

/** Seul accès à un mot pendant la partie : celui du joueur qui tient le téléphone. */
export function joueurADistribuer(session: SessionIntrus): JoueurADistribuer {
  const etape = exigerPhase(session, 'distribution');
  const joueur = session.partie.joueurs[etape.joueur];
  return {
    id: joueur.id,
    prenom: joueur.prenom,
    mot: joueur.mot,
    dindon: joueur.role === 'dindon',
    intrus: session.configuration.intrusLeSait === true && joueur.role === 'intrus',
    inseparable: inseparableDe(session, joueur)?.prenom ?? null,
    motVu: etape.motVu,
    dernier: etape.joueur === session.partie.joueurs.length - 1,
  };
}

export function ordreDuTour(session: SessionIntrus): JoueurVisible[] {
  const etape = exigerPhase(session, 'indices');
  return etape.ordre.map((id) => visible(session.partie.joueurs[id]));
}

/** Contrainte que les indices du tour doivent respecter, `null` sans la variante. */
export function contrainteDuTour(session: SessionIntrus): IdContrainte | null {
  exigerPhase(session, 'indices');
  return session.contraintes?.at(-1) ?? null;
}

/** Heure de fin de la discussion avant le vote, en millisecondes, `null` sans la variante. */
export function finDeLaDiscussion(session: SessionIntrus): number | null {
  return exigerPhase(session, 'vote').finDiscussion ?? null;
}

export function joueursEnJeu(session: SessionIntrus): JoueurVisible[] {
  return session.partie.joueurs.filter((joueur) => !joueur.elimine).map(visible);
}

export function joueurRevele(session: SessionIntrus): JoueurRevele {
  const etape = exigerPhase(session, 'revelation');
  const joueur = session.partie.joueurs[etape.joueur];
  const inseparable = inseparableDe(session, joueur);
  return {
    ...visible(joueur),
    role: joueur.role,
    inseparable: inseparable === null ? null : { ...visible(inseparable), role: inseparable.role },
    suite: suiteApresRevelation(session.partie),
  };
}

export function devinetteEnCours(session: SessionIntrus): DevinetteEnCours {
  const etape = exigerPhase(session, 'devinette');
  const joueur = session.partie.joueurs[etape.joueur];
  return {
    ...visible(joueur),
    motCivil: session.partie.paire.motCivil,
    role: joueur.role === 'intrus' ? 'intrus' : 'sans-mot',
    verdict:
      etape.reponse === undefined
        ? null
        : {
            reponse: etape.reponse,
            juste: reponseJuste(etape.reponse, session.partie.paire.motCivil),
          },
  };
}

export function resultatDeLaPartie(session: SessionIntrus): ResultatPartie {
  exigerPhase(session, 'fin');
  const { partie } = session;
  if (partie.vainqueur === null) {
    throw new ErreurSession('SESSION_INVALIDE', 'partie finie sans vainqueur');
  }
  const points = calculerPoints(partie);
  return {
    vainqueur: partie.vainqueur,
    motCivil: partie.paire.motCivil,
    motIntrus: partie.paire.motIntrus,
    nombreIntrus: session.configuration.nombreIntrus,
    joueurs: partie.joueurs.map((joueur) => ({
      ...visible(joueur),
      role: joueur.role,
      elimine: joueur.elimine,
      inseparable: joueur.inseparable !== undefined,
      points: points.find((ligne) => ligne.joueur === joueur.id)?.points ?? 0,
    })),
  };
}

function inseparableDe(session: SessionIntrus, joueur: Joueur): Joueur | null {
  return joueur.inseparable === undefined ? null : session.partie.joueurs[joueur.inseparable];
}

function visible(joueur: Joueur): JoueurVisible {
  return { id: joueur.id, prenom: joueur.prenom };
}
