import { demiTourDe, mecheDe, validerConfiguration } from '../domaine/configuration';
import { aExplose, heureDExplosion } from '../domaine/meche';
import {
  joueurSuivant,
  SENS_PAR_DEFAUT,
  sensApresPassage,
  toucherTropRapproche,
} from '../domaine/passage';
import { tirerTheme } from '../domaine/themes';
import type { Alea, Configuration, Horloge } from '../domaine/types';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionBombe } from './types';

/**
 * Chaque geste du pouce (allumer, passer, manche suivante, rejouer) est ignoré s'il suit de trop
 * près le précédent : les boutons se succèdent au même endroit de l'écran, et un double toucher
 * ne doit ni sauter un joueur ni allumer une mèche par mégarde.
 */

export function demarrerSession(
  configuration: Configuration,
  themes: readonly string[],
  themesJoues: readonly string[],
  alea: Alea,
  horloge: Horloge,
): SessionBombe {
  validerConfiguration(configuration);
  const tirage = tirerTheme(themes, themesJoues, alea);
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    manche: 1,
    joueur: 0,
    theme: tirage.theme,
    themesJoues: tirage.themesJoues,
    explosions: [],
    sens: SENS_PAR_DEFAUT,
    demiTour: false,
    dernierGeste: horloge(),
    etape: { phase: 'passage' },
  };
}

/**
 * La durée est tirée ici, dans les bornes de la mèche choisie ; la session n'en garde que l'heure
 * de l'explosion.
 */
export function allumerLaMeche(session: SessionBombe, alea: Alea, horloge: Horloge): SessionBombe {
  exigerPhase(session, 'passage');
  if (toucherTropRapproche(session.dernierGeste, horloge)) {
    return session;
  }
  return {
    ...session,
    dernierGeste: horloge(),
    etape: {
      phase: 'meche',
      heureExplosion: heureDExplosion(alea, horloge, mecheDe(session.configuration)),
    },
  };
}

/**
 * « Passé ! » : au voisin, dans le sens du passage. Avec « Demi-tour », le hasard peut ensuite
 * inverser ce sens : le nouveau tenant rendra le téléphone à celui qui vient de le lui donner.
 * Trop tard si l'heure de l'explosion est passée.
 */
export function passerLeTelephone(
  session: SessionBombe,
  alea: Alea,
  horloge: Horloge,
): SessionBombe {
  const etape = exigerPhase(session, 'meche');
  if (etape.tempsRestant !== undefined) {
    return session;
  }
  if (aExplose(etape.heureExplosion, horloge)) {
    return exploser(session, horloge);
  }
  if (toucherTropRapproche(session.dernierGeste, horloge)) {
    return session;
  }
  const sens = session.sens ?? SENS_PAR_DEFAUT;
  const nouveauSens = sensApresPassage(sens, demiTourDe(session.configuration), alea);
  return {
    ...session,
    joueur: joueurSuivant(session.joueur, session.configuration.prenoms.length, sens),
    sens: nouveauSens,
    demiTour: nouveauSens !== sens,
    dernierGeste: horloge(),
  };
}

/**
 * Compare l'horloge à l'heure gardée : si elle est passée, la bombe a explosé dans les mains du
 * joueur en cours. Sert pendant la manche comme à la relecture d'une session enregistrée.
 */
export function actualiser(session: SessionBombe, horloge: Horloge): SessionBombe {
  const { etape } = session;
  return etape.phase === 'meche' &&
    etape.tempsRestant === undefined &&
    aExplose(etape.heureExplosion, horloge)
    ? exploser(session, horloge)
    : session;
}

/**
 * L'écran de la partie est quitté pendant la mèche (page cachée, retour arrière, téléphone
 * verrouillé) : la mèche s'arrête et la session retient le temps qui restait. Si l'heure de
 * l'explosion était déjà passée, la bombe a explosé avant.
 */
export function mettreLaMecheEnPause(session: SessionBombe, horloge: Horloge): SessionBombe {
  const { etape } = session;
  if (etape.phase !== 'meche' || etape.tempsRestant !== undefined) {
    return session;
  }
  if (aExplose(etape.heureExplosion, horloge)) {
    return exploser(session, horloge);
  }
  return { ...session, etape: { ...etape, tempsRestant: etape.heureExplosion - horloge() } };
}

/**
 * Retour à l'écran de la partie : la mèche repart avec le temps qui restait, quelle que soit la
 * durée de l'absence. Le retour compte comme un geste : un toucher qui le suit de trop près est
 * ignoré, comme un « Passé ! » parti par mégarde en revenant.
 */
export function reprendreLaMeche(session: SessionBombe, horloge: Horloge): SessionBombe {
  const { etape } = session;
  if (etape.phase !== 'meche' || etape.tempsRestant === undefined) {
    return session;
  }
  const maintenant = horloge();
  return {
    ...session,
    dernierGeste: maintenant,
    etape: { phase: 'meche', heureExplosion: maintenant + etape.tempsRestant },
  };
}

/** Après la dernière manche, l'écran de fin ; sinon le perdant commence la manche suivante. */
export function mancheSuivante(
  session: SessionBombe,
  themes: readonly string[],
  alea: Alea,
  horloge: Horloge,
): SessionBombe {
  exigerPhase(session, 'explosion');
  if (toucherTropRapproche(session.dernierGeste, horloge)) {
    return session;
  }
  if (session.manche >= session.configuration.manches) {
    return { ...session, dernierGeste: horloge(), etape: { phase: 'fin' } };
  }
  const tirage = tirerTheme(themes, session.themesJoues, alea);
  return {
    ...session,
    manche: session.manche + 1,
    theme: tirage.theme,
    themesJoues: tirage.themesJoues,
    sens: SENS_PAR_DEFAUT,
    demiTour: false,
    dernierGeste: horloge(),
    etape: { phase: 'passage' },
  };
}

export function rejouer(
  session: SessionBombe,
  themes: readonly string[],
  alea: Alea,
  horloge: Horloge,
): SessionBombe {
  exigerPhase(session, 'fin');
  if (toucherTropRapproche(session.dernierGeste, horloge)) {
    return session;
  }
  return demarrerSession(session.configuration, themes, session.themesJoues, alea, horloge);
}

function exploser(session: SessionBombe, horloge: Horloge): SessionBombe {
  return {
    ...session,
    explosions: [...session.explosions, session.joueur],
    dernierGeste: horloge(),
    etape: { phase: 'explosion' },
  };
}
