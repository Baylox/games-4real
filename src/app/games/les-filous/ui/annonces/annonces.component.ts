import {
  afterNextRender,
  Component,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
} from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { CONTRATS } from '../../domaine/contrats';
import { toucherTropRapproche } from '../../domaine/toucher';
import type { Contrat } from '../../domaine/types';
import { FenetreComponent } from '../fenetre/fenetre.component';
import { libelleAnnonce, nomDuContrat } from '../libelles';
import { PictogrammeComponent } from '../pictogramme/pictogramme.component';
import { SessionFilousStore } from '../session-filous.store';
import type { JoueurAffiche, JoueurQuiAnnonce } from '../vue-partie';

/**
 * Le téléphone au milieu de la table : chacun annonce à voix haute, et un seul toucher le note. Tout
 * est public. Une fois tout noté, la table relit les annonces, et corrige s'il le faut.
 */
@Component({
  selector: 'app-annonces',
  imports: [CarteComponent, FenetreComponent, PictogrammeComponent],
  templateUrl: './annonces.component.html',
  styleUrl: './annonces.component.scss',
  host: { class: 'ecran' },
})
export class AnnoncesComponent {
  /** Qui jouera la première carte. */
  readonly premier = input.required<JoueurAffiche>();
  /** Celui dont on note l'annonce ; `null` quand elles le sont toutes. */
  readonly joueur = input.required<JoueurQuiAnnonce | null>();
  readonly annonces = input.required<readonly JoueurQuiAnnonce[]>();

  readonly noter = output<{ readonly joueur: number; readonly contrat: Contrat }>();
  readonly jouer = output<void>();
  readonly relire = output<void>();

  private readonly store = inject(SessionFilousStore);
  private readonly horloge = inject(HORLOGE);
  /** Instant où la correction s'est ouverte : un toucher trop proche est un double toucher. */
  private ouverture = 0;

  /** Celui dont on corrige l'annonce. */
  protected readonly aCorriger = signal<JoueurQuiAnnonce | null>(null);
  protected readonly contrats = CONTRATS;
  protected readonly nomDuContrat = nomDuContrat;
  protected readonly libelleAnnonce = libelleAnnonce;

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  constructor() {
    // Le titre change, mais la tuile touchée reste là et garde le focus : à chaque nouveau joueur,
    // le focus va au titre, que le lecteur d'écran annonce et d'où la tabulation repart.
    let precedent: number | null = null;
    effect(() => {
      const id = this.joueur()?.id ?? null;
      if (precedent !== null && id !== null && id !== precedent) {
        afterNextRender(
          {
            read: () => {
              const titre = this.hote.nativeElement.querySelector<HTMLElement>('h1');
              if (!titre) return;
              if (!titre.hasAttribute('tabindex')) titre.setAttribute('tabindex', '-1');
              titre.focus();
            },
          },
          { injector: this.injector },
        );
      }
      precedent = id;
    });
  }

  protected ouvrirLaCorrection(joueur: JoueurQuiAnnonce): void {
    if (this.store.toucherAccepte()) {
      this.ouverture = this.horloge();
      this.aCorriger.set(joueur);
    }
  }

  protected corriger(joueur: JoueurQuiAnnonce, contrat: Contrat): void {
    if (toucherTropRapproche(this.ouverture, this.horloge())) {
      return;
    }
    this.noter.emit({ joueur: joueur.id, contrat });
    this.aCorriger.set(null);
  }
}
