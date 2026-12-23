import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import {
  affichageApres,
  DELAI_MASQUAGE_MS,
  type EvenementAffichage,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import type { Teinte } from '../../../../shared/ui/teintes';
import type { Camp } from '../../domaine/types';
import {
  aideDuChoix,
  chapeauLecture,
  consigneLecture,
  libelleApresLecture,
  libelleNuit,
  texteDuCamp,
  texteDuTelegramme,
  titrePassage,
} from '../libelles';
import { SessionFaussairesStore } from '../session-faussaires.store';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * La nuit, chacun lit son camp et son télégramme avec le bouton sous la carte. Ils n'existent dans la
 * page que le temps de la lecture ; hors de la carte, l'écran est le même pour tous.
 */
@Component({
  selector: 'app-telegramme',
  imports: [CarteComponent],
  templateUrl: './telegramme.component.html',
  styleUrl: './telegramme.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class TelegrammeComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly numero = input.required<number>();
  readonly camp = input.required<Camp>();
  /** Le prénom de l'autre faussaire, pour un faussaire, tant qu'il n'est pas démasqué. */
  readonly complice = input.required<string | null>();
  readonly sujet = input.required<string>();
  readonly dit = input.required<Camp>();
  readonly vu = input.required<boolean>();
  readonly dernier = input.required<boolean>();
  readonly derniereNuit = input.required<boolean>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly lu = output<void>();
  /** Émis la première fois que le télégramme apparaît : le téléphone vibre, mais pas quand on relit. */
  readonly apparition = output<void>();
  readonly suivant = output<void>();

  /** Se referme d'office quand le téléphone passe au joueur suivant. */
  protected readonly ouverte = linkedSignal({ source: this.prenom, computation: () => false });

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly chapeau = chapeauLecture();
  protected readonly consigne = computed(() => consigneLecture(this.mode(), this.ouverte()));
  protected readonly libelleSuite = computed(() =>
    libelleApresLecture(this.derniereNuit(), this.dernier()),
  );
  protected readonly nuit = computed(() => libelleNuit(this.numero()));
  protected readonly texteCamp = computed(() =>
    texteDuCamp(this.camp(), this.complice(), this.complice() === null),
  );
  protected readonly texte = computed(() => texteDuTelegramme(this.sujet(), this.dit()));
  protected readonly aide = computed(() => aideDuChoix(this.camp(), this.derniereNuit()));

  private readonly store = inject(SessionFaussairesStore);
  private minuterie: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.minuterie));
  }

  protected appliquer(evenement: EvenementAffichage): void {
    const ouverte = affichageApres(this.mode(), this.ouverte(), evenement);
    if (ouverte === this.ouverte()) {
      return;
    }
    // Un double toucher venu de l'écran précédent n'ouvre pas la carte du joueur suivant.
    if (ouverte && !this.store.toucherAccepte()) {
      return;
    }
    clearTimeout(this.minuterie);
    this.ouverte.set(ouverte);
    if (!ouverte) {
      return;
    }
    if (!this.vu()) {
      this.apparition.emit();
      this.lu.emit();
    }
    if (this.mode() === 'toucher') {
      this.minuterie = setTimeout(() => this.appliquer('delai'), DELAI_MASQUAGE_MS);
    }
  }

  protected passer(): void {
    this.appliquer('suivant');
    this.suivant.emit();
  }

  // Au clavier, le mode toucher passe par le clic natif du bouton (Entrée ou Espace).
  protected surToucheEnfoncee(evenement: KeyboardEvent): void {
    if (this.mode() === 'maintenir' && estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.appliquer('touche-enfoncee');
    }
  }

  protected surToucheRelachee(evenement: KeyboardEvent): void {
    if (this.mode() === 'maintenir' && estToucheDAppui(evenement)) {
      evenement.preventDefault();
      this.appliquer('touche-relachee');
    }
  }
}
