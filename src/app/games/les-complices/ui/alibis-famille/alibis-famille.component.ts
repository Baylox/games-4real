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
import { alibiEnDouble, verifierAlibiFamille } from '../../session/alibis-famille';
import { ALIBIS } from '../../session/donnees';
import { AlibisFamilleService } from '../alibis-famille.service';
import {
  annonceAjout,
  annonceRetrait,
  compteDAlibis,
  libelleRetrait,
  messageErreurAlibiFamille,
  refusVisible,
} from './messages';

const valeurSaisie = (evenement: Event): string => (evenement.target as HTMLInputElement).value;

@Component({
  selector: 'app-alibis-famille',
  imports: [RouterLink],
  templateUrl: './alibis-famille.component.html',
  styleUrl: './alibis-famille.component.scss',
  host: { class: 'ecran' },
})
export class AlibisFamilleComponent {
  private readonly alibisFamille = inject(AlibisFamilleService);
  private readonly injecteur = inject(Injector);
  private readonly horloge = inject(HORLOGE);
  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('champ');
  private readonly elementComplet = viewChild<ElementRef<HTMLElement>>('blocComplet');
  private readonly boutonsRetrait = viewChildren<ElementRef<HTMLButtonElement>>('boutonRetrait');

  protected readonly alibis = this.alibisFamille.alibis;
  protected readonly complet = this.alibisFamille.complet;
  protected readonly messageComplet = messageErreurAlibiFamille('TROP_D_ALIBIS', null);
  protected readonly compte = computed(() => compteDAlibis(this.alibis().length));

  /** Lue par la région de statut après un ajout ou un retrait. */
  protected readonly annonce = signal('');

  protected readonly saisie = signal('');
  private readonly ajoutTente = signal(false);
  private readonly refus = computed(() => verifierAlibiFamille(this.alibis(), this.saisie()));
  protected readonly erreur = computed(() => {
    const code = refusVisible(this.refus(), this.ajoutTente());
    if (code === null) {
      return null;
    }
    // Le doublon est nommé tel qu'il est déjà écrit, dans la liste de la famille ou dans le jeu.
    const existant =
      code === 'ALIBI_DU_JEU'
        ? alibiEnDouble(ALIBIS, this.saisie())
        : alibiEnDouble(this.alibis(), this.saisie());
    return messageErreurAlibiFamille(code, existant);
  });

  protected readonly libelleRetrait = libelleRetrait;

  protected surSaisie(evenement: Event): void {
    this.saisie.set(valeurSaisie(evenement));
    this.ajoutTente.set(false);
  }

  protected ajouter(evenement: Event): void {
    evenement.preventDefault();
    if (this.alibisFamille.ajouter(this.saisie()) === null) {
      const alibi = this.alibis().at(-1);
      this.saisie.set('');
      this.ajoutTente.set(false);
      if (alibi !== undefined) {
        this.annonce.set(annonceAjout(alibi));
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
   * Le bouton cliqué disparaît avec sa ligne : le focus passe au bouton de
   * l'alibi suivant, sinon du précédent, sinon au champ « Nouvel alibi ».
   */
  protected retirer(position: number): void {
    // Après un retrait, la ligne suivante remonte et son bouton arrive sous le doigt : un double
    // toucher retirerait aussi l’alibi suivant, écrit à la main et impossible à récupérer.
    const maintenant = this.horloge();
    if (this.dernierRetrait !== null && toucherTropRapproche(this.dernierRetrait, maintenant)) {
      return;
    }
    this.dernierRetrait = maintenant;
    const alibi = this.alibis()[position];
    this.alibisFamille.retirer(position);
    if (alibi !== undefined) {
      this.annonce.set(annonceRetrait(alibi));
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
