import { tirerContrainte } from '../domaine/contraintes';
import { resoudreDevinette } from '../domaine/devinette';
import { eliminerJoueur } from '../domaine/elimination';
import { finDeDiscussion } from '../domaine/minuteur';
import { ordreDeParole } from '../domaine/ordre-de-parole';
import { creerPartie } from '../domaine/partie';
import { historiqueApresTirage } from '../domaine/tirage';
import type {
  Alea,
  Configuration,
  DonneesPaires,
  Horloge,
  IdentifiantPaire,
  Partie,
} from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type EtapeDe, type SessionIntrus } from './types';

export type SuiteRevelation = 'devinette' | 'fin' | 'tour-suivant';

/** Délai, en millisecondes, pendant lequel un toucher sur un écran qui vient d'arriver est pris pour une maladresse. */
export const DELAI_ENTRE_DEUX_TOUCHERS = 500;

/** Retient l'instant où l'écran de la session apparaît. */
export function arriverSurLEcran(session: SessionIntrus, horloge: Horloge): SessionIntrus {
  return { ...session, arriveeEcran: horloge() };
}

/** Applique une transition et, si l'écran change, retient l'instant d'arrivée du nouvel écran. */
export function changerDEcran(
  session: SessionIntrus,
  transition: (session: SessionIntrus) => SessionIntrus,
  horloge: Horloge,
): SessionIntrus {
  const suivante = transition(session);
  return suivante === session ? session : arriverSurLEcran(suivante, horloge);
}

/**
 * Un geste du pouce (« Joueur suivant », « Passer aux indices », « Passer au vote », « Continuer »,
 * la fin de la devinette) est ignoré s'il arrive moins de 500 ms après l'apparition de l'écran :
 * ces boutons se succèdent au même endroit, et un double toucher ne doit pas sauter l'écran des
 * indices. Sans instant d'arrivée (session d'une version précédente), ou si l'horloge a reculé,
 * rien n'est bloqué.
 */
export function toucherDuPouce(
  session: SessionIntrus,
  transition: (session: SessionIntrus) => SessionIntrus,
  horloge: Horloge,
): SessionIntrus {
  return toucherTropTot(session, horloge) ? session : changerDEcran(session, transition, horloge);
}

/**
 * Vrai si un toucher arrive moins de 500 ms après l'apparition de l'écran : c'est le second toucher
 * d'un double toucher. Sert aussi aux gestes qui ne changent pas la session, comme « Retour à
 * l’accueil ».
 */
export function toucherTropTot(session: SessionIntrus, horloge: Horloge): boolean {
  const { arriveeEcran } = session;
  if (arriveeEcran === undefined) {
    return false;
  }
  const ecart = horloge() - arriveeEcran;
  return ecart >= 0 && ecart < DELAI_ENTRE_DEUX_TOUCHERS;
}

export function demarrerSession(
  configuration: Configuration,
  donnees: DonneesPaires,
  pairesJouees: readonly IdentifiantPaire[],
  alea: Alea,
): SessionIntrus {
  const partie = creerPartie(configuration, donnees, pairesJouees, alea);
  return {
    version: VERSION_SESSION,
    configuration: {
      ...configuration,
      prenoms: [...configuration.prenoms],
      categories: [...configuration.categories],
    },
    partie,
    pairesJouees: historiqueApresTirage(
      donnees,
      configuration.categories,
      pairesJouees,
      partie.paire.identifiant,
    ),
    tour: 1,
    etape: { phase: 'distribution', joueur: 0, motVu: false },
  };
}

export function voirMot(session: SessionIntrus): SessionIntrus {
  const etape = exigerPhase(session, 'distribution');
  return etape.motVu ? session : { ...session, etape: { ...etape, motVu: true } };
}

export function passerAuJoueurSuivant(session: SessionIntrus, alea: Alea): SessionIntrus {
  const etape = exigerPhase(session, 'distribution');
  if (!etape.motVu) {
    throw new ErreurSession('MOT_NON_VU');
  }
  const suivant = etape.joueur + 1;
  if (suivant < session.partie.joueurs.length) {
    return { ...session, etape: { phase: 'distribution', joueur: suivant, motVu: false } };
  }
  return commencerTour(session, session.tour, alea);
}

/** Avec le minuteur de discussion, l'heure de fin part de l'heure donnée par l'horloge. */
export function passerAuVote(session: SessionIntrus, horloge: Horloge): SessionIntrus {
  const { ordre, parole } = exigerPhase(session, 'indices');
  const chronometres = session.configuration.indicesChronometres === true;
  if (chronometres && (parole === undefined || parole < ordre.length - 1)) {
    throw new ErreurSession('PAROLE_INCORRECTE', 'tout le monde n’a pas encore eu la parole');
  }
  const duree = session.configuration.minuteurDiscussion;
  return duree === undefined
    ? { ...session, etape: { phase: 'vote' } }
    : { ...session, etape: { phase: 'vote', finDiscussion: finDeDiscussion(duree, horloge) } };
}

