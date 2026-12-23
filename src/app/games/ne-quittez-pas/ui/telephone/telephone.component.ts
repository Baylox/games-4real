import { Component } from '@angular/core';

/**
 * Le vieux téléphone à cadran de la sonnerie : deux images prérendues, l'appareil et son combiné,
 * qui tremble le temps des deux coups de sonnerie. Décoratif, et le même pour toute la table.
 */
@Component({
  selector: 'app-telephone',
  template: `
    <div class="telephone">
      <img src="objets/telephone-corps.webp" alt="" width="640" height="550" />
      <img
        class="telephone__combine"
        src="objets/telephone-combine.webp"
        alt=""
        width="640"
        height="550"
      />
    </div>
  `,
  styleUrl: './telephone.component.scss',
  host: { 'aria-hidden': 'true' },
})
export class TelephoneComponent {}
