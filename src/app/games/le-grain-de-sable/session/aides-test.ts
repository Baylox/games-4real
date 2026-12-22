import { figer, PRENOMS, QUESTIONS } from '../domaine/aides-test';
import { cibleDeLaManche, dureeDeLEssai } from '../domaine/chrono';
import {
  annoncer,
  arreter,
  cEstMoi,
  comparerLesAnnonces,
  continuer,
  demarrerSession,
  finirLEssai,
  joueurSuivant,
  partir,
  passerAuVote,
  passerLeTelephone,
  voirEcart,
  voirRole,
  voter,
} from './session';
import type { SessionGrain } from './types';

/** Un hasard qui désigne ce joueur comme saboteur, le premier tirage de la partie. */
export function saboteurEn(position: number, nombre = PRENOMS.length): () => number {
  return () => (position + 0.5) / nombre;
}

/** Une partie à cinq où Chloé (position 2) sabote. */
export function demarrer(saboteur = 2, prenoms: readonly string[] = PRENOMS): SessionGrain {
  return figer(demarrerSession({ prenoms }, QUESTIONS, [], saboteurEn(saboteur, prenoms.length)));
}

export function lireLesRoles(session: SessionGrain = demarrer()): SessionGrain {
  let courante = session;
  while (courante.etape.phase === 'roles') {
    courante = figer(joueurSuivant(voirRole(courante)));
  }
  return courante;
}

/** L'essai du joueur en cours, jusqu'à la lecture de son écart. `ecart` : en demi-secondes. */
export function essayer(session: SessionGrain, ecart: number): SessionGrain {
  const cible = cibleDeLaManche(session.manche);
  const parti = partir(cEstMoi(session), 0);
  const arrete = arreter(parti, cible * 1_000 + ecart * 500);
  return figer(finirLEssai(arrete, dureeDeLEssai(cible)));
}

/** Tous les essais de la manche : la liste s'affiche, ou la manche est propre. */
export function jouerLesEssais(session: SessionGrain, ecarts: readonly number[]): SessionGrain {
  return ecarts.reduce(
    (courante, ecart) => figer(passerLeTelephone(voirEcart(essayer(courante, ecart)))),
    session,
  );
}

/** Les annonces de chacun, données dans l'ordre de la tablée, puis la comparaison. */
export function annoncerTout(session: SessionGrain, annonces: readonly number[]): SessionGrain {
  let courante = session;
  for (let tour = 0; tour < annonces.length; tour += 1) {
    courante = figer(annoncer(courante, annonces[courante.joueur]));
  }
  return figer(comparerLesAnnonces(courante));
}

/** Une manche entière, jusqu'à son bilan. `annonces` : la vérité par défaut. */
export function jouerLaManche(
  session: SessionGrain,
  ecarts: readonly number[],
  annonces: readonly number[] = ecarts,
): SessionGrain {
  const jouee = jouerLesEssais(session, ecarts);
  return jouee.etape.phase === 'annonces' ? annoncerTout(jouee, annonces) : jouee;
}

/** Les trois manches de l'exemple des règles, jusqu'au débat : Chloé rate la 1 et la 3. */
export function auDebat(session: SessionGrain = lireLesRoles()): SessionGrain {
  let courante = jouerLaManche(session, [1, 1, 6, 2, 2], [1, 1, 1, 2, 2]);
  courante = jouerLaManche(continuer(courante), [2, 0, 1, 4, 1]);
  courante = jouerLaManche(continuer(courante), [0, 1, 6, 2, 2], [0, 1, 1, 2, 2]);
  return figer(continuer(courante));
}

export function voterTous(session: SessionGrain, votes: readonly number[]): SessionGrain {
  return votes.reduce((courante, suspect) => figer(voter(courante, suspect)), session);
}

/** Bruno et Alice désignent Chloé, les trois autres Bruno : elle s'échappe. */
export const VOTES_DE_L_EXEMPLE = [2, 2, 1, 1, 1];

export function jouerJusquALaFin(votes: readonly number[] = VOTES_DE_L_EXEMPLE): SessionGrain {
  return voterTous(passerAuVote(auDebat()), votes);
}