/**
 * Indices chronométrés : la table a lu l'écran (ordre, rappel, contrainte), le chrono du premier
 * joueur part. Personne n'a rien à lire contre la montre.
 */
export function lancerLeChrono(session: SessionIntrus): SessionIntrus {
  const etape = exigerPhase(session, 'indices');
  if (session.configuration.indicesChronometres !== true || etape.parole !== undefined) {
    throw new ErreurSession('PAROLE_INCORRECTE', 'le chrono est déjà lancé, ou n’existe pas');
  }
  return { ...session, etape: { ...etape, parole: 0 } };
}

/**
 * Indices chronométrés : celui qui parle a donné son indice, la parole passe au suivant et son
 * chrono part du toucher, qui fait arriver un nouvel écran. Le dernier passe au vote.
 */
export function passerLaParole(session: SessionIntrus): SessionIntrus {
  const etape = exigerPhase(session, 'indices');
  const { ordre, parole } = etape;
  if (parole === undefined || parole >= ordre.length - 1) {
    throw new ErreurSession('PAROLE_INCORRECTE', 'personne à qui passer la parole');
  }
  return { ...session, etape: { ...etape, parole: parole + 1 } };
}

/** Le vote à main levée : la table désigne l'éliminé. Avec le vote secret, c'est le dépouillement qui le désigne. */
export function eliminer(session: SessionIntrus, idJoueur: number): SessionIntrus {
  exigerPhase(session, 'vote');
  if (session.configuration.voteSecret === true) {
    throw new ErreurSession('VOTE_INCORRECT', 'le vote est secret');
  }
  return eliminerApresVote(session, idJoueur);
}

/** Élimine le joueur désigné et révèle son rôle, quelle que soit la façon de voter. */
export function eliminerApresVote(session: SessionIntrus, idJoueur: number): SessionIntrus {
  exigerPhase(session, 'vote');
  const partie = eliminerJoueur(session.partie, idJoueur);
  return { ...session, partie, etape: { phase: 'revelation', joueur: idJoueur } };
}

export function suiteApresRevelation(partie: Partie): SuiteRevelation {
  switch (partie.statut) {
    case 'attente-devinette':
      return 'devinette';
    case 'terminee':
      return 'fin';
    case 'en-cours':
      return 'tour-suivant';
  }
}

export function continuerApresRevelation(session: SessionIntrus, alea: Alea): SessionIntrus {
  const etape = exigerPhase(session, 'revelation');
  switch (suiteApresRevelation(session.partie)) {
    case 'devinette':
      return { ...session, etape: { phase: 'devinette', joueur: etape.joueur } };
    case 'fin':
      return { ...session, etape: { phase: 'fin' } };
    case 'tour-suivant':
      return commencerTour(session, session.tour + 1, alea);
  }
}

/** Vrai quand l'éliminé a dit son mot : le téléphone peut montrer celui des civils. */
export function reponseDonnee(etape: EtapeDe<'devinette'>): boolean {
  return etape.reponseDite === true || etape.reponse !== undefined;
}

/**
 * L'éliminé a dit son mot à voix haute. Le retenir dans la session interdit un second essai, même
 * en rechargeant la page.
 */
export function direLaReponse(session: SessionIntrus): SessionIntrus {
  const etape = exigerPhase(session, 'devinette');
  return reponseDonnee(etape) ? session : { ...session, etape: { ...etape, reponseDite: true } };
}

/** « C’est ça » ou « Ce n’est pas ça », une fois le mot des civils comparé à celui qui a été dit. */
export function trancherDevinette(
  session: SessionIntrus,
  motTrouve: boolean,
  alea: Alea,
): SessionIntrus {
  if (!reponseDonnee(exigerPhase(session, 'devinette'))) {
    throw new ErreurSession('REPONSE_MANQUANTE');
  }
  const partie = resoudreDevinette(session.partie, motTrouve);
  return partie.statut === 'terminee'
    ? { ...session, partie, etape: { phase: 'fin' } }
    : commencerTour({ ...session, partie }, session.tour + 1, alea);
}

export function rejouer(session: SessionIntrus, donnees: DonneesPaires, alea: Alea): SessionIntrus {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, donnees, session.pairesJouees, alea);
}

function commencerTour(session: SessionIntrus, tour: number, alea: Alea): SessionIntrus {
  const ordre = ordreDeParole(session.partie, alea);
  const etape = { phase: 'indices', ordre } as const;
  if (session.configuration.contrainteDuTour !== true) {
    return { ...session, tour, etape };
  }
  const dejaTirees = session.contraintes ?? [];
  return {
    ...session,
    tour,
    etape,
    contraintes: [...dejaTirees, tirerContrainte(dejaTirees, alea)],
  };
}
