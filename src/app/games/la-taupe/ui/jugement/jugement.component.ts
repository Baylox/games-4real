import { Component, computed, input, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { annonceDesVotants, chapeauJugement, libelleDebat, titreJugement } from '../libelles';
import type { VueJugement } from '../vue-partie';

/** Le camp battu se défend, chrono du débat à l'écran ; la table passe au vote quand elle veut. */
@Component({
  selector: 'app-jugement',
  imports: [CarteComponent],
  template: `
    <header class="ecran__entete">
      <h1 class="jugement__titre">{{ titre() }}</h1>
      <p class="chapeau">{{ chapeau() }}</p>
    </header>

    <p class="jugement__debat" role="timer" data-testid="debat">{{ debat() }}</p>

    <p class="jugement__votants">{{ votants() }}</p>

    <section class="section" aria-labelledby="titre-temps-pris">
      <h2 id="titre-temps-pris">Le temps qu’ils ont pris</h2>
      <ul class="liste" role="list">
        @for (battu of vue().battus; track battu.id) {
          <li class="rangee" data-testid="battu">
            <app-carte taille="mini" [teinte]="battu.teinte" />
            <span class="jugement__prenom">{{ battu.prenom }}</span>
            <span class="jugement__temps">{{ battu.temps }}</span>
          </li>
        }
      </ul>
    </section>

    <div class="zone-pouce">
      <button type="button" class="bouton bouton--principal" (click)="voter.emit()">
        Passer au vote
      </button>
      @if (vue().annulable) {
        <button type="button" class="bouton bouton--discret" (click)="annuler.emit()">
          Erreur&nbsp;? Reprendre la partie
        </button>
      }
    </div>
  `,
  styleUrl: './jugement.component.scss',
  host: { class: 'ecran' },
})
export class JugementComponent {
  readonly vue = input.required<VueJugement>();

  readonly voter = output<void>();
  readonly annuler = output<void>();

  protected readonly titre = computed(() =>
    titreJugement(this.vue().battus.map((battu) => battu.prenom)),
  );
  protected readonly chapeau = computed(() => chapeauJugement(this.vue().comment, this.vue().camp));
  protected readonly debat = computed(() => libelleDebat(this.vue().debat));
  protected readonly votants = computed(() => annonceDesVotants(this.vue().votants));
}
