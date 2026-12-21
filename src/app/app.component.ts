import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FocusApresNavigationService } from './core/navigation/focus-apres-navigation.service';
import { InstallationService } from './core/installation/installation.service';
import { ConfortLectureService } from './core/preferences/confort-lecture.service';
import { EcranAllumeService } from './core/veille/ecran-allume.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <main class="page">
      <router-outlet />
    </main>
  `,
})
export class AppComponent {
  constructor() {
    // Grand texte et fort contraste s'appliquent dès l'ouverture, quel que soit l'écran.
    inject(ConfortLectureService);
    // L'écran reste allumé sur les écrans de partie de chaque jeu, et s'éteint ailleurs.
    inject(EcranAllumeService);
    // Le navigateur peut annoncer que l'appli s'installe avant même l'arrivée sur l'accueil.
    inject(InstallationService);
    // Après un changement d'écran, le focus perdu va sur le titre du nouvel écran.
    inject(FocusApresNavigationService);
  }
}
