import { configuration, figer, mulberry32 } from '../domaine/aides-test';
import type { Accusation, Configuration, Contrat } from '../domaine/types';
import {
  accuser,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  demarrerSession,
  noterPli,
  ouvrirLesAccusations,
  suite,
  verdictSuivant,
} from './session';
import type { SessionFilous } from './types';

export const MAINTENANT = 1_700_000_000_000;

/** La tablée des tests : Alice, Bruno, Chloé et David. */
export const [ALICE, BRUNO, CHLOE, DAVID] = [0, 1, 2, 3];

/** La manche racontée dans les règles. */
export const CONTRATS_RACONTES: readonly Contrat[] = ['double', 'genereux', 'discret', 'dernier'];
export const PLIS_RACONTES: readonly number[] = [ALICE, ALICE, DAVID, CHLOE, BRUNO, DAVID];
export const ACCUSATIONS_RACONTEES: readonly Accusation[] = [
  { cible: DAVID, contrat: 'dernier' },
  { cible: ALICE, contrat: 'paire' },
  { cible: DAVID, contrat: 'gourmand' },
  { cible: ALICE, contrat: 'gourmand' },
];

export function demarrer(surcharge: Partial<Configuration> = {}, graine = 1): SessionFilous {
  return figer(demarrerSession(configuration(surcharge), mulberry32(graine)));
}

/** Impose les contrats de la manche en cours : chacun les trouve en premier dans son offre. */
export function avecLesContrats(
  session: SessionFilous,
  contrats: readonly Contrat[] = CONTRATS_RACONTES,
  premier = ALICE,
): SessionFilous {
  const manche = session.manches[session.manches.length - 1];
  const offres = contrats.map(
    (contrat) => [contrat, contrat === 'jumeau' ? 'discret' : 'jumeau'] as const,
  );
  return figer({
    ...session,
    manches: [...session.manches.slice(0, -1), { ...manche, premier, offres }],
  });
}

const joueurAuTelephone = (session: SessionFilous): number =>
  'joueur' in session.etape ? session.etape.joueur : -1;

/** De la donne aux annonces. */
export function distribuer(
  depart: SessionFilous = avecLesContrats(demarrer()),
  contrats: readonly Contrat[] = CONTRATS_RACONTES,
): SessionFilous {
  let session = commencerLaManche(depart);
  while (session.etape.phase === 'choix') {
    session = choisirContrat(session, contrats[joueurAuTelephone(session)]);
  }
  return figer(session);
}

/** De la donne au compte des plis. */
export function jouerLesPlis(
  depart: SessionFilous = distribuer(),
  plis: readonly number[] = PLIS_RACONTES,
): SessionFilous {
  return figer(plis.reduce(noterPli, commencerLesPlis(depart)));
}

/** Du compte des plis à la première révélation. */
export function accuserTous(
  depart: SessionFilous = jouerLesPlis(),
  accusations: readonly Accusation[] = ACCUSATIONS_RACONTEES,
): SessionFilous {
  let session = ouvrirLesAccusations(confirmerLeCompte(depart));
  while (session.etape.phase === 'accusation') {
    const { cible, contrat } = accusations[joueurAuTelephone(session)];
    session = accuser(session, cible, contrat);
  }
  return figer(session);
}

/** Jusqu'au bilan de la manche. */
export function toutReveler(depart: SessionFilous = accuserTous()): SessionFilous {
  let session = depart;
  while (session.etape.phase === 'revelation') {
    session = verdictSuivant(session);
  }
  return figer(session);
}

/** Une manche racontée de plus, de la donne au bilan : Alice et Chloé réussissent. */
export function mancheRacontee(
  depart: SessionFilous = demarrer(),
  accusations: readonly Accusation[] = ACCUSATIONS_RACONTEES,
): SessionFilous {
  return toutReveler(accuserTous(jouerLesPlis(distribuer(avecLesContrats(depart))), accusations));
}

/** Alice gagne en deux manches : à la seconde, Chloé est découverte. */
export function partieFinie(): SessionFilous {
  const accusations = [...ACCUSATIONS_RACONTEES];
  accusations[DAVID] = { cible: CHLOE, contrat: 'discret' };
  const alea = mulberry32(5);
  return figer(suite(mancheRacontee(suite(mancheRacontee(), alea), accusations), alea));
}
