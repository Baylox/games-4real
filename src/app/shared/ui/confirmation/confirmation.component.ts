import { afterRenderEffect, Component, ElementRef, input, output, viewChild } from '@angular/core';

let compteur = 0;

/** Modale de confirmation accessible, sur l'élément <dialog> natif. */
@Component({
  selector: 'app-confirmation',
  templateUrl: './confirmation.component.html',
  styleUrl: './confirmation.component.scss',
})
export class ConfirmationComponent {
  readonly ouverte = input.required<boolean>();
  readonly titre = input.required<string>();
  readonly libelleConfirmer = input.required<string>();
  readonly libelleAnnuler = input('Annuler');
  readonly danger = input(false);

  readonly confirme = output<void>();
  readonly annule = output<void>();

  protected readonly idTitre = `confirmation-${++compteur}`;
  private readonly dialogue = viewChild.required<ElementRef<HTMLDialogElement>>('dialogue');

  constructor() {
    // Après le rendu : l'élément <dialog> doit exister pour être ouvert ou fermé.
    afterRenderEffect(() => {
      const element = this.dialogue().nativeElement;
      if (this.ouverte() && !element.open) {
        element.showModal();
      } else if (!this.ouverte() && element.open) {
        element.close();
      }
    });
  }

  protected surFermeture(): void {
    // Fermeture par Échap : le parent doit l'apprendre pour remettre son état à jour.
    if (this.ouverte()) {
      this.annule.emit();
    }
  }
}
