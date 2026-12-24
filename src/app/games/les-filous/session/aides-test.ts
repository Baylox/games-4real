import { configuration, figer, mulberry32 } from '../domaine/aides-test';
import type { Accusation, Configuration, Contrat } from '../domaine/types';
import {
  accuser,
  choisirContrat,
  commencerLaManche,
  commencerLesPlis,
  confirmerLeCompte,
  demarrerSession,
  devoiler,
  noterAnnonce,
  noterPli,
  ordreDeJeu,
  ouvrirLesAccusations,
  suite,
  verdictSuivant,
} from './session';
import type { SessionFilous } from './types';

export const MAINTENANT = 1_700_000_000_000;

/** La tablée des tests : Alice, Bruno, Chloé et David. */
export const [ALICE, BRUNO, CHLOE, DAVID] = [0, 1, 2, 3];

/** La manche racontée dans les règles. */
export const CONTRATS_RACONTES: readonly Contrat[] = ['paire', 'gourmand', 'discret', 'dernier'];
export const ANNONCES_RACONTEES: readonly Contrat[] = ['jumeau', 'suiveur', 'discret', 'discret'];
export const PLIS_RACONTES: readonly number[] = [ALICE, ALICE, DAVID, CHLOE, BRUNO, DAVID];
export const ACCUSATIONS_RACONTEES: readonly Accusation[] = [
  { cible: DAVID, contrat: 'dernier' },
  { cible: ALICE, contrat: 'jumeau' },
  { cible: BRUNO, contrat: 'suiveur' },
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

/** De la donne à la première annonce. */
export function choisirTous(
  depart: SessionFilous = avecLesContrats(demarrer()),
  contrats: readonly Contrat[] = CONTRATS_RACONTES,
): SessionFilous {
  let session = commencerLaManche(depart);
  while (session.etape.phase === 'choix') {
    session = choisirContrat(session, contrats[joueurAuTelephone(session)]);
  }
  return figer(session);
}

/** De la donne à la dernière annonce : il ne reste qu'à jouer les plis. */
export function distribuer(
  depart?: SessionFilous,
  contrats?: readonly Contrat[],
  annonces: readonly Contrat[] = ANNONCES_RACONTEES,
): SessionFilous {
  const session = choisirTous(depart, contrats);
  return figer(
    ordreDeJeu(session).reduce((suivante, id) => noterAnnonce(suivante, id, annonces[id]), session),
  );
}

/** La même partie, enregistrée avant que le téléphone note les annonces : le champ n'existe pas. */
export function sansAnnonces(session: SessionFilous): SessionFilous {
  const manches = session.manches.map((manche) => ({ ...manche, annonces: undefined }));
  return figer(JSON.parse(JSON.stringify({ ...session, manches })) as SessionFilous);
}

/** De la donne au compte des plis. */
export function jouerLesPlis(
  depart: SessionFilous = distribuer(),
  plis: readonly number[] = PLIS_RACONTES,
): SessionFilous {
  return figer(plis.reduce(noterPli, commencerLesPlis(depart)));
}

/** Du compte des plis aux soupçons qui pèsent sur le premier dévoilé. */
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
  while (session.etape.phase === 'soupcons') {
    session = verdictSuivant(devoiler(session));
  }
  return figer(session);
}

/** Une manche racontée de plus, de la donne au bilan : 4 points, 1, 3 et 0. */
export function mancheRacontee(
  depart: SessionFilous = demarrer(),
  accusations: readonly Accusation[] = ACCUSATIONS_RACONTEES,
  annonces: readonly Contrat[] = ANNONCES_RACONTEES,
): SessionFilous {
  const annoncee = distribuer(avecLesContrats(depart), CONTRATS_RACONTES, annonces);
  return toutReveler(accuserTous(jouerLesPlis(annoncee), accusations));
}

/** Alice gagne en deux manches, avec 8 points. */
export function partieFinie(): SessionFilous {
  const alea = mulberry32(5);
  return figer(suite(mancheRacontee(suite(mancheRacontee(), alea)), alea));
}
