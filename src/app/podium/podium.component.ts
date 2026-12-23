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
import { Router, RouterLink } from '@angular/router';
import { ALEA } from '../core/alea.token';
import { HistoriqueService } from '../core/historique/historique.service';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { PalmaresService } from '../core/palmares/palmares.service';
import { ScoresService } from '../core/scores/scores.service';
import { ClassementComponent } from '../shared/ui/classement/classement.component';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { formaterPoints } from '../shared/ui/format';
import { CarteComponent } from '../shared/ui/carte/carte.component';
import { PartageClassementComponent } from '../shared/ui/partage-classement/partage-classement.component';
import { teinteDuPrenom } from '../shared/ui/teintes';
import { TitresSoireeComponent } from '../shared/ui/titres-soiree/titres-soiree.component';
import donnees from './data/gages.json';
import { empanDuPrenom, lettresDuPrenom } from './empan';
import { derniersDuClassement, libelleDuTirage, tirerUnGage, titreDuGage } from './gage';
import { libelleDeLaMarche, repartirSurLePodium } from './marches';

const GAGES: readonly string[] = donnees.gages;

@Component({
  selector: 'app-podium',
  imports: [
    ClassementComponent,
    ConfirmationComponent,
    CarteComponent,
    PartageClassementComponent,
    RouterLink,
    TitresSoireeComponent,
  ],
  templateUrl: './podium.component.html',
  styleUrl: './podium.component.scss',
  host: { class: 'ecran' },
})
export class PodiumComponent {
  private readonly alea = inject(ALEA);
  private readonly injector = inject(Injector);
  private readonly historique = inject(HistoriqueService);
  private readonly joueurs = inject(JoueursService);
  private readonly palmares = inject(PalmaresService);
  private readonly routeur = inject(Router);
  private readonly scores = inject(ScoresService);

  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.couleurs(), ligne.prenom),
      empan: empanDuPrenom(ligne.prenom),
      lettres: lettresDuPrenom(ligne.prenom),
    })),
  );
  private readonly podium = computed(() => repartirSurLePodium(this.classement()));
  protected readonly marches = computed(() =>
    this.podium().marches.map((marche) => ({
      ...marche,
      libelle: libelleDeLaMarche(marche.rang, marche.joueurs.length, marche.points),
      points: formaterPoints(marche.points),
    })),
  );
  protected readonly suite = computed(() => this.podium().suite);
  protected readonly titres = this.historique.titres;
  protected readonly nouvelleSoireeDemandee = signal(false);

  /** Les derniers du classement, à qui revient le gage : personne si tout le monde est à égalité. */
  protected readonly derniers = computed(() => derniersDuClassement(this.classement()));
  protected readonly libelleDuTirage = computed(() => libelleDuTirage(this.derniers()));
  protected readonly titreDuGage = computed(() => titreDuGage(this.derniers()));
  private readonly gagesSortis = signal<readonly string[]>([]);
  protected readonly gage = computed(() => this.gagesSortis().at(-1) ?? null);
  protected readonly resteDesGages = computed(() => this.gagesSortis().length < GAGES.length);
  private readonly finDesGages = viewChild<ElementRef<HTMLElement>>('finDesGages');

  protected tirerUnGage(): void {
    const gage = tirerUnGage(GAGES, this.gagesSortis(), this.alea);
    if (gage !== null) {
      this.gagesSortis.update((sortis) => [...sortis, gage]);
      if (!this.resteDesGages()) {
        // Le bouton de tirage disparaît : sans cela, le focus retomberait sur la page.
        afterNextRender(
          { write: () => this.finDesGages()?.nativeElement.focus() },
          { injector: this.injector },
        );
      }
    }
  }

  protected async commencerUneNouvelleSoiree(): Promise<void> {
    this.nouvelleSoireeDemandee.set(false);
    this.palmares.archiver(this.scores.scores(), this.historique.parties());
    this.scores.remettreAZero();
    this.historique.effacer();
    await this.routeur.navigate(['/']);
  }
}
