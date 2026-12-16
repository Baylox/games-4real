import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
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
  }
}
