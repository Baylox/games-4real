import { memePrenom } from '../../core/joueurs/joueurs';
import type { IssueDuPartage } from '../../core/partage/partage';
import type { CodeErreurTransfert, FusionDesMots, Reglages } from '../../core/transfert/transfert';
import { MAXIMUM_PAIRES_FAMILLE } from '../../games/intrus/session/mots-famille';
import { formaterJoueurs, listerPrenoms } from '../../shared/ui/format';

const RIEN_N_A_CHANGE = 'Rien n’a changé sur ce téléphone.';

function nombreDeJoueurs(nombre: number): string {
  return nombre === 0 ? 'aucun joueur' : formaterJoueurs(nombre);
}

function nombreDePaires(nombre: number, adjectif = ''): string {
  if (nombre === 0) {
    return `aucune ${adjectif}paire de mots`;
  }
  const accord = nombre > 1 ? 's' : '';
  return `${nombre} ${adjectif.replace(' ', `${accord} `)}paire${accord} de mots`;
}

/** Ce que le texte collé apporte : « 6 joueurs, 12 paires de mots ». */
export function apercuDesReglages(reglages: Reglages): string {
  return `${nombreDeJoueurs(reglages.joueurs.length)}, ${nombreDePaires(reglages.motsFamille.length)}`;
}

export function messageErreurTransfert(code: CodeErreurTransfert): string {
  switch (code) {
    case 'TEXTE_VIDE':
      return 'Colle d’abord le texte copié sur l’autre téléphone.';
    case 'TEXTE_INCONNU':
      return `Ce texte ne vient pas de Papillotes. Sur l’autre téléphone, touche « Copier mes réglages ». ${RIEN_N_A_CHANGE}`;
    case 'VERSION_INCONNUE':
      return `Ce texte vient d’une autre version de Papillotes. Mets le site à jour sur les deux téléphones, puis recopie-le. ${RIEN_N_A_CHANGE}`;
    case 'TEXTE_ABIME':
      return `Ce texte est abîmé ou incomplet. Recopie-le en entier, sans rien y changer. ${RIEN_N_A_CHANGE}`;
  }
}

/** Ce qu'on dit après « Copier mes réglages », ou `null` s'il n'y a rien à dire. */
export function messageDeCopie(issue: IssueDuPartage): string | null {
  switch (issue) {
    case 'copie':
      return 'Réglages copiés. Sur l’autre téléphone, colle-les dans ce même volet.';
    case 'partage':
      return 'Réglages envoyés. Sur l’autre téléphone, colle-les dans ce même volet.';
    case 'annule':
      return null;
    case 'indisponible':
      return 'Ce téléphone ne sait pas copier tout seul. Copie le texte ci-dessous à la main.';
  }
}

/** Le texte de la confirmation, quand des joueurs sont déjà inscrits sur ce téléphone. */
export function texteDeConfirmation(
  actuels: readonly string[],
  apportes: readonly string[],
): string {
  const remplacement =
    'Les joueurs collés remplacent ceux de ce téléphone. Les mots de la famille s’ajoutent à ceux déjà là.';
  const partants = actuels.filter((prenom) => !apportes.some((autre) => memePrenom(autre, prenom)));
  if (partants.length === 0) {
    return remplacement;
  }
  const verbe = partants.length > 1 ? 'quittent' : 'quitte';
  return `${remplacement} ${listerPrenoms(partants)} ${verbe} aussi le classement.`;
}

/** Le message une fois les réglages repris. */
export function bilanDeLaReprise(
  joueurs: number,
  fusion: Pick<FusionDesMots, 'ajoutees' | 'deja' | 'enTrop'>,
): string {
  const deja = fusion.deja > 0 ? ` (${fusion.deja} déjà là)` : '';
  const bilan = `C’est repris : ${nombreDeJoueurs(joueurs)}, ${nombreDePaires(fusion.ajoutees, 'nouvelle ')}${deja}.`;
  if (fusion.enTrop === 0) {
    return bilan;
  }
  const pluriel = fusion.enTrop > 1;
  return `${bilan} ${fusion.enTrop} paire${pluriel ? 's' : ''} n’${pluriel ? 'ont' : 'a'} pas trouvé de place : ${MAXIMUM_PAIRES_FAMILLE} paires au plus.`;
}
