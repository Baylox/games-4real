import { afterRenderEffect, Component, ElementRef, input, output, viewChild } from '@angular/core';

let compteur = 0;

/** Une fenêtre par-dessus l'écran en cours, avec un titre et « Fermer », sur <dialog> natif. */
@Component({
  selector: 'app-fenetre',
  templateUrl: './fenetre.component.html',
  styleUrl: './fenetre.component.scss',
})
export class FenetreComponent {
  readonly ouverte = input.required<boolean>();
  readonly titre = input.required<string>();

  readonly fermee = output<void>();

  protected readonly idTitre = `fenetre-filous-${++compteur}`;
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');

  constructor() {
    // Après le rendu : l'élément <dialog> doit exister pour être ouvert ou fermé.
    afterRenderEffect(() => {
      const element = this.dialogue().nativeElement;
      if (this.ouverte() && !element.open) {
        element.showModal();
        element.scrollTop = 0;
      } else if (!this.ouverte() && element.open) {
        element.close();
      }
    });
  }

  protected surFermeture(): void {
    // Fermeture par Échap : le parent doit l'apprendre pour remettre son état à jour.
    if (this.ouverte()) {
      this.fermee.emit();
    }
  }
}
