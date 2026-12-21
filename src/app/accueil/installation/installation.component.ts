import { afterNextRender, Component, inject, Injector, input } from '@angular/core';
import { InstallationService } from '../../core/installation/installation.service';

/**
 * Carte discrète de l'accueil qui propose d'installer Papillotes sur l'écran d'accueil :
 * l'invite du navigateur quand il en a une, le chemin par le bouton Partager sur iPhone et iPad.
 */
@Component({
  selector: 'app-installation',
  templateUrl: './installation.component.html',
  styleUrl: './installation.component.scss',
})
export class InstallationComponent {
  protected readonly installation = inject(InstallationService);
  private readonly injector = inject(Injector);

  /** Élément stable de la page qui reçoit le focus quand la carte se range. */
  readonly cibleDuFocus = input<HTMLElement>();

  protected installer(): void {
    this.rendreLeFocusApresRangement();
    void this.installation.installer();
  }

  protected plusTard(): void {
    this.rendreLeFocusApresRangement();
    this.installation.plusTard();
  }

  /**
   * Le bouton touché disparaît avec la carte : sans cela, le focus retomberait sur la page et
   * un lecteur d'écran perdrait sa place.
   */
  private rendreLeFocusApresRangement(): void {
    afterNextRender(
      {
        write: () => {
          if (this.installation.carte() === null) {
            this.cibleDuFocus()?.focus();
          }
        },
      },
      { injector: this.injector },
    );
  }
}
