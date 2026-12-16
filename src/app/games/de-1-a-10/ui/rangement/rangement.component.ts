import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
} from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import {
  annonceDeplacement,
  consigneRangement,
  libelleDescendre,
  libelleMonter,
  titreRangement,
} from '../libelles';
import type { JoueurAffiche } from '../vue-partie';

type Sens = 'monter' | 'descendre';

/**
 * Le capitaine range les joueurs, du plus petit numéro supposé au plus grand. Deux boutons par
 * joueur suffisent : pas de glisser-déposer, tout se fait au pouce, au clavier ou au lecteur d'écran.
 */
@Component({
  selector: 'app-rangement',
  imports: [PapilloteComponent],
  templateUrl: './rangement.component.html',
  styleUrl: './rangement.component.scss',
  host: { class: 'ecran' },
})
export class RangementComponent {
  /** Les joueurs dans l'ordre que le capitaine compose. */
  readonly joueurs = input.required<readonly JoueurAffiche[]>();
  readonly capitaine = input.required<string>();

  /** Place, à partir de 0, du joueur à faire monter ou descendre. */
  readonly monter = output<number>();
  readonly descendre = output<number>();
  readonly valider = output<void>();

  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injecteur = inject(Injector);

  protected readonly titre = computed(() => titreRangement(this.capitaine()));
  protected readonly consigne = consigneRangement();
  protected readonly libelleMonter = libelleMonter;
  protected readonly libelleDescendre = libelleDescendre;

  /** Le dernier joueur déplacé : sa nouvelle place est annoncée au lecteur d'écran. */
  private readonly deplace = signal<number | null>(null);

  protected readonly annonce = computed(() => {
    const joueurs = this.joueurs();
    const place = joueurs.findIndex((joueur) => joueur.id === this.deplace());
    return place === -1 ? '' : annonceDeplacement(joueurs[place].prenom, place + 1, joueurs.length);
  });

  protected deplacer(sens: Sens, place: number, joueur: number): void {
    this.deplace.set(joueur);
    (sens === 'monter' ? this.monter : this.descendre).emit(place);
    afterNextRender(() => this.rendreLeFocus(sens, joueur), { injector: this.injecteur });
  }

  /**
   * La rangée a changé de place dans la page : le focus suit le joueur, pour continuer à le
   * déplacer au clavier. Arrivé au bout, le bouton se désactive et le focus passe à l'autre.
   */
  private rendreLeFocus(sens: Sens, joueur: number): void {
    const rangee = this.hote.nativeElement.querySelector(`[data-joueur="${joueur}"]`);
    const bouton = (voulu: Sens): HTMLButtonElement | null =>
      rangee?.querySelector<HTMLButtonElement>(`button[data-sens="${voulu}"]`) ?? null;
    const memeSens = bouton(sens);
    const cible =
      memeSens !== null && !memeSens.disabled
        ? memeSens
        : bouton(sens === 'monter' ? 'descendre' : 'monter');
    cible?.focus();
  }
}
