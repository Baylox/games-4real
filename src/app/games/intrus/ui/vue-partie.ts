import type { Teinte, TeinteDuPrenom } from '../../../shared/ui/teintes';
import {
  chronoALancer,
  contrainteDuTour,
  devinetteEnCours,
  etatDuVoteSecret,
  finDeLaDiscussion,
  joueurADistribuer,
  joueurRevele,
  joueursEnJeu,
  ordreDuTour,
  paroleEnCours,
  resultatDeLaPartie,
  type DevinetteEnCours,
  type EnqueteVisible,
  type EtatVoteSecret,
  type JoueurADistribuer,
  type JoueurRevele,
  type JoueurVisible,
  type ParoleEnCours,
  type ResultatJoueur,
  type ResultatPartie,
} from '../session/lecture';
import type { Role } from '../domaine/types';
import { texteContrainte, type RolesEnJeu } from './libelles';
import type { SessionIntrus } from '../session/types';

export type AvecTeinte<T> = T & { readonly teinte: Teinte };

export type JoueurAffiche = AvecTeinte<JoueurVisible>;

export type ResultatJoueurAffiche = AvecTeinte<ResultatJoueur>;

export interface ResultatAffiche extends Omit<ResultatPartie, 'joueurs'> {
  /** Intrus d'abord, puis le joueur sans mot, le dindon et les civils, chacun dans l'ordre de la table. */
  readonly joueurs: readonly ResultatJoueurAffiche[];
  readonly intrus: readonly ResultatJoueurAffiche[];
  readonly sansMot: ResultatJoueurAffiche | null;
  readonly dindon: ResultatJoueurAffiche | null;
  /** Les deux joueurs liés, dans l'ordre de la table, ou aucun. */
  readonly inseparables: readonly ResultatJoueurAffiche[];
  /** L'enquêteur, ou `null` sans l'option. */
  readonly enqueteur: ResultatJoueurAffiche | null;
}

export interface ParoleAffichee extends Omit<ParoleEnCours, 'joueur' | 'suivant'> {
  readonly joueur: JoueurAffiche;
  readonly suivant: JoueurAffiche | null;
}

/** L'enquête lue par l'enquêteur sur son bulletin, chaque joueur nommé habillé de sa teinte. */
export type EnqueteAffichee =
  | { readonly etat: 'possible'; readonly joueurs: readonly JoueurAffiche[] }
  | { readonly etat: 'faite'; readonly cible: JoueurAffiche; readonly aLeMotDesCivils: boolean };

/** Le vote secret, chaque joueur nommé habillé de sa teinte. */
export type EtatVoteSecretAffiche =
  | { readonly etape: 'discussion' }
  | (Omit<Extract<EtatVoteSecret, { etape: 'passage' }>, 'votant'> & {
      readonly votant: JoueurAffiche;
    })
  | (Omit<Extract<EtatVoteSecret, { etape: 'bulletin' }>, 'votant' | 'candidats' | 'enquete'> & {
      readonly votant: JoueurAffiche;
      readonly candidats: readonly JoueurAffiche[];
      readonly enquete: EnqueteAffichee | null;
    })
  | {
      readonly etape: 'depouillement';
      readonly decompte: readonly { readonly joueur: JoueurAffiche; readonly voix: number }[];
      readonly designe: JoueurAffiche | null;
      readonly exAequo: readonly JoueurAffiche[];
    };

const ORDRE_DES_ROLES: Readonly<Record<Role, number>> = {
  intrus: 0,
  'sans-mot': 1,
  dindon: 2,
  civil: 3,
};

export type VuePartie =
  | { readonly phase: 'distribution'; readonly joueur: AvecTeinte<JoueurADistribuer> }
  | {
      readonly phase: 'indices';
      readonly tour: number;
      readonly ordre: readonly JoueurAffiche[];
      /** Rôles à rappeler à la table, au premier tour seulement. */
      readonly rappel: RolesEnJeu | null;
      /** Consigne de la contrainte du tour, `null` sans la variante. */
      readonly contrainte: string | null;
      /** Indices chronométrés : qui parle et depuis quand, `null` sans la variante. */
      readonly parole: ParoleAffichee | null;
      /** Indices chronométrés : la table lit l'écran, le chrono du premier joueur reste à lancer. */
      readonly chronoALancer: boolean;
    }
  | {
      readonly phase: 'vote';
      readonly tour: number;
      readonly joueurs: readonly JoueurAffiche[];
      /** Heure de fin du minuteur de discussion, en millisecondes, `null` sans la variante. */
      readonly finDiscussion: number | null;
      /** Le vote secret, `null` sans la variante : le vote se fait alors à main levée. */
      readonly secret: EtatVoteSecretAffiche | null;
    }
  | { readonly phase: 'revelation'; readonly joueur: AvecTeinte<JoueurRevele> }
  | { readonly phase: 'devinette'; readonly devinette: AvecTeinte<DevinetteEnCours> }
  | { readonly phase: 'fin'; readonly resultat: ResultatAffiche };

/**
 * Ce que montre l'écran de la partie. `teinteDe` donne la teinte d'un joueur d'après son prénom :
 * la vue la reçoit sans savoir où les couleurs des joueurs sont gardées.
 */
