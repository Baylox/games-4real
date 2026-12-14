import { Component, input, output } from '@angular/core';
import { PapilloteComponent } from '../../../../shared/ui/papillote/papillote.component';
import type { JoueurAffiche } from '../vue-partie';

@Component({
  selector: 'app-indices',
  imports: [PapilloteComponent],
  templateUrl: './indices.component.html',
  styleUrl: './indices.component.scss',
  host: { class: 'ecran' },
})
export class IndicesComponent {
  readonly tour = input.required<number>();
  readonly ordre = input.required<readonly JoueurAffiche[]>();

  readonly voter = output<void>();
}
