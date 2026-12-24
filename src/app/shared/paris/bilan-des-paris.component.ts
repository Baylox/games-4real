import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  viewChild,
} from '@angular/core';
import { JoueursService } from '../../core/joueurs/joueurs.service';
import { CarteComponent } from '../ui/carte/carte.component';
import { teinteDuPrenom } from '../ui/teintes';
import {
  annonceDuFlair,
  defiDuFlair,
  libelleChoix,
  libelleJustes,
  libellePrise,
  libelleQuestion,
  libelleVerdict,
} from './libelles-paris';
import { bilanDesParis, PIECES_A_PARIER, type PremierePrise } from './paris';
import type { ParisDuJeu } from './paris-du-jeu';

const REPONSES: readonly PremierePrise[] = [...PIECES_A_PARIER, 'aucune'];

/**
 * Sur l'écran de fin, sous le résultat : une question à la table, la première pièce prise, puis
 * les paris dévoilés et le meilleur flair. Rien si personne n'a parié.
 */
@Component({
  selector: 'app-bilan-des-paris',
  imports: [CarteComponent],
  template: `
    @if (table(); as table) {
      @if (table.paris.length > 0) {
        <section class="section" aria-labelledby="titre-paris">
          @if (bilan(); as bilan) {
            <h2 #titre id="titre-paris" tabindex="-1" data-testid="meilleur-flair">
              {{ annonceDuFlair(bilan.meilleurs) }}
            </h2>
            @if (defi(); as defi) {
              <p class="chapeau" data-testid="defi">{{ defi }}</p>
            }
            <ul class="liste" role="list">
              @for (parieur of bilan.parieurs; track parieur.prenom) {
                <li class="rangee bilan__parieur" data-testid="parieur">
                  <app-carte taille="mini" [teinte]="teinteDe(parieur.prenom)" />
                  <div class="bilan__textes">
                    <p class="bilan__prenom">{{ parieur.prenom }}</p>
                    <p>{{ libelleJustes(parieur.justes) }}</p>
                    <ul class="bilan__paris" role="list">
                      @for (pari of parieur.verdicts; track pari.question) {
                        <li>
                          {{ libelleQuestion(pari.question) }} {{ libelleChoix(pari) }}.
                          <strong>{{ libelleVerdict(pari.verdict) }}</strong>
                        </li>
                      }
                    </ul>
                  </div>
                </li>
              }
            </ul>
            <button type="button" class="bouton bouton--discret" (click)="repondre(null)">
              Corriger la première prise
            </button>
          } @else {
            <h2 #titre id="titre-paris" tabindex="-1" data-testid="question-prise">
              Quelle pièce a été prise en premier&nbsp;?
            </h2>
            <p class="chapeau">Réponds pour dévoiler les paris de la table.</p>
            <div class="bilan__reponses">
              @for (reponse of reponses; track reponse) {
                <button
                  type="button"
                  class="bouton bouton--secondaire"
                  [class.bilan__aucune]="reponse === 'aucune'"
                  (click)="repondre(reponse)"
                >
                  {{ libellePrise(reponse) }}
                </button>
              }
            </div>
          }
        </section>
      }
    }
  `,
  styles: `
    .bilan__parieur {
      align-items: flex-start;
      padding-block: var(--espace-3);
    }

    .bilan__textes {
      flex: 1;
      min-width: 0;

      p {
        margin: 0;
      }
    }

    .bilan__prenom {
      font-weight: 650;
    }

    .bilan__paris {
      margin: var(--espace-1) 0 0;
      padding: 0;
      color: var(--texte-doux);
      font-size: var(--taille-detail);
      list-style: none;

      strong {
        color: var(--texte);
      }
    }

    .bilan__reponses {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--espace-3);
    }

    .bilan__aucune {
      grid-column: 1 / -1;
    }
  `,
})
export class BilanDesParisComponent {
  readonly paris = input.required<ParisDuJeu>();
  /** Le prénom du vainqueur ; `null` pour une nulle sans vainqueur. */
  readonly gagnant = input.required<string | null>();
  /** Comment la partie s'est finie, tel que le jeu l'a noté. */
  readonly fin = input.required<string>();

  private readonly joueurs = inject(JoueursService);
  private readonly injector = inject(Injector);
  private readonly titre = viewChild<ElementRef<HTMLElement>>('titre');

  protected readonly table = computed(() => this.paris().table());
  protected readonly bilan = computed(() => {
    const table = this.table();
    return table === null ? null : bilanDesParis(table, this.gagnant(), this.fin());
  });
  protected readonly defi = computed(() =>
    defiDuFlair(this.bilan()?.meilleurs ?? [], this.gagnant(), this.table()?.duellistes ?? []),
  );

  protected readonly reponses = REPONSES;
  protected readonly annonceDuFlair = annonceDuFlair;
  protected readonly libelleChoix = libelleChoix;
  protected readonly libelleJustes = libelleJustes;
  protected readonly libellePrise = libellePrise;
  protected readonly libelleQuestion = libelleQuestion;
  protected readonly libelleVerdict = libelleVerdict;

  protected teinteDe(prenom: string) {
    return teinteDuPrenom(this.joueurs.couleurs(), prenom);
  }

  /** Le bouton touché disparaît : le focus va au titre de ce qui le remplace. */
  protected repondre(reponse: PremierePrise | null): void {
    this.paris().repondre(reponse);
    afterNextRender(
      { write: () => this.titre()?.nativeElement.focus() },
      { injector: this.injector },
    );
  }
}
