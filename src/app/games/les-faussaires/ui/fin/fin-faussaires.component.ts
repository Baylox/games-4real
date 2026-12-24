import { Component, computed, input, output } from '@angular/core';
import { SacreComponent } from '../../../../shared/ui/sacre/sacre.component';
import type { Format } from '../../domaine/format';
import type { Camp } from '../../domaine/types';
import type { JourneeRacontee, JoueurVisible, TelegrammeRaconte } from '../../session/lecture';
import {
  chapeauFin,
  libelleAuteurs,
  libelleCamp,
  libelleNuit,
  texteDesPlusCrus,
  texteDuFaux,
  titreFin,
} from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

/** La partie à livre ouvert : les faussaires, les télégrammes truqués et par qui, nuit après nuit. */
@Component({
  selector: 'app-fin-faussaires',
  imports: [SacreComponent],
  templateUrl: './fin-faussaires.component.html',
  styleUrl: './fin-faussaires.component.scss',
  host: { class: 'ecran' },
})
export class FinFaussairesComponent {
  readonly vainqueur = input.required<Camp>();
  readonly faussaires = input.required<readonly JoueurAffiche[]>();
  readonly honnetes = input.required<readonly JoueurAffiche[]>();
  readonly journees = input.required<readonly JourneeRacontee[]>();
  readonly plusCrus = input.required<readonly { readonly prenom: string; readonly camp: Camp }[]>();
  readonly fois = input.required<number>();
  readonly format = input.required<Format>();

  readonly rejouer = output<void>();
  readonly accueil = output<void>();

  protected readonly teintes = computed(() =>
    (this.vainqueur() === 'honnete' ? this.honnetes() : this.faussaires()).map(
      ({ teinte }) => teinte,
    ),
  );
  protected readonly titre = computed(() => titreFin(this.vainqueur(), this.format()));
  protected readonly chapeau = computed(() => chapeauFin(this.nomsDe(this.faussaires())));
  protected readonly texteDesPlusCrus = computed(() =>
    texteDesPlusCrus(this.plusCrus(), this.fois(), this.format().nombreDeFaussaires),
  );

  protected readonly libelleNuit = libelleNuit;
  protected readonly libelleCamp = libelleCamp;
  protected readonly texteDuFaux = texteDuFaux;
  protected readonly libelleAuteurs = libelleAuteurs;

  protected fauxDe(journee: JourneeRacontee): readonly TelegrammeRaconte[] {
    return journee.telegrammes.filter((telegramme) => telegramme.truque);
  }

  protected nomsDe(joueurs: readonly JoueurVisible[]): string[] {
    return joueurs.map((joueur) => joueur.prenom);
  }
}
