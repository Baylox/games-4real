import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationChronoComponent } from './ui/configuration/configuration-chrono.component';
import { PartieChronoComponent } from './ui/partie/partie-chrono.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionChronoStore } from './ui/session-chrono.store';

export const ROUTES_CHRONO: Routes = [
  {
    path: '',
    providers: [SessionChronoStore],
    children: [
      {
        path: '',
        title: 'Le chrono à l’aveugle – La Veillée',
        component: ConfigurationChronoComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('le-chrono', SessionChronoStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie du Chrono à l’aveugle – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieChronoComponent,
      },
    ],
  },
];
