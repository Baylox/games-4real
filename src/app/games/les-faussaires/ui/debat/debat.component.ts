import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Format } from '../../domaine/format';
import type { FauxAnnonces } from '../../domaine/nuit';
import type { Bilan } from '../../domaine/vote';
import type { JoueurRevele } from '../../session/lecture';
import type { SuiteDuDebat } from '../../session/types';
import {
  annonceDuMatin,
  chapeauDebat,
  libelleApresDebat,
  libelleCamp,
  libelleJour,
  libelleTempsRestant,
  messageFinDuDebat,
  ouEnEstLaPartie,
} from '../libelles';
import type { AvecTeinte } from '../vue-partie';

/** Bien plus court qu'une seconde : l'affichage ne saute aucune seconde, même si un battement tarde. */
const BATTEMENT_EN_MS = 250;

/** Toute la table débat, le téléphone posé au milieu : rien de secret à l'écran. */
@Component({
  selector: 'app-debat',
  imports: [CarteComponent],
  templateUrl: './debat.component.html',
  styleUrl: './debat.component.scss',
  host: { class: 'ecran' },
})
export class DebatComponent {
  private readonly horloge = inject(HORLOGE);

  readonly numero = input.required<number>();
  /** Heure de fin du débat, en millisecondes. */
  readonly fin = input.required<number>();
  readonly premier = input.required<string>();
  readonly faux = input.required<FauxAnnonces | null>();
  readonly bilan = input.required<Bilan>();
  readonly reveles = input.required<readonly AvecTeinte<JoueurRevele>[]>();
  readonly suite = input.required<SuiteDuDebat>();
  readonly format = input.required<Format>();

  readonly terminer = output<void>();
  /** Le temps vient de s'écouler sous les yeux de la table ; pas émis si c'était déjà fait à l'arrivée. */
  readonly tempsEcoule = output<void>();

  /** Heure relue à chaque battement : le temps restant se déduit toujours de l'heure de fin. */
  private readonly maintenant = signal(this.horloge());
  /** Une seconde entamée compte encore. À zéro, on peut continuer à parler : le vote attend. */
  protected readonly secondes = computed(() =>
    Math.max(0, Math.ceil((this.fin() - this.maintenant()) / 1000)),
  );

  protected readonly jour = computed(() => libelleJour(this.numero()));
  protected readonly annonce = computed(() => annonceDuMatin(this.faux()));
  protected readonly chapeau = computed(() => chapeauDebat(this.premier()));
  protected readonly enjeu = computed(() =>
    ouEnEstLaPartie(this.bilan(), this.format(), this.suite()),
  );
  protected readonly messageFin = computed(() => messageFinDuDebat(this.suite()));
  protected readonly libelleSuite = computed(() => libelleApresDebat(this.numero(), this.suite()));
  protected readonly libelleTempsRestant = libelleTempsRestant;
  protected readonly libelleCamp = libelleCamp;

  constructor() {
    effect((nettoyer) => {
      if (this.fin() <= this.horloge()) {
        return;
      }
      const battement = setInterval(() => {
        this.maintenant.set(this.horloge());
        if (this.secondes() === 0) {
          clearInterval(battement);
          this.tempsEcoule.emit();
        }
      }, BATTEMENT_EN_MS);
      nettoyer(() => clearInterval(battement));
    });
  }
}
