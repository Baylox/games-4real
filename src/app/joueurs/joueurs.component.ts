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
import { ALEA } from '../core/alea.token';
import { HORLOGE } from '../core/horloge.token';
import {
  estEnPause,
  memePrenom,
  nettoyerPrenom,
  verifierPrenom,
  type CodeErreurJoueurs,
} from '../core/joueurs/joueurs';
import { JoueursService } from '../core/joueurs/joueurs.service';
import { toucherTropRapproche } from '../core/toucher/toucher';
import { ConfirmationComponent } from '../shared/ui/confirmation/confirmation.component';
import { CarteComponent } from '../shared/ui/carte/carte.component';
import { teinteDuPrenom } from '../shared/ui/teintes';
import { ChangerDeTelephoneComponent } from './changer-de-telephone/changer-de-telephone.component';
import {
  annonceAjoutJoueur,
  annoncePlaceJoueur,
  annonceRetraitJoueur,
  erreurVisible,
  messageErreurJoueurs,
  messageQuiCommence,
} from './messages';

const valeurSaisie = (evenement: Event): string => (evenement.target as HTMLInputElement).value;

@Component({
  selector: 'app-joueurs',
  imports: [ChangerDeTelephoneComponent, ConfirmationComponent, CarteComponent, RouterLink],
  templateUrl: './joueurs.component.html',
  styleUrl: './joueurs.component.scss',
  host: { class: 'ecran' },
})
export class JoueursComponent {
  private readonly joueurs = inject(JoueursService);
  private readonly alea = inject(ALEA);
  private readonly horloge = inject(HORLOGE);
  private readonly injector = inject(Injector);
  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('champ');
  private readonly messageMaximum = viewChild<ElementRef<HTMLElement>>('maximum');
  private readonly champEdition = viewChild<ElementRef<HTMLInputElement>>('champEdition');
  private readonly boutonMonter = viewChild<ElementRef<HTMLButtonElement>>('monter');
  private readonly boutonDescendre = viewChild<ElementRef<HTMLButtonElement>>('descendre');
  /** Un bouton « Modifier » par ligne qui n'est pas en édition, dans l'ordre de la liste. */
  private readonly boutonsModifier = viewChildren<ElementRef<HTMLButtonElement>>('modifier');

  protected readonly prenoms = this.joueurs.prenoms;
  protected readonly complet = this.joueurs.complet;
  private readonly enPause = this.joueurs.enPause;
  protected readonly messageComplet = messageErreurJoueurs('TROP_DE_JOUEURS', '');

  protected readonly peutTirerQuiCommence = this.joueurs.peutTirerQuiCommence;
  /** Le dernier joueur tiré, et combien de fois de suite il est ressorti. */
  private readonly tire = signal<{ readonly prenom: string; readonly fois: number } | null>(null);
  /** L'annonce ne vaut que tant que le joueur tiré est en tête de la liste. */
  protected readonly annonceQuiCommence = computed(() => {
    const tire = this.tire();
    const premier = this.prenoms()[0];
    return tire !== null && premier !== undefined && memePrenom(premier, tire.prenom)
      ? messageQuiCommence(premier, tire.fois)
      : '';
  });

  /** Lu par les lecteurs d'écran : ajout, retrait ou déplacement d'un joueur. */
  protected readonly annonce = signal('');

  protected readonly saisie = signal('');
  private readonly ajoutTente = signal(false);
  /** Heure du dernier ajout réussi : un champ vide soumis juste après est un double toucher. */
  private dernierAjout: number | null = null;
  protected readonly erreurAjout = computed(() => {
    const code = erreurVisible(verifierPrenom(this.prenoms(), this.saisie()), this.ajoutTente());
    return code === null ? null : this.message(code, this.saisie());
  });

  protected readonly enEdition = signal<number | null>(null);
  protected readonly brouillon = signal('');
  private readonly enregistrementTente = signal(false);
  protected readonly erreurEdition = computed(() => {
    const index = this.enEdition();
    const code =
      index === null
        ? null
        : erreurVisible(
            verifierPrenom(this.prenoms(), this.brouillon(), index),
            this.enregistrementTente(),
          );
    return code === null ? null : this.message(code, this.brouillon(), index ?? undefined);
  });

  protected readonly retraitDemande = signal<number | null>(null);
  protected readonly prenomARetirer = computed(() => {
    const index = this.retraitDemande();
    return index === null ? '' : (this.prenoms()[index] ?? '');
  });
  protected readonly titreRetrait = computed(() => `Retirer ${this.prenomARetirer()} ?`);

  protected readonly couleurs = this.joueurs.couleurs;
  protected readonly teinteDuPrenom = teinteDuPrenom;

  protected estEnPause(prenom: string): boolean {
    return estEnPause(this.enPause(), prenom);
  }

  protected basculerPause(index: number): void {
    this.joueurs.basculerPause(index);
  }

  protected tirerQuiCommence(): void {
    this.enEdition.set(null);
    // Le même joueur ne compte « de suite » que si son annonce était encore affichée.
    const precedent = this.annonceQuiCommence() === '' ? null : this.tire();
    const prenom = this.joueurs.tirerQuiCommence(this.alea);
    if (prenom === null) {
      this.tire.set(null);
      return;
    }
    const fois =
      precedent !== null && memePrenom(precedent.prenom, prenom) ? precedent.fois + 1 : 1;
    this.tire.set({ prenom, fois });
  }

