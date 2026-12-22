import { toucherTropRapproche } from '../../le-complice/domaine/toucher';
import {
  avecRestant,
  restantApresRechargement,
  restantsPendantLeTour,
} from '../../la-pendule/domaine/horloge';
import { validerConfiguration } from '../domaine/configuration';
import {
  battus,
  campAdverse,
  campDe,
  JOUEURS_A_L_ECHIQUIER,
  tirerTaupe,
  votants,
} from '../domaine/jugement';
import type { Alea, Camp, Configuration } from '../domaine/types';
import { ErreurSession } from './erreurs';
import {
  QUESTIONS_PAR_JURE,
  VERSION_SESSION,
  type Declaration,
  type EtapeDe,
  type Instant,
  type Phase,
  type SessionTaupe,
} from './types';

/**
 * Le déroulé d'une partie. Le téléphone juge le temps et les votes ; le mat, l'abandon et la nulle
 * se voient sur l'échiquier et se déclarent. Les heures viennent des horloges de l'appelant.
 */

const MS_PAR_MINUTE = 60_000;

function exigerPhase<P extends Phase>(session: SessionTaupe, ...phases: readonly P[]): EtapeDe<P> {
  if (!phases.includes(session.etape.phase as P)) {
    throw new ErreurSession(
      'PHASE_INCORRECTE',
      `${phases.join(' ou ')} attendue, ${session.etape.phase} en cours`,
    );
  }
  return session.etape as EtapeDe<P>;
}

/** Le joueur dont c'est le tour après `coup` coups. */
export const joueurAuCoup = (coup: number): number => coup % JOUEURS_A_L_ECHIQUIER;

export function demarrerSession(
  configuration: Configuration,
  alea: Alea,
  maintenant: number,
): SessionTaupe {
  validerConfiguration(configuration);
  const restant = configuration.minutes * MS_PAR_MINUTE;
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    taupe: tirerTaupe(alea),
    restants: [restant, restant],
    tempsPris: Array.from({ length: JOUEURS_A_L_ECHIQUIER }, () => 0),
    questions: configuration.prenoms.slice(JOUEURS_A_L_ECHIQUIER).map(() => 0),
    etape: { phase: 'roles', joueur: 0, vu: false, arrivee: maintenant },
  };
}

/** Le joueur a vu son rôle : il peut passer le téléphone. */
export function voirRole(session: SessionTaupe): SessionTaupe {
  const etape = exigerPhase(session, 'roles');
  return etape.vu ? session : { ...session, etape: { ...etape, vu: true } };
}

/** « Joueur suivant », jusqu'à la pendule. */
export function joueurSuivant(session: SessionTaupe, maintenant: number): SessionTaupe {
  const { joueur, vu, arrivee } = exigerPhase(session, 'roles');
  if (!vu) {
    throw new ErreurSession('ROLE_PAS_LU');
  }
  if (toucherTropRapproche(arrivee, maintenant)) {
    return session;
  }
  const suivant = joueur + 1;
  return {
    ...session,
    etape:
      suivant < JOUEURS_A_L_ECHIQUIER
        ? { phase: 'roles', joueur: suivant, vu: false, arrivee: maintenant }
        : { phase: 'pret' },
  };
}

/** Les temps restants à cet instant : seul celui du camp au trait s'écoule. */
export function restantsA(session: SessionTaupe, instant: Instant): number[] {
  const { etape, restants } = session;
  return etape.phase === 'tour'
    ? restantsPendantLeTour(restants, campDe(joueurAuCoup(etape.coup)), etape.debut, instant)
    : [...restants];
}

/** La session, le temps écoulé pendant le tour compté à son camp et à son joueur. */
function avecRestants(
  session: SessionTaupe,
  coup: number,
  restants: readonly number[],
): SessionTaupe {
  const joueur = joueurAuCoup(coup);
  const pris = session.restants[campDe(joueur)] - restants[campDe(joueur)];
  return {
    ...session,
    restants,
    tempsPris: session.tempsPris.map((temps, id) => (id === joueur ? temps + pris : temps)),
  };
}

/** « Commencer » : le premier blanc a le trait. */
export function commencer(session: SessionTaupe, instant: Instant): SessionTaupe {
  exigerPhase(session, 'pret');
  return { ...session, etape: { phase: 'tour', coup: 0, debut: instant } };
}

