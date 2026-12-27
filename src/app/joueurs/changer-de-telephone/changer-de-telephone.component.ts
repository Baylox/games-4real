import { Component, computed, inject, output, signal } from '@angular/core';
import { JoueursService } from '../../core/joueurs/joueurs.service';
import type { Reglages } from '../../core/transfert/transfert';
import { TransfertService } from '../../core/transfert/transfert.service';
import { ConfirmationComponent } from '../../shared/ui/confirmation/confirmation.component';
import {
  apercuDesReglages,
  bilanDeLaReprise,
  messageDeCopie,
  messageErreurTransfert,
  texteDeConfirmation,
} from './libelles';

/** Volet « Changer de téléphone » : copier ses réglages ici, les coller sur l'autre appareil. */
@Component({
  selector: 'app-changer-de-telephone',
  imports: [ConfirmationComponent],
  templateUrl: './changer-de-telephone.component.html',
  styleUrl: './changer-de-telephone.component.scss',
})
export class ChangerDeTelephoneComponent {
  private readonly transfert = inject(TransfertService);
  private readonly joueurs = inject(JoueursService);

  /** Émis une fois les réglages repris : la liste des joueurs vient d'être remplacée. */
  readonly repris = output();

  protected readonly messageCopie = signal<string | null>(null);
  /** Le texte à copier à la main, quand le téléphone ne sait pas le faire. */
  protected readonly texteACopier = signal<string | null>(null);

  protected readonly saisie = signal('');
  private readonly tentative = signal(false);
  private readonly decodage = computed(() => this.transfert.decoder(this.saisie()));
  protected readonly apercu = computed(() => {
    const decodage = this.decodage();
    return decodage.ok ? apercuDesReglages(decodage.reglages) : null;
  });
  protected readonly erreur = computed(() => {
    const decodage = this.decodage();
    return this.tentative() && !decodage.ok ? messageErreurTransfert(decodage.erreur) : null;
  });
  protected readonly bilan = signal<string | null>(null);

  protected readonly titreConfirmation = 'Remplacer les joueurs ?';
  protected readonly aConfirmer = signal<Reglages | null>(null);
  protected readonly texteConfirmation = computed(() => {
    const reglages = this.aConfirmer();
    return reglages === null ? '' : texteDeConfirmation(this.joueurs.prenoms(), reglages);
  });

  protected async copier(): Promise<void> {
    this.messageCopie.set(null);
    this.texteACopier.set(null);
    const { texte, issue } = await this.transfert.envoyer();
    this.messageCopie.set(messageDeCopie(issue));
    this.texteACopier.set(issue === 'indisponible' ? texte : null);
  }

  protected surSaisie(evenement: Event): void {
    this.saisie.set((evenement.target as HTMLTextAreaElement).value);
    this.tentative.set(false);
    this.bilan.set(null);
  }

  protected demanderReprise(): void {
    // Second toucher juste après une reprise : le champ vidé n'est pas une erreur, le bilan reste.
    if (this.bilan() !== null && this.saisie() === '') {
      return;
    }
    this.tentative.set(true);
    const decodage = this.decodage();
    if (!decodage.ok) {
      return;
    }
    if (this.joueurs.prenoms().length > 0) {
      this.aConfirmer.set(decodage.reglages);
    } else {
      this.reprendre(decodage.reglages);
    }
  }

  protected confirmerReprise(): void {
    const reglages = this.aConfirmer();
    this.aConfirmer.set(null);
    if (reglages !== null) {
      this.reprendre(reglages);
    }
  }

  private reprendre(reglages: Reglages): void {
    const bilan = this.transfert.reprendre(reglages);
    this.saisie.set('');
    this.tentative.set(false);
    this.bilan.set(bilanDeLaReprise(reglages.joueurs.length, bilan));
    this.repris.emit();
  }
}
