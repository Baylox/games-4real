import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationTaupeComponent } from './ui/configuration/configuration-taupe.component';
import { PartieTaupeComponent } from './ui/partie/partie-taupe.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionTaupeStore } from './ui/session-taupe.store';

export const ROUTES_TAUPE: Routes = [
  {
    path: '',
    providers: [SessionTaupeStore],
    children: [
      {
        path: '',
        title: 'La taupe – La Veillée',
        component: ConfigurationTaupeComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('la-taupe', SessionTaupeStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie de La taupe – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieTaupeComponent,
      },
    ],
  },
];
