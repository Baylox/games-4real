import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { paireEnDouble, verifierPaireFamille } from '../../session/mots-famille';
import { MotsFamilleService } from '../mots-famille.service';
import {
  annonceRetrait,
  AVERTISSEMENT_MOTS_FAMILLE,
  compteDePaires,
  libelleRetrait,
  messageErreurMotsFamille,
  refusVisible,
} from './messages';

const valeurSaisie = (evenement: Event): string => (evenement.target as HTMLInputElement).value;

@Component({
  selector: 'app-mots-famille',
  imports: [RouterLink],
  templateUrl: './mots-famille.component.html',
  styleUrl: './mots-famille.component.scss',
  host: { class: 'ecran' },
})
export class MotsFamilleComponent {
  private readonly motsFamille = inject(MotsFamilleService);
  private readonly injecteur = inject(Injector);
  private readonly champPremier = viewChild<ElementRef<HTMLInputElement>>('champPremier');
  private readonly boutonsRetrait = viewChildren<ElementRef<HTMLButtonElement>>('boutonRetrait');

  protected readonly paires = this.motsFamille.paires;
  protected readonly complet = this.motsFamille.complet;
  protected readonly avertissement = AVERTISSEMENT_MOTS_FAMILLE;
  protected readonly messageComplet = messageErreurMotsFamille('TROP_DE_PAIRES', null);
  protected readonly compte = computed(() => compteDePaires(this.paires().length));

  /** Lue par la région de statut après un retrait. */
  protected readonly annonce = signal('');

  protected readonly premier = signal('');
  protected readonly second = signal('');
  private readonly ajoutTente = signal(false);
  private readonly refus = computed(() =>
    verifierPaireFamille(this.paires(), this.premier(), this.second()),
  );
  protected readonly erreurPremier = computed(() => {
    const code = refusVisible(this.refus().premier, this.ajoutTente());
    return code === null ? null : messageErreurMotsFamille(code, null);
  });
  protected readonly erreurSecond = computed(() => {
    const code = refusVisible(this.refus().second, this.ajoutTente());
    return code === null
      ? null
      : messageErreurMotsFamille(code, paireEnDouble(this.paires(), this.premier(), this.second()));
  });

  protected readonly libelleRetrait = libelleRetrait;

  protected surPremier(evenement: Event): void {
    this.premier.set(valeurSaisie(evenement));
    this.ajoutTente.set(false);
  }

  protected surSecond(evenement: Event): void {
    this.second.set(valeurSaisie(evenement));
    this.ajoutTente.set(false);
  }

  protected ajouter(evenement: Event): void {
    evenement.preventDefault();
    if (this.motsFamille.ajouter(this.premier(), this.second()) === null) {
      this.premier.set('');
      this.second.set('');
      this.ajoutTente.set(false);
      this.annonce.set('');
      this.champPremier()?.nativeElement.focus();
    } else {
      this.ajoutTente.set(true);
    }
  }

  /**
   * Le bouton cliqué disparaît avec sa ligne : le focus passe au bouton de la
   * paire suivante, sinon de la précédente, sinon au champ « Premier mot ».
   */
  protected retirer(position: number): void {
    const paire = this.paires()[position];
    this.motsFamille.retirer(position);
    if (paire !== undefined) {
      this.annonce.set(annonceRetrait(paire));
    }
    afterNextRender(
      {
        write: () => {
          const boutons = this.boutonsRetrait();
          const cible =
            boutons.length === 0
              ? this.champPremier()
              : boutons[Math.min(position, boutons.length - 1)];
          cible?.nativeElement.focus();
        },
      },
      { injector: this.injecteur },
    );
  }
}
