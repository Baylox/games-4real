import { Component, computed, input, linkedSignal, output } from '@angular/core';
import {
  affichageApres,
  type EvenementAffichage,
  type ModeAffichageMot,
} from '../../../../core/preferences/affichage-mot';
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

  readonly lu = output<void>();
  /**
   * Émis à la première ouverture de la carte pour ce joueur, pour faire vibrer. Relire sa carte,
   * au tour des cartes comme en pleine partie, ne vibre jamais : la table ne doit pas l'entendre.
   */
  readonly apparition = output<void>();
  readonly suivant = output<void>();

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
    if (ouverte === this.ouverte()) {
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
