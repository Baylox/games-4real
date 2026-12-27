import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { distribuerAlibis, tirerComplices, tirerNouveaux } from '../domaine/tirage';
import type { Alea, Configuration, Paire } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type Etape, type Listes, type SessionComplices } from './types';

/** Les mots dits avant la première discussion ; un dernier, tiré des relances, la suit. */
export const MOTS_AVANT_LA_DISCUSSION = 2;

export function demarrerSession(
  configuration: Configuration,
  listes: Listes,
  dejaVus: Listes,
  alea: Alea,
): SessionComplices {
  validerConfiguration(configuration);
  const nombre = configuration.prenoms.length;
  const complices = tirerComplices(nombre, alea);
  const questions = [
    ...tirerNouveaux(listes.questions, dejaVus.questions, MOTS_AVANT_LA_DISCUSSION, alea),
    ...tirerNouveaux(listes.relances, dejaVus.relances, 1, alea),
  ];
  const premier = Math.floor(alea() * nombre);
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    complices,
    alibis: distribuerAlibis(listes.alibis, dejaVus.alibis, complices, nombre, alea),
    questions,
    // Le tour part chaque fois d'ailleurs : personne ne parle deux fois en premier ni en dernier.
    premiers: questions.map(
      (_, numero) => (premier + Math.floor((numero * nombre) / questions.length)) % nombre,
    ),
    votes: configuration.prenoms.map(() => null),
    etape: { phase: 'cartes', joueur: 0, vu: false },
  };
}

/** Le joueur en cours a retourné sa carte. */
export function voirLaCarte(session: SessionComplices): SessionComplices {
  const etape = exigerPhase(session, 'cartes');
  return etape.vu ? session : vers(session, { ...etape, vu: true });
}

/** Carte lue : au suivant, ou à la première consigne. */
export function passerLaCarte(session: SessionComplices): SessionComplices {
  const { joueur, vu } = exigerPhase(session, 'cartes');
  if (!vu) {
    throw new ErreurSession('CARTE_PAS_VUE');
  }
  return vers(
    session,
    estLeDernier(session, joueur)
      ? { phase: 'question', numero: 0 }
      : { phase: 'cartes', joueur: joueur + 1, vu: false },
  );
}

/** Deux mots, une discussion, le dernier mot, une dernière discussion, puis le vote. */
export function passerALaSuite(session: SessionComplices): SessionComplices {
  const etape = exigerPhase(session, 'question', 'debat');
  if (etape.phase === 'debat') {
    return vers(
      session,
      etape.resteUnMot
        ? { phase: 'question', numero: MOTS_AVANT_LA_DISCUSSION }
        : { phase: 'vote', joueur: 0 },
    );
  }
  const numero = etape.numero + 1;
  if (numero === session.questions.length) {
    return vers(session, { phase: 'debat' });
  }
  return vers(
    session,
    numero === MOTS_AVANT_LA_DISCUSSION
      ? { phase: 'debat', resteUnMot: true }
      : { phase: 'question', numero },
  );
}

/** Quelqu'un a oublié sa carte : la table s'interrompt, sans perdre le fil. */
export function relireUneCarte(session: SessionComplices): SessionComplices {
  const retour = exigerPhase(session, 'question', 'debat');
  return vers(session, { phase: 'relecture', retour, joueur: null });
}

export function choisirLaCarteARelire(session: SessionComplices, joueur: number): SessionComplices {
  const etape = exigerPhase(session, 'relecture');
  if (!estUnJoueur(session, joueur)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  return vers(session, { ...etape, joueur });
}

export function reprendreLaDiscussion(session: SessionComplices): SessionComplices {
  return vers(session, exigerPhase(session, 'relecture').retour);
}

/**
 * Deux prénoms, votant compris : un complice touche le sien et celui de l'autre. Le même geste pour
 * tous, et rien n'est refusé : un refus dirait qui est complice.
 */
export function voter(session: SessionComplices, [un, deux]: Paire): SessionComplices {
  const { joueur } = exigerPhase(session, 'vote');
  if (un === deux || !estUnJoueur(session, un) || !estUnJoueur(session, deux)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const vote: Paire = un < deux ? [un, deux] : [deux, un];
  return {
    ...session,
    votes: session.votes.map((celui, id) => (id === joueur ? vote : celui)),
    etape: estLeDernier(session, joueur)
      ? { phase: 'depouillement' }
      : { phase: 'vote', joueur: joueur + 1 },
  };
}

/** Toute la table regarde : place à l'écran de fin. */
export function reveler(session: SessionComplices): SessionComplices {
  exigerPhase(session, 'depouillement');
  return vers(session, { phase: 'fin' });
}

export function rejouer(
  session: SessionComplices,
  listes: Listes,
  dejaVus: Listes,
  alea: Alea,
): SessionComplices {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, listes, dejaVus, alea);
}

function vers(session: SessionComplices, etape: Etape): SessionComplices {
  return { ...session, etape };
}

export function estLeDernier(session: SessionComplices, joueur: number): boolean {
  return joueur === session.configuration.prenoms.length - 1;
}

function estUnJoueur(session: SessionComplices, joueur: number): boolean {
  return session.configuration.prenoms[joueur] !== undefined;
}
