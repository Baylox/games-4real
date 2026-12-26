import type { Paire } from '../../domaine/types';
import {
  LONGUEUR_MAXIMALE_MOT_FAMILLE,
  MAXIMUM_PAIRES_FAMILLE,
  type CodeErreurMotsFamille,
} from '../../session/mots-famille';

export const AVERTISSEMENT_MOTS_FAMILLE =
  'Celui qui écrit les mots les connaît : confie-les plutôt à quelqu’un qui ne joue pas.';

/** `paireExistante` : la paire déjà écrite, nommée dans le message d'un doublon. */
export function messageErreurMotsFamille(
  code: CodeErreurMotsFamille,
  paireExistante: Paire | null,
): string {
  switch (code) {
    case 'MOT_VIDE':
      return 'Écris un mot.';
    case 'MOT_TROP_LONG':
      return `Choisis un mot de ${LONGUEUR_MAXIMALE_MOT_FAMILLE} caractères au plus.`;
    case 'TROP_DE_MOTS':
      return 'Trois mots au plus, comme « Galette des rois ».';
    case 'MOTS_IDENTIQUES':
      return 'C’est deux fois le même mot. Écris-en un proche, mais différent.';
    case 'PAIRE_EN_DOUBLE':
      return paireExistante === null
        ? 'Cette paire est déjà dans ta liste.'
        : `La paire ${textePaire(paireExistante)} est déjà dans ta liste.`;
    case 'TROP_DE_PAIRES':
      return `Tu as ${MAXIMUM_PAIRES_FAMILLE} paires, le maximum. Retire une paire pour en ajouter une autre.`;
  }
}

/** Un mot vide n'est signalé qu'après une tentative d'ajout. */
export function refusVisible<C extends CodeErreurMotsFamille>(
  code: C | null,
  tentative: boolean,
): C | null {
  return code === 'MOT_VIDE' && !tentative ? null : code;
}

export function libelleRetrait(paire: Paire): string {
  return `Retirer la paire ${textePaire(paire)}`;
}

export function annonceAjout(paire: Paire): string {
  return `Paire ${textePaire(paire)} ajoutée.`;
}

export function annonceRetrait(paire: Paire): string {
  return `Paire ${textePaire(paire)} retirée.`;
}

export function compteDePaires(nombre: number): string {
  return `${nombre} ${nombre > 1 ? 'paires' : 'paire'}`;
}

function textePaire([premier, second]: Paire): string {
  return `${premier} / ${second}`;
}
