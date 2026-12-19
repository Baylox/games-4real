import { ErreurJeu } from './erreurs';
import { determinerVainqueur } from './vainqueur';
import type { Partie, Vainqueur } from './types';

export function resoudreDevinette(partie: Partie, motDevine: boolean): Partie {
  if (partie.statut !== 'attente-devinette') {
    throw new ErreurJeu('AUCUNE_DEVINETTE_EN_ATTENTE');
  }
  const vainqueur = motDevine ? campDuDevineur(partie) : determinerVainqueur(partie);
  return vainqueur === null
    ? { ...partie, statut: 'en-cours' }
    : { ...partie, statut: 'terminee', vainqueur };
}

/** La devinette revient au dernier éliminé : un intrus fait gagner son camp, le joueur sans mot gagne seul. */
function campDuDevineur(partie: Partie): Vainqueur {
  return partie.eliminations.at(-1)?.role === 'intrus' ? 'intrus' : 'sans-mot';
}

/**
 * Le mot doit être écrit sans faute ; seuls les majuscules et les espaces ne comptent pas.
 * Les apostrophes « ' », « ’ » et « ʼ » valent le même caractère : le clavier tape l’une ou
 * l’autre selon le téléphone.
 */
export function reponseJuste(reponse: string, motCivil: string): boolean {
  const ecrit = formeComparable(reponse);
  return ecrit !== '' && ecrit === formeComparable(motCivil);
}

function formeComparable(mot: string): string {
  return mot
    .normalize('NFC')
    .replace(/\s+/g, '')
    .replace(/[\u2019\u02bc]/g, "'")
    .toLocaleLowerCase('fr');
}
