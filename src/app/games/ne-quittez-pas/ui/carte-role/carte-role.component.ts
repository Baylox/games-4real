import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import {
  affichageApres,
  type EvenementAffichage,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
import { HORLOGE } from '../../../../core/horloge.token';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { aideDeLaCarte, consigneLecture, libelleDuCamp, texteDesVoleurs } from '../libelles';
import { PrenomComponent } from '../prenom/prenom.component';
import type { JoueurAffiche } from '../vue-partie';

const estToucheDAppui = (evenement: KeyboardEvent): boolean =>
  evenement.key === ' ' || evenement.key === 'Enter';

/**
 * Chacun lit sa carte avec le bouton placé dessous, au début ou pendant un débat. Le camp n'existe
 * dans la page que le temps de la lecture ; hors de la carte, l'écran est le même pour tous. Rien
 * ne presse : la carte ne se referme pas toute seule.
 */
@Component({
  selector: 'app-carte-role',
  imports: [CarteComponent, PrenomComponent],
  templateUrl: './carte-role.component.html',
  styleUrl: './carte-role.component.scss',
  host: {
    class: 'ecran',
    '(document:visibilitychange)': 'appliquer("arriere-plan")',
  },
})
export class CarteRoleComponent {
  readonly joueur = input.required<JoueurAffiche>();
  readonly voleur = input.required<boolean>();
  /** Les autres voleurs, pour un voleur seulement. */
  readonly complices = input.required<readonly JoueurAffiche[]>();
  readonly nombreDeVoleurs = input.required<number>();
  /** Vrai dès que la carte a été lue une fois : le bouton du bas attend cela. */
  readonly vu = input.required<boolean>();
  readonly libelleSuite = input.required<string>();
  readonly mode = input.required<ModeAffichageMot>();
  /**
   * L'instant où l'écran est arrivé, `undefined` s'il est inconnu. Un appui qui suit cet instant
   * de trop près est le second toucher d'un double toucher sur le bouton de l'écran précédent :
   * il n'ouvre pas la carte.
   */
  readonly arriveeEcran = input<number | undefined>(undefined);

  readonly lu = output<void>();
  /**
   * Émis à la première ouverture de la carte pour ce joueur, pour faire vibrer. Relire sa carte,
   * au tour des cartes comme en pleine partie, ne vibre jamais : la table ne doit pas l'entendre.
   */
  readonly apparition = output<void>();
  readonly suivant = output<void>();

  private readonly horloge = inject(HORLOGE);
  private readonly idDuJoueur = computed(() => this.joueur().id);
  /** Se referme d'office quand le téléphone passe au joueur suivant. */
  protected readonly ouverte = linkedSignal({
    source: this.idDuJoueur,
    computation: () => false,
  });

  protected readonly consigne = computed(() => consigneLecture(this.mode(), this.ouverte()));
  protected readonly camp = computed(() => libelleDuCamp(this.voleur()));
  protected readonly voleurs = computed(() => texteDesVoleurs(this.nombreDeVoleurs()));
  protected readonly aide = computed(() => aideDeLaCarte(this.voleur()));

  protected appliquer(evenement: EvenementAffichage): void {
    const ouverte = affichageApres(this.mode(), this.ouverte(), evenement);
    if (ouverte === this.ouverte() || (ouverte && this.appuiTropTot())) {
      return;
    }
    this.ouverte.set(ouverte);
    if (!ouverte) {
      return;
    }
    if (!this.vu()) {
      this.apparition.emit();
      this.lu.emit();
    }
  }

  private appuiTropTot(): boolean {
    const arrivee = this.arriveeEcran();
    return arrivee !== undefined && toucherTropRapproche(arrivee, this.horloge());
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
