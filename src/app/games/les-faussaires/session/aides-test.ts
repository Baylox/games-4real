import { configuration, figer, mulberry32, prenoms } from '../domaine/aides-test';
import type { Alea, Configuration } from '../domaine/types';
import {
  accuser,
  demarrerSession,
  faireConfiance,
  passerALaNuit,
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

/** Une table de 5, Bruno et Emma faussaires. */
export const demarrerA5 = (): SessionFaussaires => demarrer({ prenoms: prenoms(5) });

/** Une table de 4, Bruno seul faussaire. */
export const demarrerA4 = (): SessionFaussaires => demarrer({ prenoms: prenoms(4) }, [BRUNO]);

/** Celui qui tient le téléphone touche un prénom, lit la confirmation, puis passe le téléphone. */
export function confier(session: SessionFaussaires, choix: number): SessionFaussaires {
  const confirmation = figer(faireConfiance(session, choix, mulberry32(7)));
  return figer(poserLaCarte(figer(voirTelegramme(confirmation)), horloge));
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
        ? confier(courante, seFier(courante.etape.joueur))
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
  const votee = toutLeMondeVote(session, designe);
  return figer(votee.etape.phase === 'designation' ? accuser(votee, designe) : reveler(votee));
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
export function jouer(
  designes: readonly number[],
  seFier?: SeFier,
  debut: SessionFaussaires = demarrer(),
): SessionFaussaires {
  return designes.reduce(
    (session, designe) => continuer(jouerLaJournee(session, designe, seFier)),
    debut,
  );
}

/** À 4 : deux nuits et leurs débats, jusqu'au second débat. */
export function jusquAuSecondDebatA4(seFier?: SeFier): SessionFaussaires {
  const premier = passerLaNuit(demarrerA4(), seFier);
  return passerLaNuit(figer(passerALaNuit(premier, mulberry32(3))));
}

/** À 4 : toute la partie, jusqu'à l'écran de fin. */
export function jouerA4(designe: number, seFier?: SeFier): SessionFaussaires {
  return continuer(toutLeMondeDesigne(jusquAuSecondDebatA4(seFier), designe));
}
