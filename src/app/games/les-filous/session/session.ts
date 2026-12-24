import { validerConfiguration } from '../domaine/configuration';
import { PLIS_PAR_MANCHE, tirerOffres, voisinDe } from '../domaine/contrats';
import { ErreurJeu } from '../domaine/erreurs';
import type { Alea, Configuration, Contrat, MancheJouee } from '../domaine/types';
import { estTerminee, totaux } from '../domaine/verdict';
import { exigerPhase } from './phase';
import { VERSION_SESSION, type Etape, type Manche, type SessionFilous } from './types';

export function demarrerSession(configuration: Configuration, alea: Alea): SessionFilous {
  validerConfiguration(configuration);
  const nombre = configuration.prenoms.length;
  return {
    version: VERSION_SESSION,
    configuration: { ...configuration, prenoms: [...configuration.prenoms] },
    manches: [nouvelleManche(nombre, Math.floor(alea() * nombre), alea)],
    etape: { phase: 'donne' },
  };
}

export function mancheEnCours(session: SessionFilous): Manche {
  return session.manches[session.manches.length - 1];
}

/** Les manches dont les contrats sont tous dévoilés : celle en cours n'en est qu'au bilan. */
export function manchesTerminees(session: SessionFilous): MancheJouee[] {
  const { phase } = session.etape;
  const terminees =
    phase === 'bilan' || phase === 'fin' ? session.manches : session.manches.slice(0, -1);
  return terminees.map(mancheJouee);
}

/** Une manche où chacun a choisi et accusé. */
export function mancheJouee(manche: Manche): MancheJouee {
  const annonces = manche.annonces?.filter((annonce) => annonce !== null);
  return {
    premier: manche.premier,
    contrats: manche.contrats.filter((contrat) => contrat !== null),
    ...(annonces === undefined ? {} : { annonces }),
    plis: manche.plis,
    accusations: manche.accusations.filter((accusation) => accusation !== null),
  };
}

/** L'ordre dans lequel on joue, et dans lequel le téléphone passe, cette manche-ci. */
export function ordreDeJeu(session: SessionFilous): number[] {
  const { premier } = mancheEnCours(session);
  const nombre = nombreDeJoueurs(session);
  return Array.from({ length: nombre }, (_, rang) => (premier + rang) % nombre);
}

/** L'ordre des révélations : le moins accusé d'abord, le plus accusé en dernier. */
export function ordreDeRevelation(session: SessionFilous): number[] {
  const { accusations } = mancheEnCours(session);
  const contre = (joueur: number): number =>
    accusations.filter((accusation) => accusation?.cible === joueur).length;
  return ordreDeJeu(session).sort((un, autre) => contre(un) - contre(autre));
}

/** Les cartes sont en main : le téléphone passe au premier joueur. */
export function commencerLaManche(session: SessionFilous): SessionFilous {
  exigerPhase(session, 'donne');
  return aLEtape(session, { phase: 'choix', joueur: mancheEnCours(session).premier });
}

