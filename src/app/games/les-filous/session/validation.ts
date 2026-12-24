import { validerConfiguration } from '../domaine/configuration';
import { CONTRATS, PLIS_PAR_MANCHE } from '../domaine/contrats';
import type { Configuration, Contrat } from '../domaine/types';
import { ordreDeJeu, partieJouee } from './session';
import { VERSION_SESSION, type Manche, type SessionFilous } from './types';

type Objet = Record<string, unknown>;

export function estSessionFilous(valeur: unknown): valeur is SessionFilous {
  if (
    !estObjet(valeur) ||
    valeur['version'] !== VERSION_SESSION ||
    !estConfiguration(valeur['configuration']) ||
    !Array.isArray(valeur['manches']) ||
    valeur['manches'].length === 0 ||
    !estObjet(valeur['etape'])
  ) {
    return false;
  }
  const nombre = valeur['configuration'].prenoms.length;
  if (!valeur['manches'].every((manche) => estManche(manche, nombre))) {
    return false;
  }
  const session = valeur as unknown as SessionFilous;
  return (
    session.manches.slice(0, -1).every((manche) => avancement(manche, 'complete')) &&
    estEtapeCoherente(session)
  );
}

/** Chaque étape suppose ce qui la précède : autant de choix et d'accusations que de joueurs passés. */
function estEtapeCoherente(session: SessionFilous): boolean {
  const manche = session.manches[session.manches.length - 1];
  const ordre = ordreDeJeu(session);
  const etape: Objet = { ...session.etape };
  const rang = ordre.indexOf(etape['joueur'] as number);
  const passes = (liste: readonly unknown[], combien: number): boolean =>
    ordre.every((id, place) => (liste[id] !== null) === place < combien);
  // Sans annonces notées, la manche date d'avant : elle se finit avec l'ancien décompte.
  const { annonces } = manche;
  if (annonces !== undefined) {
    const notees = annonces.filter((annonce) => annonce !== null).length;
    const avantLesAnnonces = etape['phase'] === 'donne' || etape['phase'] === 'choix';
    const attendues = avantLesAnnonces ? 0 : ordre.length;
    if (!passes(annonces, etape['phase'] === 'annonces' ? notees : attendues)) {
      return false;
    }
  }
  switch (etape['phase']) {
    case 'donne':
      return avancement(manche, 'vierge');
    case 'choix':
      return (
        rang >= 0 &&
        passes(manche.contrats, rang) &&
        passes(manche.accusations, 0) &&
        manche.plis.length === 0
      );
    case 'annonces':
      return avancement(manche, 'choisie') && manche.plis.length === 0;
    case 'plis':
      return avancement(manche, 'choisie') && manche.plis.length < PLIS_PAR_MANCHE;
    case 'compte':
    case 'debat':
      return avancement(manche, 'choisie') && manche.plis.length === PLIS_PAR_MANCHE;
    case 'accusation':
      return (
        rang >= 0 &&
        passes(manche.contrats, ordre.length) &&
        passes(manche.accusations, rang) &&
        manche.plis.length === PLIS_PAR_MANCHE
      );
    case 'soupcons':
    case 'revelation':
      return rang >= 0 && avancement(manche, 'complete');
    case 'bilan':
      return avancement(manche, 'complete');
    case 'fin':
      return avancement(manche, 'complete') && partieJouee(session);
    default:
      return false;
  }
}

function avancement(manche: Manche, etat: 'vierge' | 'choisie' | 'complete'): boolean {
  const toutes = (liste: readonly unknown[]): boolean => liste.every((element) => element !== null);
  const aucune = (liste: readonly unknown[]): boolean => liste.every((element) => element === null);
  switch (etat) {
    case 'vierge':
      return aucune(manche.contrats) && aucune(manche.accusations) && manche.plis.length === 0;
    case 'choisie':
      return toutes(manche.contrats) && aucune(manche.accusations);
    case 'complete':
      return (
        toutes(manche.contrats) &&
        toutes(manche.annonces ?? []) &&
        toutes(manche.accusations) &&
        manche.plis.length === PLIS_PAR_MANCHE
      );
  }
}

function estConfiguration(valeur: unknown): valeur is Configuration {
  if (
    !estObjet(valeur) ||
    !Array.isArray(valeur['prenoms']) ||
    !valeur['prenoms'].every((prenom) => typeof prenom === 'string')
  ) {
    return false;
  }
  try {
    validerConfiguration(valeur as unknown as Configuration);
    return true;
  } catch {
    return false;
  }
}

function estManche(valeur: unknown, nombre: number): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const { premier, offres, contrats, annonces, plis, accusations } = valeur;
  return (
    estPosition(premier, nombre) &&
    Array.isArray(plis) &&
    plis.length <= PLIS_PAR_MANCHE &&
    plis.every((gagnant) => estPosition(gagnant, nombre)) &&
    Array.isArray(offres) &&
    offres.length === nombre &&
    offres.every(
      (offre) =>
        Array.isArray(offre) &&
        offre.length === 2 &&
        offre.every(estContrat) &&
        offre[0] !== offre[1],
    ) &&
    Array.isArray(contrats) &&
    contrats.length === nombre &&
    contrats.every((contrat, id) => contrat === null || offres[id].includes(contrat)) &&
    (annonces === undefined ||
      (Array.isArray(annonces) &&
        annonces.length === nombre &&
        annonces.every((annonce) => annonce === null || estContrat(annonce)))) &&
    Array.isArray(accusations) &&
    accusations.length === nombre &&
    accusations.every(
      (accusation, id) => accusation === null || estAccusation(accusation, id, nombre),
    )
  );
}

function estAccusation(valeur: unknown, accusateur: number, nombre: number): boolean {
  if (!estObjet(valeur)) {
    return false;
  }
  const { cible, contrat } = valeur;
  return estPosition(cible, nombre) && cible !== accusateur && estContrat(contrat);
}

function estContrat(valeur: unknown): valeur is Contrat {
  return CONTRATS.includes(valeur as Contrat);
}

function estObjet(valeur: unknown): valeur is Objet {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function estPosition(valeur: unknown, nombre: number): valeur is number {
  return Number.isInteger(valeur) && (valeur as number) >= 0 && (valeur as number) < nombre;
}
