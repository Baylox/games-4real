import { Component, inject } from '@angular/core';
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
}
