import {
  configurationDeRevanche,
  guirlandeARejouer,
  nombreDeManches,
  papillotesParTour,
  validerConfiguration,
} from '../domaine/configuration';
import { estCouleur, type Couleur } from '../domaine/couleurs';
import { joueurQuiOuvre, joueurSuivantEnLice, nombreEnLice } from '../domaine/tablee';
import type { Configuration } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionGuirlande } from './types';

/**
 * Le déroulé d'une partie. Aucun hasard : la guirlande n'est faite que des papillotes touchées par
 * les joueurs, et chaque manche est ouverte par le voisin de celui qui a ouvert la précédente.
 */

export function demarrerSession(configuration: Configuration): SessionGuirlande {
  validerConfiguration(configuration);
  const copie: Configuration = { ...configuration, prenoms: [...configuration.prenoms] };
  return {
    version: VERSION_SESSION,
    configuration: copie,
    manche: 1,
    manchesJouees: [],
    ...nouvelleManche(copie, 1),
  };
}

/** « C’est moi » : le joueur à qui l'on a passé le téléphone peut toucher les papillotes. */
export function cEstMoi(session: SessionGuirlande): SessionGuirlande {
  exigerPhase(session, 'passage');
  return { ...session, etape: { phase: 'jeu' } };
}

/**
 * Une papillote touchée. Tant que le joueur rejoue la guirlande (dans l'ordre, ou de la fin au
 * début avec « À rebours »), elle doit être la bonne : sinon il est éliminé. Une fois toute la guirlande rejouée, elle est accrochée au bout ; le téléphone passe
 * au joueur suivant encore en lice dès qu'il a accroché ses papillotes (une, ou deux avec « Deux
 * papillotes à la fois »).
 */
export function toucher(session: SessionGuirlande, couleur: Couleur): SessionGuirlande {
  exigerPhase(session, 'jeu');
  if (!estCouleur(couleur)) {
    throw new ErreurSession('COULEUR_INCONNUE', String(couleur));
  }
  const { guirlande, rejouees, joueur } = session;
  const ajoutees = session.ajoutees ?? 0;
  if (rejouees >= guirlande.length - ajoutees) {
    const accrochee = [...guirlande, couleur];
    if (ajoutees + 1 < papillotesParTour(session.configuration)) {
      return { ...session, guirlande: accrochee, ajoutees: ajoutees + 1 };
    }
    return {
      ...session,
      guirlande: accrochee,
      joueur: joueurSuivantEnLice(joueur, session.enLice),
      rejouees: 0,
      ajoutees: 0,
      etape: { phase: 'passage' },
    };
  }
  const attendue = guirlandeARejouer(session.configuration, guirlande)[rejouees];
  if (couleur === attendue) {
    return {
      ...session,
      rejouees: rejouees + 1,
      justes: session.justes.map((nombre, id) => (id === joueur ? nombre + 1 : nombre)),
    };
  }
  return {
    ...session,
    enLice: session.enLice.map((enJeu, id) => enJeu && id !== joueur),
    etape: { phase: 'erreur', touchee: couleur, attendue },
  };
}

/** Après l'erreur : le suivant en lice reprend la même guirlande, ou la manche s'arrête. */
export function continuer(session: SessionGuirlande): SessionGuirlande {
  exigerPhase(session, 'erreur');
  if (nombreEnLice(session.enLice) <= 1) {
    const dernier = session.enLice.indexOf(true);
    return {
      ...session,
      manchesJouees: [...session.manchesJouees, { justes: session.justes, dernier }],
      etape: { phase: 'bilan' },
    };
  }
  return {
    ...session,
    joueur: joueurSuivantEnLice(session.joueur, session.enLice),
    rejouees: 0,
    ajoutees: 0,
    etape: { phase: 'passage' },
  };
}

/**
 * Après le bilan : la manche suivante, ou l'écran de fin après la dernière. Une partie compte
 * autant de manches que de joueurs par tour de table : chacun en ouvre autant.
 */
export function mancheSuivante(session: SessionGuirlande): SessionGuirlande {
  exigerPhase(session, 'bilan');
  if (session.manche >= nombreDeManches(session.configuration)) {
    return { ...session, etape: { phase: 'fin' } };
  }
  const manche = session.manche + 1;
  return { ...session, manche, ...nouvelleManche(session.configuration, manche) };
}

/** « Rejouer » : les mêmes joueurs et réglages ; une ancienne partie repart en tours de table. */
export function rejouer(session: SessionGuirlande): SessionGuirlande {
  exigerPhase(session, 'fin');
  return demarrerSession(configurationDeRevanche(session.configuration));
}

function nouvelleManche(configuration: Configuration, manche: number) {
  const nombre = configuration.prenoms.length;
  return {
    guirlande: [],
    enLice: Array.from({ length: nombre }, () => true),
    joueur: joueurQuiOuvre(manche, nombre),
    rejouees: 0,
    ajoutees: 0,
    justes: Array.from({ length: nombre }, () => 0),
    etape: { phase: 'passage' },
  } as const satisfies Partial<SessionGuirlande>;
}