export function vueDeLaPartie(session: SessionIntrus, teinteDe: TeinteDuPrenom): VuePartie {
  const avecTeinte = habiller(teinteDe);
  switch (session.etape.phase) {
    case 'distribution':
      return { phase: 'distribution', joueur: avecTeinte(joueurADistribuer(session)) };
    case 'indices':
      return {
        phase: 'indices',
        tour: session.tour,
        ordre: ordreDuTour(session).map(avecTeinte),
        rappel: session.tour === 1 ? rolesEnJeu(session) : null,
        contrainte: consigneDuTour(session),
        parole: paroleAffichee(paroleEnCours(session), avecTeinte),
        chronoALancer: chronoALancer(session),
      };
    case 'vote':
      return {
        phase: 'vote',
        tour: session.tour,
        joueurs: joueursEnJeu(session).map(avecTeinte),
        finDiscussion: finDeLaDiscussion(session),
        secret: voteSecretAffiche(etatDuVoteSecret(session), avecTeinte),
      };
    case 'revelation':
      return { phase: 'revelation', joueur: avecTeinte(joueurRevele(session)) };
    case 'devinette':
      return { phase: 'devinette', devinette: avecTeinte(devinetteEnCours(session)) };
    case 'fin':
      return { phase: 'fin', resultat: resultatAffiche(resultatDeLaPartie(session), avecTeinte) };
  }
}

function paroleAffichee(
  parole: ParoleEnCours | null,
  avecTeinte: <T extends JoueurVisible>(joueur: T) => AvecTeinte<T>,
): ParoleAffichee | null {
  return parole === null
    ? null
    : {
        ...parole,
        joueur: avecTeinte(parole.joueur),
        suivant: parole.suivant === null ? null : avecTeinte(parole.suivant),
      };
}

function enqueteAffichee(
  enquete: EnqueteVisible | null,
  avecTeinte: <T extends JoueurVisible>(joueur: T) => AvecTeinte<T>,
): EnqueteAffichee | null {
  switch (enquete?.etat) {
    case undefined:
      return null;
    case 'possible':
      return { etat: 'possible', joueurs: enquete.joueurs.map(avecTeinte) };
    case 'faite':
      return { ...enquete, cible: avecTeinte(enquete.cible) };
  }
}

function voteSecretAffiche(
  etat: EtatVoteSecret | null,
  avecTeinte: <T extends JoueurVisible>(joueur: T) => AvecTeinte<T>,
): EtatVoteSecretAffiche | null {
  switch (etat?.etape) {
    case undefined:
      return null;
    case 'discussion':
      return etat;
    case 'passage':
      return { ...etat, votant: avecTeinte(etat.votant) };
    case 'bulletin':
      return {
        ...etat,
        votant: avecTeinte(etat.votant),
        candidats: etat.candidats.map(avecTeinte),
        enquete: enqueteAffichee(etat.enquete, avecTeinte),
      };
    case 'depouillement':
      return {
        ...etat,
        decompte: etat.decompte.map((ligne) => ({ ...ligne, joueur: avecTeinte(ligne.joueur) })),
        designe: etat.designe === null ? null : avecTeinte(etat.designe),
        exAequo: etat.exAequo.map(avecTeinte),
      };
  }
}

function consigneDuTour(session: SessionIntrus): string | null {
  const contrainte = contrainteDuTour(session);
  return contrainte === null ? null : texteContrainte(contrainte);
}

function rolesEnJeu({ configuration }: SessionIntrus): RolesEnJeu {
  return {
    nombreIntrus: configuration.nombreIntrus,
    joueurSansMot: configuration.joueurSansMot === true,
    dindon: configuration.dindon === true,
    inseparables: configuration.inseparables === true,
    enqueteur: configuration.enqueteur === true,
    intrusLeSait: configuration.intrusLeSait === true,
    minuteurDiscussion: configuration.minuteurDiscussion ?? null,
    voteSecret: configuration.voteSecret === true,
    indicesChronometres: configuration.indicesChronometres === true,
  };
}

function resultatAffiche(
  resultat: ResultatPartie,
  avecTeinte: <T extends JoueurVisible>(joueur: T) => AvecTeinte<T>,
): ResultatAffiche {
  const joueurs = resultat.joueurs
    .map(avecTeinte)
    .sort((a, b) => ORDRE_DES_ROLES[a.role] - ORDRE_DES_ROLES[b.role] || a.id - b.id);
  return {
    ...resultat,
    joueurs,
    intrus: joueurs.filter((joueur) => joueur.role === 'intrus'),
    sansMot: joueurs.find((joueur) => joueur.role === 'sans-mot') ?? null,
    dindon: joueurs.find((joueur) => joueur.role === 'dindon') ?? null,
    inseparables: joueurs.filter((joueur) => joueur.inseparable),
    enqueteur: joueurs.find((joueur) => joueur.enqueteur) ?? null,
  };
}

/** Habille un joueur de la teinte de son prénom, celle qu'il a sur tous les écrans. */
function habiller(teinteDe: TeinteDuPrenom) {
  return <T extends JoueurVisible>(joueur: T): AvecTeinte<T> => ({
    ...joueur,
    teinte: teinteDe(joueur.prenom),
  });
}
