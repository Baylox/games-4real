import type { Historique } from '../historique/historique';
import { memePrenom } from '../joueurs/joueurs';
import {
  classement,
  desPointsSontMarques,
  type LigneClassement,
  type Scores,
} from '../scores/scores';

/** Nombre de parties d'un jeu pendant une soirée. */
export interface PartiesDuJeu {
  /** Identifiant du jeu, celui du registre ; un jeu retiré depuis peut y figurer. */
  readonly jeu: string;
  readonly nombre: number;
}

/** Une soirée terminée, telle qu'elle reste au palmarès. */
export interface SoireeArchivee {
  /** Heure de la fin de soirée, en millisecondes. */
  readonly date: number;
  readonly classement: readonly LigneClassement[];
  readonly parties: readonly PartiesDuJeu[];
}

/** Les soirées passées, de la plus récente à la plus ancienne. */
export type Palmares = readonly SoireeArchivee[];

export interface LigneVictoires {
  readonly rang: number;
  readonly prenom: string;
  readonly victoires: number;
}

export const CLE_PALMARES = 'palmares';

export const PALMARES_VIDE: Palmares = Object.freeze([]);

/** Au-delà, les plus anciennes soirées s'effacent : le `localStorage` n'est pas extensible. */
export const MAXIMUM_SOIREES = 30;

export function compterLesParties(historique: Historique): PartiesDuJeu[] {
  return historique.reduce<PartiesDuJeu[]>((comptes, partie) => {
    const compte = comptes.find((candidat) => candidat.jeu === partie.jeu);
    return compte === undefined
      ? [...comptes, { jeu: partie.jeu, nombre: 1 }]
      : comptes.map((candidat) =>
          candidat === compte ? { jeu: compte.jeu, nombre: compte.nombre + 1 } : candidat,
        );
  }, []);
}

/** Met la soirée qui se termine en tête du palmarès ; une soirée sans aucun point n'y entre pas. */
export function archiverLaSoiree(
  palmares: Palmares,
  scores: Scores,
  historique: Historique,
  date: number,
): SoireeArchivee[] {
  if (!desPointsSontMarques(scores)) {
    return [...palmares];
  }
  const soiree: SoireeArchivee = {
    date,
    classement: classement(scores),
    parties: compterLesParties(historique),
  };
  return [soiree, ...palmares].slice(0, MAXIMUM_SOIREES);
}

/** Soirées gagnées par prénom : chacun des premiers ex æquo compte une victoire. */
export function tableauDesVictoires(palmares: Palmares): LigneVictoires[] {
  const comptes = palmares
    .flatMap((soiree) => soiree.classement.filter((ligne) => ligne.rang === 1))
    .reduce<{ prenom: string; victoires: number }[]>((cumul, gagnant) => {
      const connu = cumul.find((ligne) => memePrenom(ligne.prenom, gagnant.prenom));
      return connu === undefined
        ? [...cumul, { prenom: gagnant.prenom.trim(), victoires: 1 }]
        : cumul.map((ligne) =>
            ligne === connu ? { prenom: ligne.prenom, victoires: ligne.victoires + 1 } : ligne,
          );
    }, []);
  const tries = comptes.sort(
    (a, b) => b.victoires - a.victoires || a.prenom.localeCompare(b.prenom, 'fr'),
  );
  return tries.map((ligne) => ({
    rang: 1 + tries.findIndex((autre) => autre.victoires === ligne.victoires),
    prenom: ligne.prenom,
    victoires: ligne.victoires,
  }));
}

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === 'object' && valeur !== null;

function estLigneClassement(valeur: unknown): valeur is LigneClassement {
  if (!estObjet(valeur)) {
    return false;
  }
  const { rang, prenom, points } = valeur;
  return (
    Number.isInteger(rang) &&
    Number(rang) >= 1 &&
    typeof prenom === 'string' &&
    prenom.trim() !== '' &&
    typeof points === 'number' &&
    Number.isFinite(points) &&
    points >= 0
  );
}

function estPartiesDuJeu(valeur: unknown): valeur is PartiesDuJeu {
  if (!estObjet(valeur)) {
    return false;
  }
  const { jeu, nombre } = valeur;
  return typeof jeu === 'string' && Number.isInteger(nombre) && Number(nombre) >= 1;
}

function estSoireeArchivee(valeur: unknown): valeur is SoireeArchivee {
  if (!estObjet(valeur)) {
    return false;
  }
  const { date, classement: lignes, parties } = valeur;
  return (
    typeof date === 'number' &&
    Number.isFinite(date) &&
    Array.isArray(lignes) &&
    lignes.length > 0 &&
    lignes.every(estLigneClassement) &&
    Array.isArray(parties) &&
    parties.every(estPartiesDuJeu)
  );
}

/** Relit le palmarès stocké : une soirée illisible est ignorée, les autres restent. */
export function lirePalmares(valeur: unknown): SoireeArchivee[] {
  if (!Array.isArray(valeur)) {
    return [];
  }
  return valeur
    .filter(estSoireeArchivee)
    .sort((a, b) => b.date - a.date)
    .slice(0, MAXIMUM_SOIREES);
}