/**
 * Le joueur au trait touche la moitié de son camp après son coup. Hors de son tour, le toucher est
 * ignoré : un double toucher ne rend pas le tour. Après la chute du temps, le camp a perdu.
 */
export function toucher(session: SessionTaupe, camp: Camp, instant: Instant): SessionTaupe {
  const { etape } = session;
  if (etape.phase !== 'tour' || campDe(joueurAuCoup(etape.coup)) !== camp) {
    return session;
  }
  const chute = constaterChute(session, instant);
  if (chute !== session) {
    return chute;
  }
  return {
    ...avecRestants(session, etape.coup, restantsA(session, instant)),
    etape: { phase: 'tour', coup: etape.coup + 1, debut: instant },
  };
}

/** Si le temps du camp au trait est tombé, il a perdu et passe en jugement. */
export function constaterChute(session: SessionTaupe, instant: Instant): SessionTaupe {
  const { etape } = session;
  if (etape.phase !== 'tour') {
    return session;
  }
  const camp = campDe(joueurAuCoup(etape.coup));
  return restantsA(session, instant)[camp] > 0
    ? session
    : perduAuTemps(session, etape.coup, instant.murale);
}

function perduAuTemps(session: SessionTaupe, coup: number, maintenant: number): SessionTaupe {
  const battu = campDe(joueurAuCoup(coup));
  return {
    ...avecRestants(session, coup, avecRestant(session.restants, battu, 0)),
    etape: { phase: 'jugement', issue: { comment: 'temps', battu }, coup, debut: maintenant },
  };
}

/** Arrête la pendule pendant un tour, puis passe à `etape` ; ou constate la chute du temps. */
function arreterLaPendule(
  session: SessionTaupe,
  instant: Instant,
  etape: (coup: number) => SessionTaupe['etape'],
): SessionTaupe {
  const { coup } = exigerPhase(session, 'tour');
  const chute = constaterChute(session, instant);
  return chute === session
    ? { ...avecRestants(session, coup, restantsA(session, instant)), etape: etape(coup) }
    : chute;
}

export function mettreEnPause(session: SessionTaupe, instant: Instant): SessionTaupe {
  return arreterLaPendule(session, instant, (coup) => ({
    phase: 'pause',
    coup,
    apresRechargement: false,
  }));
}

/** « Un juré interroge » : la pendule s'arrête, un juré va prendre la parole. */
export function interroger(session: SessionTaupe, instant: Instant): SessionTaupe {
  return arreterLaPendule(session, instant, (coup) => ({ phase: 'question', coup, jure: null }));
}

/** `jure`, sa place dans la table, pose une de ses questions. */
export function donnerLaParole(session: SessionTaupe, jure: number): SessionTaupe {
  const etape = exigerPhase(session, 'question');
  const rang = jure - JOUEURS_A_L_ECHIQUIER;
  const posees = session.questions[rang];
  if (posees === undefined) {
    throw new ErreurSession('PAS_UN_JURE');
  }
  if (posees >= QUESTIONS_PAR_JURE) {
    throw new ErreurSession('PLUS_DE_QUESTION');
  }
  return {
    ...session,
    questions: session.questions.map((nombre, id) => (id === rang ? nombre + 1 : nombre)),
    etape: { ...etape, jure },
  };
}

/** « Reprendre », après une pause ou une question : le même joueur a le trait. */
export function reprendre(session: SessionTaupe, instant: Instant): SessionTaupe {
  const { coup } = exigerPhase(session, 'pause', 'question');
  return { ...session, etape: { phase: 'tour', coup, debut: instant } };
}

/**
 * Un tour trouvé en cours à l'ouverture de l'écran (page rechargée, écran quitté puis repris) : le
 * temps écoulé à l'heure murale est décompté, et la partie revient en pause, ou en jugement si le
 * temps est tombé entre-temps. Hors d'un tour, rien ne change.
 */
