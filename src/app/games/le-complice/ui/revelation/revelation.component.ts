import { afterNextRender, Component, computed, input, output } from '@angular/core';
import { formaterPoints } from '../../../../shared/ui/format';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { JoueurDevoile } from '../../session/lecture';
import {
  detailDesPoints,
  libelleManche,
  libelleSuiteRevelation,
  texteRevelation,
  titreRevelation,
} from '../libelles';
import type { AvecTeinte, JoueurAffiche } from '../vue-partie';

/** Le complice est dévoilé, avec les votes et les points de la manche. */
@Component({
  selector: 'app-revelation',
  imports: [PapilloteComponent],
  templateUrl: './revelation.component.html',
  styleUrl: './revelation.component.scss',
  host: { class: 'ecran' },
})
export class RevelationComponent {
  readonly complice = input.required<JoueurAffiche>();
  readonly voix = input.required<number>();
  readonly autres = input.required<number>();
  readonly demasque = input.required<boolean>();
  readonly joueurs = input.required<readonly AvecTeinte<JoueurDevoile>[]>();
  readonly total = input.required<number>();
  readonly derniere = input.required<boolean>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  /** Émis une seule fois, quand l'écran apparaît : c'est le moment du son et de la vibration. */
  readonly revele = output<void>();
  readonly suite = output<void>();

  protected readonly titre = computed(() => titreRevelation(this.complice().prenom));
  protected readonly texte = computed(() =>
    texteRevelation(this.complice().prenom, this.voix(), this.autres(), this.demasque()),
  );
  protected readonly libelleSuite = computed(() => libelleSuiteRevelation(this.derniere()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));

  protected readonly formaterPoints = formaterPoints;

  constructor() {
    afterNextRender(() => this.revele.emit());
  }

  protected detail(joueur: JoueurDevoile): string {
    return detailDesPoints(joueur, joueur.suspect.prenom, this.total());
  }
}
