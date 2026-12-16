import type { Routes } from '@angular/router';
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
        title: 'Le chrono à l’aveugle – Papillotes',
        component: ConfigurationChronoComponent,
      },
      {
        path: 'partie',
        title: 'Partie du Chrono à l’aveugle – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartieChronoComponent,
      },
    ],
  },
];
