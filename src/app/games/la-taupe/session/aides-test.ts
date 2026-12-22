import { configuration, figer } from '../domaine/aides-test';
import type { Camp, Configuration } from '../domaine/types';
import { apres, DEBUT } from '../../la-pendule/session/aides-test';
import {
  commencer,
  declarerFin,
  demarrerSession,
  joueurSuivant,
  passerAuVote,
  toucher,
  voirRole,
  voter,
} from './session';
import type { SessionTaupe } from './types';

export { apres, DEBUT, MINUTE } from '../../la-pendule/session/aides-test';

/** `taupe` : sa place dans l'ordre de jeu. Tom, en troisième, dans l'exemple des règles. */
export function demarrer(surcharge: Partial<Configuration> = {}, taupe = 2): SessionTaupe {
  return figer(demarrerSession(configuration(surcharge), () => taupe / 4, DEBUT.murale));
}

/** Les quatre joueurs ont lu leur rôle : la pendule attend « Commencer ». */
export function rolesLus(surcharge: Partial<Configuration> = {}, taupe = 2): SessionTaupe {
  let session = demarrer(surcharge, taupe);
  for (let lecture = 1; lecture <= 4; lecture += 1) {
    session = joueurSuivant(voirRole(session), DEBUT.murale + lecture * 1_000);
  }
  return figer(session);
}

/** On touche « Commencer » à `DEBUT` : c'est à Léa. */
export function commencee(surcharge: Partial<Configuration> = {}, taupe = 2): SessionTaupe {
  return figer(commencer(rolesLus(surcharge, taupe), DEBUT));
}

/** `coups` coups de 10 secondes chacun, depuis `DEBUT`. */
export function apresCoups(coups: number, session: SessionTaupe = commencee()): SessionTaupe {
  let suite = session;
  for (let coup = 0; coup < coups; coup += 1) {
    suite = toucher(suite, (coup % 2) as Camp, apres((coup + 1) * 10_000));
  }
  return figer(suite);
}

/** Le camp `gagnant` fait mat une minute après `DEBUT` : le débat commence. */
export function enJugement(
  gagnant: Camp = 1,
  surcharge: Partial<Configuration> = {},
  taupe = 2,
): SessionTaupe {
  return figer(
    declarerFin(commencee(surcharge, taupe), apres(60_000), { comment: 'mat', gagnant }),
  );
}

/** Le débat est clos, puis chacun vote à son tour, une seconde après le précédent. */
export function apresVotes(session: SessionTaupe, votes: readonly number[]): SessionTaupe {
  let instant = DEBUT.murale + 200_000;
  let suite = passerAuVote(session, instant);
  for (const suspect of votes) {
    suite = voter(suite, suspect, (instant += 1_000));
  }
  return figer(suite);
}
