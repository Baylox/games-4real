import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { ConfirmationComponent } from '../../../../shared/ui/confirmation/confirmation.component';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { secondesRestantes } from '../../domaine/minuteur';
import { libelleTempsRestant, messageFinDeDiscussion } from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

/** Bien plus court qu'une seconde : l'affichage ne saute aucune seconde, même si un battement tarde. */
const BATTEMENT_EN_MS = 250;

@Component({
  selector: 'app-vote',
  imports: [ConfirmationComponent, PapilloteComponent],
  templateUrl: './vote.component.html',
  styleUrl: './vote.component.scss',
  host: { class: 'ecran' },
})
export class VoteComponent {
  private readonly horloge = inject(HORLOGE);

  readonly tour = input.required<number>();
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
  /** Heure de fin du minuteur de discussion, en millisecondes, `null` sans la variante. */
  readonly finDiscussion = input<number | null>(null);
  /** Vote secret : la table discute ici, puis le téléphone fait le tour des votants. */
  readonly secret = input(false);

  readonly eliminer = output<number>();
  readonly commencerVoteSecret = output<void>();

  protected readonly selection = signal<JoueurAffiche | null>(null);
  protected readonly libelleElimination = computed(
    () => `Éliminer ${this.selection()?.prenom ?? ''}`,
  );
  protected readonly titreConfirmation = computed(() => `${this.libelleElimination()}\u00a0?`);

  /** Heure relue à chaque battement : le temps restant se déduit toujours de l'heure de fin. */
  private readonly maintenant = signal(this.horloge());
  /** `null` sans minuteur, `0` quand la discussion est finie. Le minuteur n'empêche jamais de voter. */
  private readonly secondesRestantes = computed(() => {
    const fin = this.finDiscussion();
    return fin === null ? null : secondesRestantes(fin, this.maintenant);
  });
  /** Compte à rebours affiché, `null` sans minuteur ou une fois le temps écoulé. */
  protected readonly tempsRestant = computed(() => {
    const secondes = this.secondesRestantes();
    return secondes === null || secondes === 0 ? null : libelleTempsRestant(secondes);
  });
  protected readonly discussionFinie = computed(() => this.secondesRestantes() === 0);

  protected readonly messageFinDeDiscussion = messageFinDeDiscussion;

  constructor() {
    effect((nettoyer) => {
      if (this.finDiscussion() === null) {
        return;
      }
      const battement = setInterval(() => this.maintenant.set(this.horloge()), BATTEMENT_EN_MS);
      nettoyer(() => clearInterval(battement));
    });
  }

  protected confirmer(): void {
    const joueur = this.selection();
    this.selection.set(null);
    if (joueur !== null) {
      this.eliminer.emit(joueur.id);
    }
  }
}
