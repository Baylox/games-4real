import { computed, inject, Injectable, signal, type Provider } from '@angular/core';
import { StockageService } from '../../../core/stockage/stockage.service';
import { MOTS_A_EMPORTER } from '../../../core/transfert/mots-a-emporter.token';
import type { FusionDesMots, MotsAEmporter } from '../../../core/transfert/transfert';
import type { Paire } from '../domaine/types';
import { CLE_MOTS_FAMILLE_INTRUS } from '../session/cles';
import { DONNEES_INTRUS } from '../session/donnees';
import {
  ajouterPaireFamille,
  donneesAvecFamille,
  ErreurMotsFamille,
  fusionnerMotsFamille,
  lirePairesFamille,
  MAXIMUM_PAIRES_FAMILLE,
  retirerPaireFamille,
  type CodeErreurMotsFamille,
} from '../session/mots-famille';

/** Tout ce qui est enregistré se relit : `lirePairesFamille` trie ensuite ce qui est valide. */
const estQuelconque = (valeur: unknown): valeur is unknown => valeur !== undefined;

/** Les paires écrites par la famille, gardées sur l'appareil. */
@Injectable({ providedIn: 'root' })
export class MotsFamilleService implements MotsAEmporter {
  private readonly stockage = inject(StockageService);
  private readonly etat = signal<readonly Paire[]>(
    lirePairesFamille(this.stockage.lire<unknown>(CLE_MOTS_FAMILLE_INTRUS, null, estQuelconque)),
  );

  readonly paires = this.etat.asReadonly();
  readonly complet = computed(() => this.etat().length >= MAXIMUM_PAIRES_FAMILLE);
  /** Les mots du jeu et, dès qu'il y a une paire, la catégorie « Mots de la famille ». */
  readonly donnees = computed(() => donneesAvecFamille(DONNEES_INTRUS, this.etat()));

  ajouter(premier: string, second: string): CodeErreurMotsFamille | null {
    try {
      this.enregistrer(ajouterPaireFamille(this.etat(), premier, second));
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurMotsFamille) {
        return erreur.code;
      }
      throw erreur;
    }
  }

  /** Relit des paires venues d'un autre téléphone, en écartant celles qui ne sont pas permises. */
  lire(valeur: unknown): Paire[] {
    return lirePairesFamille(valeur);
  }

  /** Ajoute des paires venues d'un autre téléphone, sans doublon et dans la limite permise. */
  fusionner(apportees: readonly Paire[]): FusionDesMots {
    const fusion = fusionnerMotsFamille(this.etat(), apportees);
    this.enregistrer(fusion.paires);
    return fusion;
  }

  retirer(position: number): void {
    this.enregistrer(retirerPaireFamille(this.etat(), position));
  }

  private enregistrer(paires: readonly Paire[]): void {
    this.etat.set(paires);
    this.stockage.ecrire(CLE_MOTS_FAMILLE_INTRUS, paires);
  }
}

/** Les mots de la famille de L'intrus voyagent avec le volet « Changer de téléphone ». */
export function fournirMotsFamilleAuTransfert(): Provider {
  return { provide: MOTS_A_EMPORTER, useExisting: MotsFamilleService };
}
