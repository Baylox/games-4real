import { figer, prenoms } from '../domaine/aides-test';
import type { Accusation, Tuyau } from '../domaine/types';
import {
  accuser,
  commencerLaNuit,
  compterLesTableaux,
  decrocher,
  demarrerSession,
  designer,
  avancerLAppel,
  egaliteALAccusation,
  passerLaCarte,
  passerALaDesignation,
  passerApresLeCompte,
  passerAuxAccuses,
  poursuivreLeRecit,
  raconter,
  voirLaCarte,
} from './session';
import { DERNIER_ECRAN, type Listes, type SessionNuit } from './types';

const numeroter = (debut: string, nombre: number): string[] =>
  Array.from({ length: nombre }, (_, rang) => `${debut} ${rang + 1}`);

export const LISTES: Listes = {
  questions: numeroter('Question', 20),
  reactions: numeroter('Réaction', 10),
  jeux: numeroter('Jeu', 10),
};
export const NEUF: Listes = { questions: [], reactions: [], jeux: [] };

export const ALICE = 0;
export const BRUNO = 1;
export const CHLOE = 2;
export const DAVID = 3;
export const EMMA = 4;

/** Une partie enregistrée avant le quatrième appel : la nuit s'arrête une fiche plus tôt. */
export const ancienne = (session: SessionNuit): SessionNuit =>
  figer({ ...session, fiches: session.fiches.slice(0, -1) });

/** Sans aucun vol : c'est encore possible à 4, quand le dormeur est un voleur. */
export const demarrerSansVol = (): SessionNuit => demarrer(4, [BRUNO, 4]);

/** Une partie au tout début : Bruno et Emma sont les voleurs, Alice décroche en premier. */
export function demarrer(nombre = 5, voleurs: readonly number[] = [BRUNO, EMMA]): SessionNuit {
  const session = demarrerSession({ prenoms: prenoms(nombre) }, LISTES, NEUF, () => 0.4);
  return figer({ ...session, voleurs, premier: ALICE });
}

export function lireLesCartes(session: SessionNuit = demarrer()): SessionNuit {
  return figer(session.configuration.prenoms.reduce((s) => passerLaCarte(voirLaCarte(s)), session));
}

/** Celui dont le téléphone sonne décroche et lit tout, jusqu'à raccrocher. */
export function tenirLAppel(session: SessionNuit): SessionNuit {
  let suite = decrocher(session, () => 0.4);
  for (let ecran = 0; ecran <= DERNIER_ECRAN; ecran++) {
    suite = avancerLAppel(suite);
  }
  return figer(suite);
}

/** Il raconte son vrai tuyau, ou celui qu'on lui souffle. */
export function direLeTuyau(session: SessionNuit, recit?: Tuyau): SessionNuit {
  const appel = session.appels[session.appels.length - 1];
  return figer(raconter(session, recit ?? appel.tuyau, () => 0.4));
}

export function faireSonnerChez(session: SessionNuit, joueur: number): SessionNuit {
  return figer(designer(passerALaDesignation(session), joueur));
}

/** La nuit entière, chacun disant vrai : on s'arrête à l'aube. */
export function passerLaNuit(
  suivants: readonly number[],
  session: SessionNuit = demarrer(),
): SessionNuit {
  const premier = direLeTuyau(tenirLAppel(commencerLaNuit(lireLesCartes(session))));
  return figer(
    suivants.reduce((s, joueur) => direLeTuyau(tenirLAppel(faireSonnerChez(s, joueur))), premier),
  );
}

export function passerAuCompte(
  suivants: readonly number[],
  session: SessionNuit = demarrer(),
): SessionNuit {
  return figer(compterLesTableaux(passerLaNuit(suivants, session)));
}

export function passerALAccusation(suivants: readonly number[]): SessionNuit {
  return figer(passerApresLeCompte(passerAuCompte(suivants)));
}

/** Jusqu'à l'écran de fin, récit de la nuit passé. */
export function finir(
  suivants: readonly number[],
  accuses: Accusation | null,
  debut: SessionNuit = demarrer(),
): SessionNuit {
  let session = passerAuCompte(suivants, debut);
  session = passerApresLeCompte(session);
  if (accuses === 'egalite') {
    session = egaliteALAccusation(passerAuxAccuses(session));
    session = egaliteALAccusation(passerAuxAccuses(session));
  } else if (accuses !== null) {
    session = accuser(passerAuxAccuses(session), accuses);
  }
  while (session.etape.phase === 'nuit') {
    session = poursuivreLeRecit(session);
  }
  return figer(session);
}
