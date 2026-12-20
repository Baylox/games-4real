import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { JoueursService } from '../../../../core/joueurs/joueurs.service';
import { ScoresService } from '../../../../core/scores/scores.service';
import { revenirEnHautAChaqueEcran } from '../../../../shared/ui/haut-de-page';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import { teinteDuPrenom } from '../../../../shared/ui/teintes';
import { DeclarationComponent } from '../../../la-pendule/ui/declaration/declaration.component';
import type { Joueur } from '../../domaine/types';
import { cleDeLEcran } from '../ecran';
import { FinEchecsAuDeComponent } from '../fin/fin-echecs-au-de.component';
import { libelleCamp, libelleTours } from '../libelles';
import { SessionEchecsAuDeStore } from '../session-echecs-au-de.store';
import { vueDeLaPartie } from '../vue-partie';

/**
 * L'écran de la partie, à l'endroit : le téléphone est posé à côté de l'échiquier. Il montre qui a
 * le trait, tire la pièce à jouer, puis attend « Coup joué » ou « Je ne peux pas la jouer ».
 */
@Component({
  selector: 'app-partie-echecs-au-de',
  imports: [DeclarationComponent, FinEchecsAuDeComponent, PapilloteComponent],
  template: `
    @if (vue(); as vue) {
      @if (vue.phase === 'fin') {
        <app-fin-echecs-au-de
          [comment]="vue.comment"
          [gagnant]="vue.gagnant"
          [nombreDeTours]="vue.tours"
          [joueurs]="vue.joueurs"
          [classement]="classement()"
          (revanche)="revanche()"
          (accueil)="quitter()"
        />
      } @else if (declaration()) {
        <app-declaration-pendule
          [joueurs]="vue.joueurs"
          [avecTemps]="false"
          victoire="Roi pris ou abandon"
          (gagnant)="declarerVictoire($event)"
          (nulle)="declarerNulle()"
          (annuler)="annulerLaDeclaration()"
        />
      } @else {
        <header class="ecran__entete trait">
          <p class="trait__camp">
            <app-papillote taille="mini" [teinte]="vue.auTrait.teinte" />
            <span data-testid="camp-au-trait">{{ libelleCamp(vue.auTrait.camp) }}</span>
          </p>
          <h1 class="trait__titre" data-testid="trait">À {{ vue.auTrait.prenom }} de jouer</h1>
          <p class="trait__tours" data-testid="tours-joues">{{ libelleTours(vue.tours) }}</p>
        </header>

        <p class="visuellement-cache" aria-live="polite" data-testid="annonce-piece">
          {{ vue.piece?.annonce ?? '' }}
        </p>

        <section class="de" aria-label="Le dé">
          @if (vue.piece; as piece) {
            <div class="de__piece" data-testid="piece-tiree">
              <span class="de__symbole" aria-hidden="true" data-testid="symbole-piece">{{
                piece.symbole
              }}</span>
              <span class="de__nom" data-testid="nom-piece">{{ piece.nom }}</span>
            </div>
          } @else {
            <p class="de__consigne">Lance le dé pour savoir quelle pièce jouer.</p>
          }
        </section>

        <div class="zone-pouce">
          @if (vue.piece === null) {
            <button #lancer type="button" class="bouton bouton--principal" (click)="lancerLeDe()">
              Lancer le dé
            </button>
          } @else {
            <button
              #coupJoue
              type="button"
              class="bouton bouton--principal"
              (click)="finirLeTour('joue')"
            >
              Coup joué
            </button>
            <button
              type="button"
              class="bouton bouton--secondaire"
              (click)="finirLeTour('impossible')"
            >
              Je ne peux pas la jouer
            </button>
          }
          <button
            #boutonFin
            type="button"
            class="bouton bouton--discret"
            (click)="declaration.set(true)"
          >
            Fin de partie
          </button>
        </div>
      }
    }
  `,
  styles: `
    .trait {
      align-items: center;
      text-align: center;
    }

    .trait__camp {
      display: flex;
      align-items: center;
      gap: var(--espace-2);
      margin: 0;
      color: var(--texte-doux);
      font-weight: 650;
    }

    .trait__titre {
      overflow-wrap: anywhere;
    }

    .trait__tours {
      margin: 0;
      color: var(--texte-doux);
      font-size: var(--taille-detail);
    }

    .de {
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 12rem;
      padding: var(--espace-4);
      border-radius: var(--rayon);
      background: var(--surface);
      text-align: center;
    }

    .de__piece {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--espace-2);
    }

    .de__symbole {
      font-size: 6rem;
      line-height: 1;
    }

    .de__nom {
      font-size: 2rem;
      font-weight: 700;
    }

    .de__consigne {
      margin: 0;
      color: var(--texte-doux);
    }
  `,
  host: { class: 'ecran' },
})
export class PartieEchecsAuDeComponent {
  protected readonly store = inject(SessionEchecsAuDeStore);
  private readonly scores = inject(ScoresService);
  private readonly joueurs = inject(JoueursService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  protected readonly vue = computed(() => {
    const session = this.store.session();
    return session === null
      ? null
      : vueDeLaPartie(session, (prenom) => teinteDuPrenom(this.joueurs.couleurs(), prenom));
  });

  /** « Fin de partie » : on dit comment elle s'est finie. */
  protected readonly declaration = signal(false);

  protected readonly classement = computed(() =>
    this.scores.classement().map((ligne) => ({
      ...ligne,
      teinte: teinteDuPrenom(this.joueurs.couleurs(), ligne.prenom),
    })),
  );

  private readonly ecran = computed(() => {
    const vue = this.vue();
    return vue === null ? null : cleDeLEcran(vue, this.declaration());
  });

  private readonly boutonLancer = viewChild<ElementRef<HTMLButtonElement>>('lancer');
  private readonly boutonCoupJoue = viewChild<ElementRef<HTMLButtonElement>>('coupJoue');
  private readonly boutonFin = viewChild<ElementRef<HTMLButtonElement>>('boutonFin');

  protected readonly libelleCamp = libelleCamp;
  protected readonly libelleTours = libelleTours;

  constructor() {
    revenirEnHautAChaqueEcran(this.ecran);
  }

  /** Le bouton touché disparaît : le focus passe à « Coup joué ». */
  protected lancerLeDe(): void {
    this.store.lancerLeDe();
    this.placerLeFocus(() => this.boutonCoupJoue());
  }

  /** Le trait passe : le focus revient sur « Lancer le dé », pour l'adversaire. */
  protected finirLeTour(comment: 'joue' | 'impossible'): void {
    const passe = comment === 'joue' ? this.store.coupJoue() : this.store.pasJouable();
    if (passe) {
      this.placerLeFocus(() => this.boutonLancer());
    }
  }

  /** Retour au dé : le focus revient sur « Fin de partie », qui avait ouvert l'écran. */
  protected annulerLaDeclaration(): void {
    this.declaration.set(false);
    this.placerLeFocus(() => this.boutonFin());
  }

  protected declarerVictoire(gagnant: Joueur): void {
    this.declaration.set(false);
    this.store.declarer({ comment: 'victoire', gagnant });
  }

  protected declarerNulle(): void {
    this.declaration.set(false);
    this.store.declarer({ comment: 'nulle' });
  }

  protected revanche(): void {
    this.declaration.set(false);
    this.store.revanche();
  }

  protected quitter(): void {
    this.store.quitter();
    void this.router.navigate(['/']);
  }

  private placerLeFocus(cible: () => ElementRef<HTMLButtonElement> | undefined): void {
    afterNextRender({ write: () => cible()?.nativeElement.focus() }, { injector: this.injector });
  }
}
