import { derniereMancheExplosiveDe } from '../domaine/configuration';
import { enTete, explosionsParJoueur, pointsDeLaPartie, pointsParEpargne } from '../domaine/points';
import { joueurSuivantParmi, SENS_PAR_DEFAUT } from '../domaine/passage';
import { exigerPhase } from './phase';
import type { SessionBombe } from './types';

export interface JoueurVisible {
  readonly id: number;
  readonly prenom: string;
}

export interface ResultatManche {
  /** Celui qui tenait le téléphone quand la bombe a explosé. */
  readonly perdant: JoueurVisible;
  /** Tous les autres, dans l'ordre de la tablée. */
  readonly gagnants: readonly JoueurVisible[];
  /** Ce que marque chacun des gagnants de la manche. */
  readonly points: number;
  readonly derniere: boolean;
}

export interface ResultatJoueur extends JoueurVisible {
  readonly explosions: number;
  readonly points: number;
  /** Vrai pour le ou les joueurs qui ont le plus de points. */
  readonly gagnant: boolean;
}

export interface ResultatPartie {
  /** Dans l'ordre de la tablée. */
  readonly joueurs: readonly ResultatJoueur[];
}

export function joueurEnCours(session: SessionBombe): JoueurVisible {
  return visible(session, session.joueur);
}

/** Celui à qui le joueur en cours donnera le téléphone, dans le sens du passage. */
export function joueurAVenir(session: SessionBombe): JoueurVisible {
  return visible(
    session,
    joueurSuivantParmi(
      session.joueur,
      session.configuration.prenoms.length,
      session.sens ?? SENS_PAR_DEFAUT,
      joueursEnLice(session),
    ),
  );
}

/** Vrai pendant les manches de départage des ex æquo, et à la fin d'une partie départagée. */
export function departageEnCours(session: SessionBombe): boolean {
  return session.departage !== undefined;
}

/**
 * Ceux qui jouent la manche, dans l'ordre de la tablée : tout le monde, sauf pendant un départage,
 * où seuls les ex æquo qui n'ont pas encore explosé restent en lice.
 */
export function joueursEnLice(session: SessionBombe): number[] {
  const { departage } = session;
  if (departage === undefined) {
    return session.configuration.prenoms.map((_, id) => id);
  }
  return enTeteDeLaPartie(session).filter((id) => !departage.includes(id));
}

/** Ceux qui ont le plus de points à l'issue des manches prévues. */
export function enTeteDeLaPartie(session: SessionBombe): number[] {
  return enTete(
    pointsDeLaPartie(
      session.configuration.prenoms.length,
      session.explosions,
      session.configuration,
    ),
  );
}

/**
 * Les ex æquo en tête qui se départagent après les manches prévues : au moins deux, mais pas tout
 * le monde. Une égalité parfaite ne se départage pas. Vide s'il n'y a rien à départager.
 */
export function exAequoADepartager(session: SessionBombe): number[] {
  const enTete = enTeteDeLaPartie(session);
  return enTete.length >= 2 && enTete.length < session.configuration.prenoms.length ? enTete : [];
}

/** Vrai quand le « Passé ! » qui a amené le téléphone au joueur en cours a inversé le sens. */
export function demiTourAnnonce(session: SessionBombe): boolean {
  return session.demiTour ?? false;
}

/**
 * Le thème reste caché tant que le téléphone change de mains. Celui qui commence le lit ensuite à
 * toute la table : chacun le découvre en même temps, et personne ne lit contre la montre.
 */
export function themeDeLaManche(session: SessionBombe): string {
  if (session.etape.phase !== 'theme') {
    exigerPhase(session, 'meche');
  }
  return session.theme;
}

/**
 * Vrai pendant la dernière manche d'une partie lancée avec « Dernière manche explosive ». Jamais
 * pendant un départage, qui ne rapporte aucun point.
 */
export function mancheExplosive(session: SessionBombe): boolean {
  return (
    derniereMancheExplosiveDe(session.configuration) &&
    session.manche === session.configuration.manches &&
    !departageEnCours(session)
  );
}

/**
 * Pendant un départage, la manche ne rapporte rien : les « gagnants » sont ceux qui restent en
 * lice, et c'est la dernière quand il n'en reste qu'un.
 */
export function resultatDeLaManche(session: SessionBombe): ResultatManche {
  exigerPhase(session, 'explosion');
  const { prenoms, manches } = session.configuration;
  if (departageEnCours(session)) {
    const enLice = joueursEnLice(session);
    return {
      perdant: visible(session, session.joueur),
      gagnants: enLice.map((id) => visible(session, id)),
      points: 0,
      derniere: enLice.length === 1,
    };
  }
  return {
    perdant: visible(session, session.joueur),
    gagnants: prenoms
      .map((_, id) => visible(session, id))
      .filter((joueur) => joueur.id !== session.joueur),
    points: pointsParEpargne(session.manche, session.configuration),
    // Après la dernière manche prévue, des ex æquo en tête se départagent encore.
    derniere: session.manche >= manches && exAequoADepartager(session).length === 0,
  };
}

export function resultatDeLaPartie(session: SessionBombe): ResultatPartie {
  exigerPhase(session, 'fin');
  const nombre = session.configuration.prenoms.length;
  const explosions = explosionsParJoueur(nombre, session.explosions);
  const points = pointsDeLaPartie(nombre, session.explosions, session.configuration);
  // Après un départage, seul le dernier en lice gagne ; sans départage, tous ceux en tête.
  const gagnants = departageEnCours(session) ? joueursEnLice(session) : enTete(points);
  return {
    joueurs: session.configuration.prenoms.map((prenom, id) => ({
      id,
      prenom,
      explosions: explosions[id],
      points: points[id],
      gagnant: gagnants.includes(id),
    })),
  };
}

function visible(session: SessionBombe, id: number): JoueurVisible {
  return { id, prenom: session.configuration.prenoms[id] };
}
