import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { JoueurAffiche } from '../vue-partie';

/**
 * Toucher un prénom, puis valider : la confiance, la nuit ; le suspect, au vote ; le joueur désigné
 * par la table, à égalité. Un honnête et un faussaire voient exactement le même écran.
 */
@Component({
  selector: 'app-choix',
  imports: [CarteComponent],
  templateUrl: './choix.component.html',
  styleUrl: './choix.component.scss',
  host: { class: 'ecran' },
})
export class ChoixComponent {
  /** Identifie l'écran : le prénom touché est oublié dès qu'elle change. */
  readonly cle = input.required<string>();
  readonly moment = input.required<string>();
  readonly titre = input.required<string>();
  readonly chapeau = input.required<string>();
  /** Le cas rare, sous les prénoms : la consigne reste seule en haut. */
  readonly aide = input<string | null>(null);
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
  /** Le texte du bouton, selon le prénom touché (`null` tant que rien ne l'est). */
  readonly libelleValider = input.required<(prenom: string | null) => string>();

  /** La position du joueur choisi. */
  readonly choisi = output<number>();

  protected readonly selection = linkedSignal<string, number | null>({
    source: this.cle,
    computation: () => null,
  });
  protected readonly prenomChoisi = computed(
    () => this.joueurs().find((joueur) => joueur.id === this.selection())?.prenom ?? null,
  );

  protected valider(): void {
    const joueur = this.selection();
    if (joueur !== null) {
      this.choisi.emit(joueur);
    }
  }
}
