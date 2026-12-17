import { secondeDuBip } from '../domaine/temps';
import type { Joueur } from '../domaine/types';

/**
 * Le bip des 10 dernières secondes, une seule fois par seconde : la pendule se redessine au
 * dixième, et « Pause » puis « Reprendre » ne doit pas rebiper la même seconde. Chaque changement
 * de tour réarme le compte. Partagé par les jeux d'échecs.
 */
export class SuiviDesBips {
  /** Le dernier bip joué : le joueur au trait et la seconde. */
  private dernier: string | null = null;
  private dernierAuTrait: Joueur | null = null;

  /** Vrai s'il faut biper maintenant : il reste `restant` millisecondes à `joueur`, au trait. */
  aBiper(joueur: Joueur, restant: number): boolean {
    if (joueur !== this.dernierAuTrait) {
      this.dernierAuTrait = joueur;
      this.dernier = null;
    }
    const seconde = secondeDuBip(restant);
    const bip = seconde === null ? null : `${joueur}:${seconde}`;
    if (bip === null || bip === this.dernier) {
      return false;
    }
    this.dernier = bip;
    return true;
  }

  /** Une nouvelle partie commence : le compte repart de zéro. */
  rearmer(): void {
    this.dernier = null;
    this.dernierAuTrait = null;
  }
}
