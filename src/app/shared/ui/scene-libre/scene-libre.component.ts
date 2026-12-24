import { Component } from '@angular/core';

/**
 * Un décor qui prend la place libre entre le texte et les boutons, jamais plus : il ne fait pas
 * défiler l'écran, et s'efface quand il n'a plus la place d'exister.
 */
@Component({
  selector: 'app-scene-libre',
  template: `<div class="scene"><ng-content /></div>`,
  styleUrl: './scene-libre.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class SceneLibreComponent {}
