import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { HORLOGE } from '../horloge.token';
import { StockageService } from '../stockage/stockage.service';
import {
  carteAMontrer,
  enregistrerPlusTard,
  estSafariDIPhoneOuDIPad,
  lirePlusTard,
  REQUETE_AFFICHAGE_AUTONOME,
  type CarteInstallation,
} from './installation';

/** L'événement `beforeinstallprompt`, absent des types du DOM car propre à Chromium. */
interface InviteInstallation extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Écoute le navigateur pour savoir si l'appli peut s'installer sur l'écran d'accueil.
 * La décision de montrer la carte, et laquelle, revient à `carteAMontrer`.
 */
@Injectable({ providedIn: 'root' })
export class InstallationService {
  private readonly stockage = inject(StockageService);
  private readonly horloge = inject(HORLOGE);
  private readonly fenetre = inject(DOCUMENT).defaultView;

  private readonly invite = signal<InviteInstallation | null>(null);
  private readonly installee = signal(this.affichageAutonome());
  private readonly plusTardLe = signal(lirePlusTard(this.stockage));
  private readonly safari = this.estSafariDIPhoneOuDIPad();

  readonly carte = computed<CarteInstallation>(() =>
    carteAMontrer({
      dejaInstallee: this.installee(),
      inviteDisponible: this.invite() !== null,
      safariDIPhoneOuDIPad: this.safari,
      plusTardLe: this.plusTardLe(),
      maintenant: this.horloge(),
    }),
  );

  private readonly surInvite = (evenement: Event): void => {
    // Sans cela, Chrome afficherait sa propre bannière : c'est la carte de l'accueil qui propose.
    evenement.preventDefault();
    this.invite.set(evenement as InviteInstallation);
  };

  private readonly surInstallation = (): void => {
    this.invite.set(null);
    this.installee.set(true);
  };

  constructor() {
    const fenetre = this.fenetre;
    if (fenetre === null) {
      return;
    }
    fenetre.addEventListener('beforeinstallprompt', this.surInvite);
    fenetre.addEventListener('appinstalled', this.surInstallation);
    inject(DestroyRef).onDestroy(() => {
      fenetre.removeEventListener('beforeinstallprompt', this.surInvite);
      fenetre.removeEventListener('appinstalled', this.surInstallation);
    });
  }

  /** Ouvre l'invite du navigateur ; elle ne sert qu'une fois. Un refus vaut « Plus tard ». */
  async installer(): Promise<void> {
    const invite = this.invite();
    if (invite === null) {
      return;
    }
    this.invite.set(null);
    try {
      await invite.prompt();
      const choix = await invite.userChoice;
      if (choix.outcome === 'dismissed') {
        this.plusTard();
      }
    } catch {
      // Le navigateur a refusé d'ouvrir l'invite : la carte reste simplement rangée.
    }
  }

  plusTard(): void {
    const maintenant = this.horloge();
    this.plusTardLe.set(maintenant);
    enregistrerPlusTard(this.stockage, maintenant);
  }

  private affichageAutonome(): boolean {
    const fenetre = this.fenetre;
    if (fenetre === null) {
      return false;
    }
    // Safari sur iPhone ne connaît `display-mode` que depuis peu : il garde `navigator.standalone`.
    const safariAutonome = (fenetre.navigator as { standalone?: boolean }).standalone === true;
    const autonome =
      typeof fenetre.matchMedia === 'function' &&
      fenetre.matchMedia(REQUETE_AFFICHAGE_AUTONOME).matches;
    return safariAutonome || autonome;
  }

  private estSafariDIPhoneOuDIPad(): boolean {
    const navigateur = this.fenetre?.navigator;
    return (
      navigateur !== undefined &&
      estSafariDIPhoneOuDIPad(navigateur.userAgent, navigateur.maxTouchPoints ?? 0)
    );
  }
}
