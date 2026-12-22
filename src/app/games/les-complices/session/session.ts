import { validerConfiguration } from '../domaine/configuration';
import { ErreurJeu } from '../domaine/erreurs';
import { distribuerAlibis, tirerComplices, tirerNouveaux } from '../domaine/tirage';
import type { Alea, Configuration, Paire } from '../domaine/types';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type Etape, type Listes, type SessionComplices } from './types';

export function demarrerSession(
  configuration: Configuration,
  listes: Listes,
  dejaVus: Listes,
  alea: Alea,
): SessionComplices {
  validerConfiguration(configuration);
  const nombre = configuration.prenoms.length;
  const complices = tirerComplices(nombre, alea);
  const [premiere, seconde] = tirerNouveaux(listes.questions, dejaVus.questions, 2, alea);
  const premier = Math.floor(alea() * nombre);
  return {
    version: VERSION_SESSION,
    configuration: { prenoms: [...configuration.prenoms] },
    complices,
    alibis: distribuerAlibis(listes.alibis, dejaVus.alibis, complices, nombre, alea),
    questions: [premiere, seconde],
    // La seconde question part de l'autre bout de la table : personne ne parle deux fois en dernier.
    premiers: [premier, (premier + Math.floor(nombre / 2)) % nombre],
    votes: configuration.prenoms.map(() => null),
    etape: { phase: 'cartes', joueur: 0, vu: false },
  };
}

/** Le joueur en cours a retourné sa carte. */
export function voirLaCarte(session: SessionComplices): SessionComplices {
  const etape = exigerPhase(session, 'cartes');
  return etape.vu ? session : vers(session, { ...etape, vu: true });
}

/** Carte lue : au suivant, ou à la première question. */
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

/** Tout le monde a répondu : question suivante, débat, puis vote. */
export function passerALaSuite(session: SessionComplices): SessionComplices {
  const etape = exigerPhase(session, 'question', 'debat');
  if (etape.phase === 'debat') {
    return vers(session, { phase: 'vote', joueur: 0 });
  }
  return vers(session, etape.numero === 0 ? { phase: 'question', numero: 1 } : { phase: 'debat' });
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
