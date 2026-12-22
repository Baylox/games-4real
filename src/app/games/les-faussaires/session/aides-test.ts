import { configuration, figer, mulberry32 } from '../domaine/aides-test';
import type { Alea, Configuration } from '../domaine/types';
import {
  demarrerSession,
  faireConfiance,
  passerAuVote,
  poserLaCarte,
  reveler,
  suite,
  suspectsDe,
  voirTelegramme,
  voter,
} from './session';
import type { SessionFaussaires } from './types';

export const MAINTENANT = 1_700_000_000_000;
export const horloge = (): number => MAINTENANT;

/** Bruno et Emma, à la table d'Alice, Bruno, Chloé, David, Emma et Fanny. */
export const BRUNO = 1;
export const EMMA = 4;

/** Une partie dont les faussaires sont ceux-là : on essaie les graines jusqu'à tomber dessus. */
export function demarrer(
  surcharge: Partial<Configuration> = {},
  faussaires: readonly number[] = [BRUNO, EMMA],
): SessionFaussaires {
  for (let graine = 1; ; graine++) {
    const session = demarrerSession(configuration(surcharge), mulberry32(graine));
    if (faussaires.every((id) => session.faussaires.includes(id))) {
      return figer(session);
    }
  }
}

/** À qui chacun fait confiance ; par défaut, à son voisin de gauche encore proposé. */
export type SeFier = (joueur: number) => number;

/** Le téléphone fait le tour de la table : chacun lit son télégramme, puis touche un prénom. */
export function passerLaNuit(
  session: SessionFaussaires = demarrer(),
  seFier: SeFier = (joueur) => (joueur === 0 ? 2 : 0),
): SessionFaussaires {
  let courante = session;
  while (courante.etape.phase === 'nuit') {
    courante =
      courante.etape.temps === 'confiance'
        ? figer(faireConfiance(courante, seFier(courante.etape.joueur), horloge))
        : figer(poserLaCarte(figer(voirTelegramme(courante)), horloge));
  }
  return courante;
}

/** Tout le monde désigne le même joueur, sauf lui, qui désigne le premier suspect venu. */
export function toutLeMondeVote(session: SessionFaussaires, designe: number): SessionFaussaires {
  let courante = session.etape.phase === 'debat' ? figer(passerAuVote(session)) : session;
  while (courante.etape.phase === 'vote') {
    courante = figer(
      voter(
        courante,
        courante.etape.joueur === designe ? suspectsDe(courante, designe)[0] : designe,
      ),
    );
  }
  return courante;
}

/** Les voix comptées, le camp du joueur désigné est révélé. */
export function toutLeMondeDesigne(session: SessionFaussaires, designe: number): SessionFaussaires {
  return figer(reveler(toutLeMondeVote(session, designe)));
}

export function continuer(session: SessionFaussaires, alea: Alea = mulberry32(5)) {
  return figer(suite(session, alea));
}

/** Une nuit, un débat, un vote : jusqu'à la révélation de `designe`. */
export function jouerLaJournee(
  session: SessionFaussaires,
  designe: number,
  seFier?: SeFier,
): SessionFaussaires {
  return toutLeMondeDesigne(passerLaNuit(session, seFier), designe);
}

/** Joue les journées à la suite, jusqu'à l'écran de fin s'il arrive. */
export function jouer(designes: readonly number[], seFier?: SeFier): SessionFaussaires {
  return designes.reduce(
    (session, designe) => continuer(jouerLaJournee(session, designe, seFier)),
    demarrer(),
  );
}