/** Le joueur garde un de ses deux contrats ; le téléphone passe au suivant. */
export function choisirContrat(session: SessionFilous, contrat: Contrat): SessionFilous {
  const { joueur } = exigerPhase(session, 'choix');
  const manche = mancheEnCours(session);
  if (!manche.offres[joueur].includes(contrat)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const suivant = joueurSuivant(session, joueur);
  return avecLaManche(
    session,
    { contrats: remplacer(manche.contrats, joueur, contrat) },
    suivant === null ? { phase: 'annonces' } : { phase: 'choix', joueur: suivant },
  );
}

/** Le contrat de ce joueur cette manche-ci, pour qu'il le relise ; `null` s'il n'a pas choisi. */
export function contratDe(session: SessionFilous, joueur: number): Contrat | null {
  return mancheEnCours(session).contrats[joueur] ?? null;
}

/** Le premier, dans l'ordre du jeu, dont l'annonce n'est pas notée ; `null` si toutes le sont. */
export function joueurQuiAnnonce(session: SessionFilous): number | null {
  const { annonces } = mancheEnCours(session);
  return ordreDeJeu(session).find((id) => (annonces?.[id] ?? null) === null) ?? null;
}

/** Note l'annonce du joueur dont c'est le tour, ou corrige une annonce déjà notée. */
export function noterAnnonce(
  session: SessionFilous,
  joueur: number,
  contrat: Contrat,
): SessionFilous {
  const etape = exigerPhase(session, 'annonces');
  exigerJoueur(session, joueur);
  const annonces = mancheEnCours(session).annonces ?? personne(nombreDeJoueurs(session));
  if (annonces[joueur] === null && joueur !== joueurQuiAnnonce(session)) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  return avecLaManche(session, { annonces: remplacer(annonces, joueur, contrat) }, etape);
}

export function commencerLesPlis(session: SessionFilous): SessionFilous {
  exigerPhase(session, 'annonces');
  if (joueurQuiAnnonce(session) !== null) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  return aLEtape(session, { phase: 'plis' });
}

/** Ce joueur ramasse le pli. Au sixième, la table vérifie le compte. */
export function noterPli(session: SessionFilous, gagnant: number): SessionFilous {
  exigerPhase(session, 'plis');
  exigerJoueur(session, gagnant);
  const plis = [...mancheEnCours(session).plis, gagnant];
  return avecLaManche(
    session,
    { plis },
    { phase: plis.length < PLIS_PAR_MANCHE ? 'plis' : 'compte' },
  );
}

export function annulerDernierPli(session: SessionFilous): SessionFilous {
  exigerPhase(session, 'plis', 'compte');
  const { plis } = mancheEnCours(session);
  return plis.length === 0
    ? session
    : avecLaManche(session, { plis: plis.slice(0, -1) }, { phase: 'plis' });
}

/** Le pli de ce rang a été ramassé par quelqu'un d'autre : la table le corrige. */
export function corrigerPli(session: SessionFilous, rang: number, gagnant: number): SessionFilous {
  const etape = exigerPhase(session, 'compte');
  exigerJoueur(session, gagnant);
  const { plis } = mancheEnCours(session);
  if (plis[rang] === undefined) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  return avecLaManche(session, { plis: remplacer(plis, rang, gagnant) }, etape);
}

/** Le compte est bon : les plis ne se corrigent plus. */
export function confirmerLeCompte(session: SessionFilous): SessionFilous {
  exigerPhase(session, 'compte');
  return aLEtape(session, { phase: 'debat' });
}

export function ouvrirLesAccusations(session: SessionFilous): SessionFilous {
  exigerPhase(session, 'debat');
  return aLEtape(session, { phase: 'accusation', joueur: mancheEnCours(session).premier });
}

/** Tous les contrats peuvent s'accuser, même ratés : l'écran ne dit pas lesquels sont remplis. */
export function accuser(session: SessionFilous, cible: number, contrat: Contrat): SessionFilous {
  const { joueur } = exigerPhase(session, 'accusation');
  exigerJoueur(session, cible);
  if (cible === joueur) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
  const suivant = joueurSuivant(session, joueur);
  const accusee = avecLaManche(
    session,
    { accusations: remplacer(mancheEnCours(session).accusations, joueur, { cible, contrat }) },
    { phase: 'accusation', joueur: suivant ?? joueur },
  );
  return suivant === null
    ? aLEtape(accusee, { phase: 'soupcons', joueur: ordreDeRevelation(accusee)[0] })
    : accusee;
}

/** La table a vu les accusations : le contrat se dévoile. */
export function devoiler(session: SessionFilous): SessionFilous {
  const { joueur } = exigerPhase(session, 'soupcons');
  return aLEtape(session, { phase: 'revelation', joueur });
}

/** Le joueur suivant ; après le dernier, le bilan de la manche. */
export function verdictSuivant(session: SessionFilous): SessionFilous {
  const { joueur } = exigerPhase(session, 'revelation');
  const ordre = ordreDeRevelation(session);
  const rang = ordre.indexOf(joueur) + 1;
  return aLEtape(
    session,
    rang === ordre.length ? { phase: 'bilan' } : { phase: 'soupcons', joueur: ordre[rang] },
  );
}

/** Vrai si la partie s'arrête après les manches terminées. */
export function partieJouee(session: SessionFilous): boolean {
  return estTerminee(
    totaux(manchesTerminees(session), nombreDeJoueurs(session)),
    session.configuration.objectif,
  );
}

/** Après le bilan : l'écran de fin, ou une nouvelle manche ouverte par le voisin. */
export function suite(session: SessionFilous, alea: Alea): SessionFilous {
  exigerPhase(session, 'bilan');
  if (partieJouee(session)) {
    return aLEtape(session, { phase: 'fin' });
  }
  const nombre = nombreDeJoueurs(session);
  const premier = voisinDe(mancheEnCours(session).premier, nombre);
  return {
    ...session,
    manches: [...session.manches, nouvelleManche(nombre, premier, alea)],
    etape: { phase: 'donne' },
  };
}

export function rejouer(session: SessionFilous, alea: Alea): SessionFilous {
  exigerPhase(session, 'fin');
  return demarrerSession(session.configuration, alea);
}

function nouvelleManche(nombre: number, premier: number, alea: Alea): Manche {
  return {
    premier,
    offres: tirerOffres(nombre, alea),
    contrats: personne(nombre),
    annonces: personne(nombre),
    plis: [],
    accusations: personne(nombre),
  };
}

/** Une place par joueur, encore vide. */
function personne(nombre: number): null[] {
  return Array.from({ length: nombre }, () => null);
}

function nombreDeJoueurs(session: SessionFilous): number {
  return session.configuration.prenoms.length;
}

/** Le suivant dans l'ordre du jeu, ou `null` après le dernier. */
function joueurSuivant(session: SessionFilous, joueur: number): number | null {
  const suivant = voisinDe(joueur, nombreDeJoueurs(session));
  return suivant === mancheEnCours(session).premier ? null : suivant;
}

function exigerJoueur(session: SessionFilous, joueur: number): void {
  if (session.configuration.prenoms[joueur] === undefined) {
    throw new ErreurJeu('CHOIX_INVALIDE');
  }
}

function remplacer<T>(liste: readonly T[], rang: number, valeur: T): T[] {
  return liste.map((element, index) => (index === rang ? valeur : element));
}

function aLEtape(session: SessionFilous, etape: Etape): SessionFilous {
  return { ...session, etape };
}

function avecLaManche(
  session: SessionFilous,
  changements: Partial<Manche>,
  etape: Etape,
): SessionFilous {
  const manche = { ...mancheEnCours(session), ...changements };
  return { ...session, manches: [...session.manches.slice(0, -1), manche], etape };
}
