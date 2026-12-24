import { Component, computed, input, output } from '@angular/core';
import type { ModeAffichageMot } from '../../../../core/preferences/affichage-mot';
import type { Teinte } from '../../../../shared/ui/teintes';
import type { Camp } from '../../domaine/types';
import { CarteSecreteComponent } from '../carte-secrete/carte-secrete.component';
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

/**
 * La nuit, chacun lit son camp et son télégramme avec le bouton sous la carte. Ils n'existent dans la
 * page que le temps de la lecture ; hors de la carte, l'écran est le même pour tous.
 */
@Component({
  selector: 'app-telegramme',
  imports: [CarteSecreteComponent],
  templateUrl: './telegramme.component.html',
  styleUrl: './telegramme.component.scss',
  host: { class: 'ecran' },
})
export class TelegrammeComponent {
  readonly prenom = input.required<string>();
  readonly teinte = input.required<Teinte>();
  readonly numero = input.required<number>();
  readonly camp = input.required<Camp>();
  /** Le prénom de l'autre faussaire, pour un faussaire, tant qu'il n'est pas démasqué. */
  readonly complice = input.required<string | null>();
  /** Le prénom de l'honnête que l'autre faussaire a déjà truqué cette nuit. */
  readonly dejaTruque = input.required<string | null>();
  readonly sujet = input.required<string>();
  readonly dit = input.required<Camp>();
  readonly vu = input.required<boolean>();
  readonly dernier = input.required<boolean>();
  readonly derniereNuit = input.required<boolean>();
  readonly mode = input.required<ModeAffichageMot>();

  /** Émis la première fois que le télégramme apparaît. */
  readonly lu = output<void>();
  readonly suivant = output<void>();

  protected readonly titre = computed(() => titrePassage(this.prenom()));
  protected readonly chapeau = chapeauLecture();
  protected readonly consigneLecture = consigneLecture;
  protected readonly libelleSuite = computed(() =>
    libelleApresLecture(this.derniereNuit(), this.dernier()),
  );
  protected readonly nuit = computed(() => libelleNuit(this.numero()));
  protected readonly texteCamp = computed(() =>
    texteDuCamp(this.camp(), this.complice(), this.complice() === null),
  );
  protected readonly texte = computed(() => texteDuTelegramme(this.sujet(), this.dit()));
  protected readonly aide = computed(() =>
    aideDuChoix(this.camp(), this.derniereNuit(), this.dejaTruque()),
  );
}
