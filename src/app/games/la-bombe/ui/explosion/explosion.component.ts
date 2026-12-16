import { afterNextRender, Component, computed, input, output } from '@angular/core';
import {
  consigneApresExplosion,
  libelleManche,
  libelleSuiteExplosion,
  pointsDeLaManche,
  texteExplosion,
  titreExplosion,
} from '../libelles';

/** La bombe a explosé : un écran que toute la table comprend d'un coup d'œil. */
@Component({
  selector: 'app-explosion',
  templateUrl: './explosion.component.html',
  styleUrl: './explosion.component.scss',
  host: { class: 'ecran' },
})
export class ExplosionComponent {
  readonly perdant = input.required<string>();
  readonly gagnants = input.required<readonly string[]>();
  readonly points = input.required<number>();
  readonly derniere = input.required<boolean>();
  readonly manche = input.required<number>();
  readonly manches = input.required<number>();

  /** Émis une seule fois, quand l'écran apparaît : c'est le moment du « boum » et de la vibration. */
  readonly explose = output<void>();
  readonly suite = output<void>();

  protected readonly titre = titreExplosion();
  protected readonly texte = computed(() => texteExplosion(this.perdant()));
  protected readonly pointsDeLaManche = computed(() =>
    pointsDeLaManche(this.gagnants(), this.points()),
  );
  protected readonly consigne = computed(() =>
    consigneApresExplosion(this.perdant(), this.derniere()),
  );
  protected readonly libelleSuite = computed(() => libelleSuiteExplosion(this.derniere()));
  protected readonly libelleManche = computed(() => libelleManche(this.manche(), this.manches()));

  constructor() {
    afterNextRender(() => this.explose.emit());
  }
}
