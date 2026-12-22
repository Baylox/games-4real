import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HistoriqueService } from '../core/historique/historique.service';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { PalmaresService } from '../core/palmares/palmares.service';
import { desPointsSontMarques } from '../core/scores/scores';
import { ScoresService } from '../core/scores/scores.service';
import { ClassementComponent } from '../shared/ui/classement/classement.component';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { PartageClassementComponent } from '../shared/ui/partage-classement/partage-classement.component';
import { teinteDuPrenom } from '../shared/ui/teintes';
import { TitresSoireeComponent } from '../shared/ui/titres-soiree/titres-soiree.component';

/** Tout ce qui se compte d'une partie à l'autre, à l'écart des jeux : on y vient depuis l'accueil. */
@Component({
  selector: 'app-soiree',
  imports: [
    ClassementComponent,
    ConfirmationComponent,
    PartageClassementComponent,
    RouterLink,
    TitresSoireeComponent,
  ],
  templateUrl: './soiree.component.html',
  styleUrl: './soiree.component.scss',
  host: { class: 'ecran' },
})
export class SoireeComponent {
  private readonly historique = inject(HistoriqueService);
  private readonly injector = inject(Injector);
  private readonly joueurs = inject(JoueursService);
  private readonly palmares = inject(PalmaresService);
  private readonly scores = inject(ScoresService);
  private readonly titre = viewChild.required<ElementRef<HTMLElement>>('titre');

  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.couleurs(), ligne.prenom),
    })),
  );
  protected readonly soireeTerminable = computed(() => desPointsSontMarques(this.scores.scores()));
  protected readonly titres = this.historique.titres;
  protected readonly palmaresOuvert = computed(() => this.palmares.soirees().length > 0);
  protected readonly remiseAZeroDemandee = signal(false);

  protected remettreAZero(): void {
    this.scores.remettreAZero();
    this.historique.effacer();
    this.remiseAZeroDemandee.set(false);
    // Le classement et le bouton de remise à zéro disparaissent : le focus va au titre de la page.
    // Phase de lecture : la modale se ferme pendant la phase mixte, et tant qu'elle est ouverte,
    // le reste de la page ne peut pas prendre le focus.
    afterNextRender(
      { read: () => this.titre().nativeElement.focus() },
      { injector: this.injector },
    );
  }
}
