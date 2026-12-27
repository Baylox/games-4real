import { computed, inject, Injectable, signal, type Provider } from '@angular/core';
import { StockageService } from '../../../core/stockage/stockage.service';
import { ALIBIS_A_EMPORTER } from '../../../core/transfert/alibis-a-emporter.token';
import type { AlibisAEmporter, FusionDesAlibis } from '../../../core/transfert/transfert';
import {
  ajouterAlibiFamille,
  alibisFamilleEnregistres,
  ErreurAlibisFamille,
  fusionnerAlibisFamille,
  lireAlibisFamille,
  MAXIMUM_ALIBIS_FAMILLE,
  retirerAlibiFamille,
  type CodeErreurAlibiFamille,
} from '../session/alibis-famille';
import { CLE_ALIBIS_FAMILLE_COMPLICES } from '../session/cles';

/**
 * Les alibis écrits par la famille pour Les complices, gardés sur l'appareil. Partagé par l'écran
 * qui les écrit et par la configuration, qui ne propose l'option qu'à partir du premier. Fourni
 * aussi dès le démarrage pour « Changer de téléphone » : il tire donc la petite liste des alibis
 * du jeu (`alibis.json`, sans les questions), qui sert à écarter un alibi apporté que le jeu a déjà.
 */
@Injectable({ providedIn: 'root' })
export class AlibisFamilleService implements AlibisAEmporter {
  private readonly stockage = inject(StockageService);
  private readonly etat = signal<readonly string[]>(alibisFamilleEnregistres(this.stockage));

  readonly alibis = this.etat.asReadonly();
  readonly complet = computed(() => this.etat().length >= MAXIMUM_ALIBIS_FAMILLE);

  /** Ajoute l'alibi, ou rend la raison du refus sans rien changer. */
  ajouter(candidat: string): CodeErreurAlibiFamille | null {
    try {
      this.enregistrer(ajouterAlibiFamille(this.etat(), candidat));
      return null;
    } catch (erreur) {
      if (erreur instanceof ErreurAlibisFamille) {
        return erreur.code;
      }
      throw erreur;
    }
  }

  /** Relit des alibis venus d'un autre téléphone, en écartant ceux qui ne sont pas permis. */
  lire(valeur: unknown): string[] {
    return lireAlibisFamille(valeur);
  }

  /** Ajoute des alibis venus d'un autre téléphone, sans doublon et dans la limite permise. */
  fusionner(apportes: readonly string[]): FusionDesAlibis {
    const fusion = fusionnerAlibisFamille(this.etat(), apportes);
    this.enregistrer(fusion.alibis);
    return fusion;
  }

  retirer(position: number): void {
    this.enregistrer(retirerAlibiFamille(this.etat(), position));
  }

  private enregistrer(alibis: readonly string[]): void {
    this.etat.set(alibis);
    this.stockage.ecrire(CLE_ALIBIS_FAMILLE_COMPLICES, alibis);
  }
}

/** Les alibis de la famille des Complices voyagent avec le volet « Changer de téléphone ». */
export function fournirAlibisFamilleAuTransfert(): Provider {
  return { provide: ALIBIS_A_EMPORTER, useExisting: AlibisFamilleService };
}
