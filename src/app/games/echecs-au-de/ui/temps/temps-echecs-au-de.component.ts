import { Component, effect, input, signal, untracked } from '@angular/core';
import type { MoitieAffichee } from '../../../la-pendule/ui/vue-partie';
import { annonceAlerte, libelleCamp } from '../libelles';

/**
 * Les deux temps de la pendule, côte à côte sous l'en-tête de l'écran du dé : celui des blancs,
 * puis celui des noirs. Le temps qui s'écoule est encadré ; sous 10 secondes, il passe en rouge et
 * s'annonce une fois aux lecteurs d'écran. Le trait qui passe, lui, s'annonce déjà avec le dé.
 */
@Component({
  selector: 'app-temps-echecs-au-de',
  template: `
    <ul class="temps" role="list" aria-label="La pendule">
      @for (joueur of joueurs(); track joueur.id) {
        <li
          class="temps__joueur"
          [class.temps__joueur--actif]="joueur.auTrait && etat() === 'tour'"
          [class.temps__joueur--alerte]="joueur.alerte"
          [attr.data-testid]="'pendule-' + joueur.camp"
          [attr.data-au-trait]="joueur.auTrait"
          [attr.data-alerte]="joueur.alerte"
        >
          <span class="temps__camp">{{ libelleCamp(joueur.camp) }}</span>
          <span class="temps__valeur" [attr.data-testid]="'temps-' + joueur.camp">{{
            joueur.affichage
          }}</span>
        </li>
      }
    </ul>
    <p class="visuellement-cache" role="status" data-testid="annonce-pendule">{{ annonce() }}</p>
  `,
  styles: `
    .temps {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--espace-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .temps__joueur {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--espace-1);
      padding: var(--espace-2) var(--espace-3);
      border: 3px solid transparent;
      border-radius: var(--rayon);
      background: var(--surface-creuse);
      color: var(--texte-doux);
    }

    .temps__joueur--actif {
      border-color: var(--action);
      background: var(--surface);
      color: var(--texte);
    }

    .temps__camp {
      font-size: var(--taille-detail);
      font-weight: 650;
    }

    .temps__valeur {
      font-family: var(--police-titre);
      font-size: 2rem;
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
    }

    .temps__joueur--alerte .temps__valeur {
      color: var(--texte-erreur);
    }
  `,
})
export class TempsEchecsAuDeComponent {
  /** Les blancs, puis les noirs. */
  readonly joueurs = input.required<readonly MoitieAffichee[]>();
  readonly etat = input.required<'pret' | 'tour' | 'pause'>();

  /** Vide au départ, pour que chaque nouveau texte soit lu. */
  protected readonly annonce = signal('');
  protected readonly libelleCamp = libelleCamp;

  /** Le joueur au trait et son alerte, à la dernière mise à jour. */
  private precedent: { readonly id: number; readonly alerte: boolean } | null = null;

  constructor() {
    effect(() => {
      const etat = this.etat();
      const trait = this.joueurs().find((joueur) => joueur.auTrait) ?? null;
      untracked(() => this.mettreAJourLAnnonce(etat, trait));
    });
  }

  /**
   * Annonce, une seule fois par tour, le temps du joueur au trait qui passe en alerte. Le trait qui
   * passe vide la région : au tour suivant du même joueur, le même texte change à nouveau le DOM et
   * le lecteur d'écran le relit.
   */
  private mettreAJourLAnnonce(etat: 'pret' | 'tour' | 'pause', trait: MoitieAffichee | null): void {
    const precedent = this.precedent;
    this.precedent = trait === null ? null : { id: trait.id, alerte: trait.alerte };
    if (precedent !== null && precedent.id !== trait?.id) {
      this.annonce.set('');
    }
    if (etat !== 'tour' || trait === null) {
      return;
    }
    if (trait.alerte && (precedent?.id !== trait.id || !precedent.alerte)) {
      this.annonce.set(annonceAlerte(trait.prenom));
    }
  }
}
