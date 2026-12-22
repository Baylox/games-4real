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
  viewChild,
} from '@angular/core';
import { HORLOGE } from '../../../../core/horloge.token';
import { CarteComponent } from '../../../../shared/ui/carte/carte.component';
import { voisinDe } from '../../domaine/contrats';
import { toucherTropRapproche } from '../../domaine/toucher';
import { ContratComponent } from '../contrat/contrat.component';
import { FenetreComponent } from '../fenetre/fenetre.component';
import { consigneDuContrat } from '../libelles';
import { SessionFilousStore } from '../session-filous.store';
import type { JoueurAffiche } from '../vue-partie';

/**
 * Relire son contrat, autant de fois qu'on veut : dire son prénom, prendre le téléphone, puis lire.
 * Comme chacun peut le faire, le faire ne trahit rien.
 *
 * « Voir mon contrat » remplace le prénom touché, au même endroit : un double toucher sur son prénom,
 * téléphone encore au milieu de la table, ne doit pas dévoiler le contrat. Chaque étape fait
 * disparaître le bouton activé : le focus va sur ce qui le remplace, pour le clavier et le lecteur
 * d'écran.
 */
@Component({
  selector: 'app-relecture',
  imports: [CarteComponent, ContratComponent, FenetreComponent],
  templateUrl: './relecture.component.html',
  styleUrl: './relecture.component.scss',
})
export class RelectureComponent {
  readonly ouverte = input.required<boolean>();
  /** Toute la tablée, dans l'ordre : `id` est la place de chacun. */
  readonly joueurs = input.required<readonly JoueurAffiche[]>();

  readonly fermee = output<void>();

  private readonly store = inject(SessionFilousStore);
  private readonly horloge = inject(HORLOGE);
  private readonly injector = inject(Injector);
  private readonly voirMonContrat = viewChild<ElementRef<HTMLElement>>('voirMonContrat');
  private readonly contratRelu = viewChild('contratRelu', { read: ElementRef<HTMLElement> });
  /** Instant où le prénom a été touché : « Voir mon contrat » trop proche est un double toucher. */
  private choixDuLecteur = 0;
  protected readonly lecteur = signal<JoueurAffiche | null>(null);
  protected readonly visible = signal(false);

  /** Lu dans la session seulement une fois « Voir mon contrat » touché. */
  protected readonly contrat = computed(() => {
    const lecteur = this.lecteur();
    const contrat = lecteur === null || !this.visible() ? null : this.store.contratDe(lecteur.id);
    if (lecteur === null || contrat === null) {
      return null;
    }
    const joueurs = this.joueurs();
    const voisin = joueurs[voisinDe(lecteur.id, joueurs.length)].prenom;
    return { id: contrat, consigne: consigneDuContrat(contrat, voisin) };
  });

  protected choisir(joueur: JoueurAffiche): void {
    this.choixDuLecteur = this.horloge();
    this.lecteur.set(joueur);
    this.focaliserApresRendu(() => this.voirMonContrat());
  }

  protected voir(): void {
    if (toucherTropRapproche(this.choixDuLecteur, this.horloge())) {
      return;
    }
    this.visible.set(true);
    this.focaliserApresRendu(() => this.contratRelu());
  }

  protected fermer(): void {
    this.visible.set(false);
    this.lecteur.set(null);
    this.fermee.emit();
  }

  private focaliserApresRendu(cible: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender({ write: () => cible()?.nativeElement.focus() }, { injector: this.injector });
  }
}
