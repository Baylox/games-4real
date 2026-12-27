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
import { HORLOGE } from '../../../../core/horloge.token';
import { toucherTropRapproche } from '../../../../core/toucher/toucher';
import { themeEnDouble, verifierThemeFamille } from '../../session/themes-famille';
import { ThemesFamilleService } from '../themes-famille.service';
import {
  annonceAjout,
  annonceRetrait,
  compteDeThemes,
  libelleRetrait,
  messageErreurThemeFamille,
  refusVisible,
} from './messages';

const valeurSaisie = (evenement: Event): string => (evenement.target as HTMLInputElement).value;

@Component({
  selector: 'app-themes-famille',
  imports: [RouterLink],
  templateUrl: './themes-famille.component.html',
  styleUrl: './themes-famille.component.scss',
  host: { class: 'ecran' },
})
export class ThemesFamilleComponent {
  private readonly themesFamille = inject(ThemesFamilleService);
  private readonly injecteur = inject(Injector);
  private readonly horloge = inject(HORLOGE);
  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('champ');
  private readonly elementComplet = viewChild<ElementRef<HTMLElement>>('blocComplet');
  private readonly boutonsRetrait = viewChildren<ElementRef<HTMLButtonElement>>('boutonRetrait');

  protected readonly themes = this.themesFamille.themes;
  protected readonly complet = this.themesFamille.complet;
  protected readonly messageComplet = messageErreurThemeFamille('TROP_DE_THEMES', null);
  protected readonly compte = computed(() => compteDeThemes(this.themes().length));

  /** Lue par la région de statut après un ajout ou un retrait. */
  protected readonly annonce = signal('');

  protected readonly saisie = signal('');
  private readonly ajoutTente = signal(false);
  private readonly refus = computed(() => verifierThemeFamille(this.themes(), this.saisie()));
  protected readonly erreur = computed(() => {
    const code = refusVisible(this.refus(), this.ajoutTente());
    return code === null
      ? null
      : messageErreurThemeFamille(code, themeEnDouble(this.themes(), this.saisie()));
  });

  protected readonly libelleRetrait = libelleRetrait;

  protected surSaisie(evenement: Event): void {
    this.saisie.set(valeurSaisie(evenement));
    this.ajoutTente.set(false);
  }

  protected ajouter(evenement: Event): void {
    evenement.preventDefault();
    if (this.themesFamille.ajouter(this.saisie()) === null) {
      const theme = this.themes().at(-1);
      this.saisie.set('');
      this.ajoutTente.set(false);
      if (theme !== undefined) {
        this.annonce.set(annonceAjout(theme));
      }
      if (this.complet()) {
        // La liste est pleine : le formulaire disparaît avec son champ. Le focus va au
        // message qui le remplace, pour qu'il soit lu au lieu de retomber sur la page.
        afterNextRender(
          { write: () => this.elementComplet()?.nativeElement.focus() },
          { injector: this.injecteur },
        );
      } else {
        this.champ()?.nativeElement.focus();
      }
    } else {
      this.ajoutTente.set(true);
    }
  }

  /** Heure du dernier retrait, pour ignorer le second toucher d’un double toucher. */
  private dernierRetrait: number | null = null;

  /**
   * Le bouton cliqué disparaît avec sa ligne : le focus passe au bouton du
   * thème suivant, sinon du précédent, sinon au champ « Nouveau thème ».
   */
  protected retirer(position: number): void {
    // Après un retrait, la ligne suivante remonte et son bouton arrive sous le doigt : un double
    // toucher retirerait aussi le thème suivant, écrit à la main et impossible à récupérer.
    const maintenant = this.horloge();
    if (this.dernierRetrait !== null && toucherTropRapproche(this.dernierRetrait, maintenant)) {
      return;
    }
    this.dernierRetrait = maintenant;
    const theme = this.themes()[position];
    this.themesFamille.retirer(position);
    if (theme !== undefined) {
      this.annonce.set(annonceRetrait(theme));
    }
    afterNextRender(
      {
        write: () => {
          const boutons = this.boutonsRetrait();
          const cible =
            boutons.length === 0 ? this.champ() : boutons[Math.min(position, boutons.length - 1)];
          cible?.nativeElement.focus();
        },
      },
      { injector: this.injecteur },
    );
  }
}
