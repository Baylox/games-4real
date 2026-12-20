import { Component, computed, input, output } from '@angular/core';
import {
  annonceExAequo,
  consigneApresExplosion,
  libelleManche,
  libelleSuiteExplosion,
  pointsDeLaManche,
  sortieDuDepartage,
  suiteDuDepartage,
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
  /** Manche de départage : ceux qui restent en lice après l'explosion. */
  readonly departage = input<readonly string[] | undefined>(undefined);
  /** Dernière manche prévue finie sur des ex æquo en tête, qui vont se départager. */
  readonly exAequo = input<readonly string[] | undefined>(undefined);

  readonly suite = output<void>();

  protected readonly titre = titreExplosion();
  protected readonly texte = computed(() => texteExplosion(this.perdant()));
  /** Une manche de départage ne rapporte aucun point : l'écran dit qui en sort. */
  protected readonly pointsDeLaManche = computed(() =>
    this.departage() === undefined
      ? pointsDeLaManche(this.gagnants(), this.points())
      : sortieDuDepartage(this.perdant()),
  );
  protected readonly consigne = computed(() => {
    const departage = this.departage();
    const exAequo = this.exAequo();
    if (departage !== undefined) {
      return suiteDuDepartage(departage);
    }
    if (exAequo !== undefined) {
      return annonceExAequo(exAequo);
    }
    return consigneApresExplosion(this.perdant(), this.derniere());
  });
  protected readonly libelleSuite = computed(() => libelleSuiteExplosion(this.derniere()));
  protected readonly libelleManche = computed(() =>
    libelleManche(this.manche(), this.manches(), this.departage() !== undefined),
  );
}
