import type { Routes } from '@angular/router';
import { ConfigurationComponent } from './ui/configuration/configuration.component';
import { PartieIntrusComponent } from './ui/partie/partie-intrus.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionIntrusStore } from './ui/session-intrus.store';

export const ROUTES_INTRUS: Routes = [
  {
    path: '',
    providers: [SessionIntrusStore],
    children: [
      { path: '', title: 'L’intrus – Jeux de Noël', component: ConfigurationComponent },
      {
        path: 'partie',
        title: 'Partie de L’intrus – Jeux de Noël',
        canActivate: [partieEnCoursGuard],
        component: PartieIntrusComponent,
      },
    ],
  },
];