  protected surSaisie(evenement: Event): void {
    this.saisie.set(valeurSaisie(evenement));
    this.ajoutTente.set(false);
  }

  protected ajouter(evenement: Event): void {
    evenement.preventDefault();
    const maintenant = this.horloge();
    if (this.doubleToucherApresAjout(maintenant)) {
      this.champ()?.nativeElement.focus();
      return;
    }
    const prenom = nettoyerPrenom(this.saisie());
    if (this.joueurs.ajouter(this.saisie()) === null) {
      this.annonce.set(annonceAjoutJoueur(prenom));
      this.saisie.set('');
      this.ajoutTente.set(false);
      this.dernierAjout = maintenant;
    } else {
      this.ajoutTente.set(true);
    }
    if (this.complet()) {
      // La liste est pleine : le formulaire disparaît au rendu suivant. Le focus va au message
      // qui le remplace, pour qu'il soit lu au lieu de retomber sur la page.
      this.apresAffichage(() => this.messageMaximum()?.nativeElement.focus());
    } else {
      this.champ()?.nativeElement.focus();
    }
  }

  /** Le second toucher d'un double toucher sur « Ajouter » arrive sur le champ que l'ajout a vidé. */
  private doubleToucherApresAjout(maintenant: number): boolean {
    return (
      this.dernierAjout !== null &&
      nettoyerPrenom(this.saisie()) === '' &&
      toucherTropRapproche(this.dernierAjout, maintenant)
    );
  }

  protected editer(index: number): void {
    this.brouillon.set(this.prenoms()[index] ?? '');
    this.enregistrementTente.set(false);
    this.enEdition.set(index);
    // Le bouton cliqué disparaît : sans cela, le focus retomberait sur la page.
    this.apresAffichage(() => this.champEdition()?.nativeElement.focus());
  }

  /** Referme l'édition et rend le focus au bouton « Modifier » de la même ligne. */
  protected fermerEdition(index: number): void {
    this.enEdition.set(null);
    this.apresAffichage(() => this.boutonsModifier()[index]?.nativeElement.focus());
  }

  protected surBrouillon(evenement: Event): void {
    this.brouillon.set(valeurSaisie(evenement));
    this.enregistrementTente.set(false);
  }

  protected enregistrer(evenement: Event, index: number): void {
    evenement.preventDefault();
    this.enregistrementTente.set(true);
    if (this.joueurs.renommer(index, this.brouillon()) === null) {
      this.fermerEdition(index);
    }
  }

  protected deplacer(index: number, decalage: number): void {
    const prenom = this.prenoms()[index];
    this.joueurs.deplacer(index, index + decalage);
    if (prenom !== undefined && this.prenoms()[index + decalage] === prenom) {
      this.annonce.set(annoncePlaceJoueur(prenom, index + decalage + 1, this.prenoms().length));
    }
    this.enEdition.set(index + decalage);
    // La ligne bouge dans le DOM et le bouton peut devenir inactif en tête ou en queue : on rend
    // le focus au même bouton, ou à l’autre s’il ne peut plus servir.
    this.apresAffichage(() => {
      const meme = decalage < 0 ? this.boutonMonter() : this.boutonDescendre();
      const autre = decalage < 0 ? this.boutonDescendre() : this.boutonMonter();
      const cible = meme?.nativeElement.disabled ? autre : meme;
      cible?.nativeElement.focus();
    });
  }

  protected confirmerRetrait(): void {
    const index = this.retraitDemande();
    this.retraitDemande.set(null);
    this.enEdition.set(null);
    const prenom = index === null ? undefined : this.prenoms()[index];
    if (index !== null) {
      this.joueurs.retirer(index);
      if (prenom !== undefined && !this.prenoms().includes(prenom)) {
        this.annonce.set(annonceRetraitJoueur(prenom));
      }
      // La ligne en édition, et son bouton « Retirer », disparaissent : le focus va au champ
      // d'ajout, toujours affiché puisque la liste n'est plus pleine.
      this.apresFermetureDeLaModale(() => this.champ()?.nativeElement.focus());
    }
  }

  /** La liste vient d'être remplacée : une modification ouverte viserait un autre joueur. */
  protected surReprise(): void {
    this.enEdition.set(null);
  }

  private apresAffichage(action: () => void): void {
    afterNextRender({ write: action }, { injector: this.injector });
  }

  /**
   * Après le rendu, une fois la modale de confirmation refermée : elle se ferme pendant la phase
   * mixte et, tant qu'elle est ouverte, le reste de la page ne peut pas prendre le focus.
   */
  private apresFermetureDeLaModale(action: () => void): void {
    afterNextRender({ read: action }, { injector: this.injector });
  }

  private message(code: CodeErreurJoueurs, saisie: string, indexIgnore?: number): string {
    const existant = this.prenoms().find(
      (prenom, index) => index !== indexIgnore && memePrenom(prenom, saisie),
    );
    return messageErreurJoueurs(code, existant ?? nettoyerPrenom(saisie));
  }
}
