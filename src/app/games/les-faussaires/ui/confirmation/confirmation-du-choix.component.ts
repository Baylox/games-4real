import { Component, computed, input, output } from '@angular/core';
import type { ModeAffichageMot } from '../../../../core/preferences/affichage-mot';
import type { Teinte } from '../../../../shared/ui/teintes';
import type { Format } from '../../domaine/format';
import { CarteSecreteComponent } from '../carte-secrete/carte-secrete.component';
import {
  chapeauLecture,
  conseilPourLeDebat,
  consigneConfirmation,
  libelleApresConfirmation,
  libelleNuit,
  texteDeLaConfirmation,
  titreConfirmation,
} from '../libelles';

/**
 * Après le choix de la nuit, chacun lit en secret ce qu'il change, avec les mêmes gestes que son
 * télégramme. Hors de la carte, un honnête et un faussaire ont exactement le même écran.
 */
@Component({
  selector: 'app-confirmation-du-choix',
  imports: [CarteSecreteComponent],
  templateUrl: './confirmation-du-choix.component.html',
  styleUrl: './confirmation-du-choix.component.scss',
  host: { class: 'ecran' },
})
export class ConfirmationDuChoixComponent {
  readonly cle = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly numero = input.required<number>();
  /** L'honnête qui lira un faux, pour un faussaire ; `null` pour un honnête. */
  readonly victime = input.required<string | null>();
  /** Le complice qu'un faussaire a touché, remplacé par la victime. */
  readonly complice = input.required<string | null>();
  readonly vu = input.required<boolean>();
  readonly dernier = input.required<boolean>();
  readonly format = input.required<Format>();
  readonly mode = input.required<ModeAffichageMot>();

  readonly lu = output<void>();
  readonly suivant = output<void>();

  protected readonly titre = titreConfirmation();
  protected readonly chapeau = chapeauLecture();
  protected readonly nuit = computed(() => libelleNuit(this.numero()));
  protected readonly texte = computed(() =>
    texteDeLaConfirmation(this.victime(), this.complice(), this.format()),
  );
  /** Seul un faussaire a une victime. */
  protected readonly conseil = computed(() =>
    conseilPourLeDebat(this.victime() === null ? 'honnete' : 'faussaire'),
  );
  protected readonly libelleSuite = computed(() => libelleApresConfirmation(this.dernier()));
  protected readonly consigneConfirmation = consigneConfirmation;
}