export function interrompre(session: SessionTaupe, murale: number): SessionTaupe {
  const { etape, restants } = session;
  if (etape.phase !== 'tour') {
    return session;
  }
  const camp = campDe(joueurAuCoup(etape.coup));
  const restant = restantApresRechargement(restants[camp], etape.debut, murale);
  if (restant <= 0) {
    return perduAuTemps(session, etape.coup, murale);
  }
  return {
    ...avecRestants(session, etape.coup, avecRestant(restants, camp, restant)),
    etape: { phase: 'pause', coup: etape.coup, apresRechargement: true },
  };
}

/**
 * « Fin de partie » : mat, abandon ou nulle, vus sur l'échiquier. Une défaite mène au jugement,
 * que la taupe soit ou non chez les battus ; une nulle ne se juge pas.
 */
export function declarerFin(
  session: SessionTaupe,
  instant: Instant,
  declaration: Declaration,
): SessionTaupe {
  const etape = exigerPhase(session, 'pret', 'tour', 'pause');
  const coup = etape.phase === 'pret' ? 0 : etape.coup;
  const arretee = avecRestants(session, coup, restantsA(session, instant));
  if (declaration.comment === 'nulle') {
    return {
      ...arretee,
      etape: {
        phase: 'depouillement',
        issue: declaration,
        coup,
        votes: [],
        arrivee: instant.murale,
      },
    };
  }
  return {
    ...arretee,
    etape: {
      phase: 'jugement',
      issue: { comment: 'mat', battu: campAdverse(declaration.gagnant) },
      coup,
      debut: instant.murale,
    },
  };
}

/** Vrai tant qu'une fin déclarée par erreur peut s'annuler : pas un temps tombé, pas un vote. */
export function finAnnulable({ etape }: SessionTaupe): boolean {
  return (
    (etape.phase === 'jugement' && etape.issue.comment === 'mat') ||
    (etape.phase === 'depouillement' && etape.issue.comment === 'nulle')
  );
}

/** « Reprendre la partie » : la fin avait été déclarée par erreur, la pendule revient en pause. */
export function reprendreLaPartie(session: SessionTaupe): SessionTaupe {
  const { coup } = exigerPhase(session, 'jugement', 'depouillement');
  if (!finAnnulable(session)) {
    throw new ErreurSession('PHASE_INCORRECTE', 'cette fin ne s’annule pas');
  }
  return { ...session, etape: { phase: 'pause', coup, apresRechargement: false } };
}

/** « Passer au vote », quand la table le décide : le débat n'a pas à durer jusqu'au bout. */
export function passerAuVote(session: SessionTaupe, maintenant: number): SessionTaupe {
  const { issue, debut } = exigerPhase(session, 'jugement');
  if (toucherTropRapproche(debut, maintenant)) {
    return session;
  }
  return { ...session, etape: { phase: 'vote', issue, votes: [], arrivee: maintenant } };
}

/** Le votant en cours désigne `suspect`, un des deux battus. */
export function voter(session: SessionTaupe, suspect: number, maintenant: number): SessionTaupe {
  const etape = exigerPhase(session, 'vote');
  if (!battus(etape.issue.battu).includes(suspect)) {
    throw new ErreurSession('SUSPECT_INVALIDE');
  }
  if (toucherTropRapproche(etape.arrivee, maintenant)) {
    return session;
  }
  const votes = [...etape.votes, suspect];
  const attendus = votants(etape.issue.battu, session.configuration.prenoms.length).length;
  return {
    ...session,
    etape:
      votes.length < attendus
        ? { ...etape, votes, arrivee: maintenant }
        : { phase: 'depouillement', issue: etape.issue, coup: 0, votes, arrivee: maintenant },
  };
}

/** « Révéler la taupe », le téléphone au milieu de la table. */
export function reveler(session: SessionTaupe, maintenant: number): SessionTaupe {
  const { issue, votes, arrivee } = exigerPhase(session, 'depouillement');
  return toucherTropRapproche(arrivee, maintenant)
    ? session
    : { ...session, etape: { phase: 'fin', issue, votes, arrivee: maintenant } };
}

/** « Rejouer » : les mêmes places, une nouvelle taupe. */
export function rejouer(session: SessionTaupe, alea: Alea, maintenant: number): SessionTaupe {
  const { arrivee } = exigerPhase(session, 'fin');
  return toucherTropRapproche(arrivee, maintenant)
    ? session
    : demarrerSession(session.configuration, alea, maintenant);
}
