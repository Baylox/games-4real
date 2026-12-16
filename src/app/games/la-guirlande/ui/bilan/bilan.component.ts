import { Component, computed, input, output } from '@angular/core';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import {
  consigneBilan,
  libelleJustes,
  libelleManche,
  libelleSuiteBilan,
  texteBilan,
  titreBilan,
} from '../libelles';
import type { LigneDeMancheAffichee } from '../vue-partie';

/** La manche est finie : le dernier en lice, et ce que chacun a marqué. */
@Component({
  selector: 'app-bilan-guirlande',
  imports: [PapilloteComponent],
  templateUrl: './bilan.component.html',
  styleUrl: './bilan.component.scss',
  host: { class: 'ecran' },
})
export class BilanGuirlandeComponent {
  readonly dernier = input.required<string>();
  readonly longueur = input.required<number>();
  readonly joueurs = input.required<readonly LigneDeMancheAffichee[]>();
  readonly derniere = input.required<boolean>();
  /** Qui ouvre la manche suivante, `null` après la dernière. */
  readonly ouvreur = input.required<string | null>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  readonly suite = output<void>();

  protected readonly titre = computed(() => titreBilan(this.dernier()));
  protected readonly texte = computed(() => texteBilan(this.longueur()));
  protected readonly consigne = computed(() =>
    consigneBilan(this.ouvreur() ?? '', this.derniere()),
  );
  protected readonly libelleSuite = computed(() => libelleSuiteBilan(this.derniere()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));

  protected readonly libelleJustes = libelleJustes;
  protected readonly formaterPoints = formaterPoints;
}
