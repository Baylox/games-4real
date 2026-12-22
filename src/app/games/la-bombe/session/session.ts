import { demiTourDe, mecheDe, validerConfiguration } from '../domaine/configuration';
import { aExplose, heureDExplosion } from '../domaine/meche';
import {
  joueurSuivantParmi,
  SENS_PAR_DEFAUT,
  sensApresPassage,
  toucherTropRapproche,
} from '../domaine/passage';
import { tirerTheme } from '../domaine/themes';
import type { Alea, Configuration, Horloge } from '../domaine/types';
import { exAequoADepartager, joueursEnLice } from './lecture';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type SessionBombe } from './types';

/**
 * Chaque geste du pouce (voir le thème, allumer, passer, manche suivante, rejouer) est ignoré s'il suit de trop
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

/** Le téléphone est arrivé chez celui qui commence : le thème s'affiche, à lire à voix haute. */
export function montrerLeTheme(session: SessionBombe, horloge: Horloge): SessionBombe {
  exigerPhase(session, 'passage');
  if (toucherTropRapproche(session.dernierGeste, horloge)) {
    return session;
  }
  return { ...session, dernierGeste: horloge(), etape: { phase: 'theme' } };
}

/**
 * La durée est tirée ici, dans les bornes de la mèche choisie ; la session n'en garde que l'heure
 * de l'explosion.
 */
export function allumerLaMeche(session: SessionBombe, alea: Alea, horloge: Horloge): SessionBombe {
  exigerPhase(session, 'theme');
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
    joueur: joueurSuivantParmi(
      session.joueur,
      session.configuration.prenoms.length,
      sens,
      joueursEnLice(session),
    ),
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

/**
 * Le perdant commence la manche suivante. Après la dernière manche prévue, s'il y a plusieurs ex
 * æquo en tête, une manche de départage se joue entre eux seuls, et ainsi de suite tant qu'il en
 * reste plus d'un ; sinon, l'écran de fin.
 */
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
  if (session.departage !== undefined) {
    return apresUnDepartage(session, themes, alea, horloge);
  }
  if (session.manche < session.configuration.manches) {
    return nouvelleManche(
      { ...session, manche: session.manche + 1 },
      session.joueur,
      themes,
      alea,
      horloge,
    );
  }
  if (exAequoADepartager(session).length > 0) {
    return nouvelleManche({ ...session, departage: [] }, session.joueur, themes, alea, horloge);
  }
  return { ...session, dernierGeste: horloge(), etape: { phase: 'fin' } };
}

/** Celui qui vient d'exploser sort du départage ; le dernier en lice gagne la partie. */
function apresUnDepartage(
  session: SessionBombe,
  themes: readonly string[],
  alea: Alea,
  horloge: Horloge,
): SessionBombe {
  if (joueursEnLice(session).length <= 1) {
    return { ...session, dernierGeste: horloge(), etape: { phase: 'fin' } };
  }
  return nouvelleManche(session, session.joueur, themes, alea, horloge);
}

/**
 * Nouveau thème, sens de la tablée. Commence le dernier perdant s'il est en lice, sinon le
 * premier joueur en lice qui le suit à la table.
 */
function nouvelleManche(
  session: SessionBombe,
  dernierPerdant: number,
  themes: readonly string[],
  alea: Alea,
  horloge: Horloge,
): SessionBombe {
  const enLice = joueursEnLice(session);
  const tirage = tirerTheme(themes, session.themesJoues, alea);
  return {
    ...session,
    joueur: enLice.includes(dernierPerdant)
      ? dernierPerdant
      : joueurSuivantParmi(
          dernierPerdant,
          session.configuration.prenoms.length,
          SENS_PAR_DEFAUT,
          enLice,
        ),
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

/** Pendant un départage, l'explosion sort le joueur du départage au lieu de compter une manche. */
function exploser(session: SessionBombe, horloge: Horloge): SessionBombe {
  const { departage } = session;
  if (departage !== undefined) {
    return {
      ...session,
      departage: [...departage, session.joueur],
      dernierGeste: horloge(),
      etape: { phase: 'explosion' },
    };
  }
  return {
    ...session,
    explosions: [...session.explosions, session.joueur],
    dernierGeste: horloge(),
    etape: { phase: 'explosion' },
  };
}
