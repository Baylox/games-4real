import { configuration, DONNEES, figer, horlogeFigee, mulberry32 } from '../domaine/aides-test';
import type { Alea, Configuration, Horloge, Role } from '../domaine/types';
import {
  continuerApresRevelation,
  demarrerSession,
  eliminer,
  passerAuJoueurSuivant,
  passerAuVote,
  proposerMot,
  validerDevinette,
  voirMot,
} from './session';
import type { SessionIntrus } from './types';

export function demarrer(
  surcharge: Partial<Configuration> = {},
  alea: Alea = mulberry32(1),
  pairesJouees: readonly string[] = [],
): SessionIntrus {
  return figer(demarrerSession(configuration(surcharge), DONNEES, pairesJouees, alea));
}

export function distribuerTout(session: SessionIntrus, alea: Alea = mulberry32(2)): SessionIntrus {
  let courante = session;
  while (courante.etape.phase === 'distribution') {
    courante = passerAuJoueurSuivant(voirMot(courante), alea);
  }
  return figer(courante);
}

export function enVote(
  surcharge: Partial<Configuration> = {},
  alea: Alea = mulberry32(3),
  horloge: Horloge = horlogeFigee(),
): SessionIntrus {
  return figer(passerAuVote(distribuerTout(demarrer(surcharge, alea), alea), horloge));
}

export function idsDeRole(session: SessionIntrus, role: Role): number[] {
  return session.partie.joueurs.filter((joueur) => joueur.role === role).map((joueur) => joueur.id);
}

export function eliminerRole(session: SessionIntrus, role: Role): SessionIntrus {
  const cible = session.partie.joueurs.find((joueur) => joueur.role === role && !joueur.elimine);
  if (cible === undefined) {
    throw new Error(`Aucun joueur en jeu avec le rôle ${role}`);
  }
  return figer(eliminer(session, cible.id));
}

/** Depuis la révélation d'un joueur qui a droit à une devinette : il se trompe, la partie suit son cours. */
export function raterLaDevinette(
  revelation: SessionIntrus,
  alea: Alea = mulberry32(4),
): SessionIntrus {
  return figer(deviner(continuerApresRevelation(revelation, alea), false, alea));
}

/** Le joueur à la devinette écrit le mot des civils s'il le trouve, celui des intrus sinon, puis on valide. */
export function deviner(devinette: SessionIntrus, motTrouve: boolean, alea: Alea): SessionIntrus {
  const { motCivil, motIntrus } = devinette.partie.paire;
  return validerDevinette(proposerMot(devinette, motTrouve ? motCivil : motIntrus), alea);
}
