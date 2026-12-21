import { depouiller, peutVoterPour, type Depouillement } from '../domaine/scrutin';
import { ErreurSession } from './erreurs';
import { exigerPhase } from './phase';
import { eliminerApresVote } from './session';
import type { Scrutin, SessionIntrus } from './types';

/** Les joueurs qui votent, dans l'ordre de la table : tous ceux encore en jeu. */
export function votants(session: SessionIntrus): number[] {
  return session.partie.joueurs.filter((joueur) => !joueur.elimine).map((joueur) => joueur.id);
}

/** Le vote secret en cours, `null` tant que la table discute. Erreur sans la variante. */
function scrutinDe(session: SessionIntrus): Scrutin | null {
  const etape = exigerPhase(session, 'vote');
  if (session.configuration.voteSecret !== true) {
    throw new ErreurSession('VOTE_INCORRECT', 'le vote se fait à main levée');
  }
  return etape.scrutin ?? null;
}

function exigerScrutin(session: SessionIntrus): Scrutin {
  const scrutin = scrutinDe(session);
  if (scrutin === null) {
    throw new ErreurSession('VOTE_INCORRECT', 'le vote secret n’a pas commencé');
  }
  return scrutin;
}

function avecScrutin(session: SessionIntrus, scrutin: Scrutin): SessionIntrus {
  return { ...session, etape: { ...exigerPhase(session, 'vote'), scrutin } };
}

/** Le dépouillement, une fois que tous les votants ont voté ; `null` avant. */
export function depouillement(session: SessionIntrus, scrutin: Scrutin): Depouillement | null {
  return scrutin.voix.length < votants(session).length
    ? null
    : depouiller(scrutin.candidats, scrutin.voix);
}

/** La table a discuté : le téléphone passe au premier joueur en jeu. */
export function commencerVoteSecret(session: SessionIntrus): SessionIntrus {
  if (scrutinDe(session) !== null) {
    throw new ErreurSession('VOTE_INCORRECT', 'le vote secret a déjà commencé');
  }
  return avecScrutin(session, {
    candidats: votants(session),
    voix: [],
    enMain: false,
    revote: false,
  });
}

/** « C’est moi » : le votant en cours tient le téléphone, son bulletin s'affiche. */
export function prendreLeTelephone(session: SessionIntrus): SessionIntrus {
  const scrutin = exigerScrutin(session);
  if (scrutin.enMain || depouillement(session, scrutin) !== null) {
    throw new ErreurSession('VOTE_INCORRECT', 'personne n’attend le téléphone');
  }
  return avecScrutin(session, { ...scrutin, enMain: true });
}

/** Le votant en cours vote pour `cible`, jamais pour lui-même, puis passe le téléphone. */
export function voterEnSecret(session: SessionIntrus, cible: number): SessionIntrus {
  const scrutin = exigerScrutin(session);
  const votant = votants(session)[scrutin.voix.length];
  if (!scrutin.enMain || votant === undefined || !peutVoterPour(votant, cible, scrutin.candidats)) {
    throw new ErreurSession('VOTE_INCORRECT', `vote pour ${cible} refusé`);
  }
  return avecScrutin(session, { ...scrutin, voix: [...scrutin.voix, cible], enMain: false });
}

/**
 * L'enquêteur, devant son bulletin, demande si `cible` a le mot des civils : une seule fois dans la
 * partie, sur un joueur en jeu autre que lui. Il vote ensuite comme les autres.
 */
export function enqueter(session: SessionIntrus, cible: number): SessionIntrus {
  const scrutin = exigerScrutin(session);
  const tous = votants(session);
  const votant = tous[scrutin.voix.length];
  if (
    !scrutin.enMain ||
    votant === undefined ||
    session.partie.joueurs[votant].enqueteur !== true ||
    session.enquete !== undefined ||
    cible === votant ||
    !tous.includes(cible)
  ) {
    throw new ErreurSession('ENQUETE_INCORRECTE', `enquête sur ${cible} refusée`);
  }
  return { ...session, enquete: { cible } };
}

/** Égalité en tête : tout le monde revote en secret, entre les ex æquo seulement. */
export function revoterEntreExAequo(session: SessionIntrus): SessionIntrus {
  const scrutin = exigerScrutin(session);
  const resultat = depouillement(session, scrutin);
  if (resultat === null || resultat.designes.length < 2) {
    throw new ErreurSession('VOTE_INCORRECT', 'pas d’égalité à départager');
  }
  return avecScrutin(session, {
    candidats: resultat.designes,
    voix: [],
    enMain: false,
    revote: true,
  });
}

/** Le joueur qui a le plus de voix est éliminé, et son rôle révélé. */
export function eliminerLeDesigne(session: SessionIntrus): SessionIntrus {
  const scrutin = exigerScrutin(session);
  const resultat = depouillement(session, scrutin);
  if (resultat === null || resultat.designes.length !== 1) {
    throw new ErreurSession('VOTE_INCORRECT', 'aucun joueur désigné');
  }
  return eliminerApresVote(session, resultat.designes[0]);
}
