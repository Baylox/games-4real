import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationComponent } from './ui/configuration/configuration.component';
import { MotsFamilleComponent } from './ui/mots-famille/mots-famille.component';
import { PartieIntrusComponent } from './ui/partie/partie-intrus.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionIntrusStore } from './ui/session-intrus.store';

export const ROUTES_INTRUS: Routes = [
  {
    path: '',
    providers: [SessionIntrusStore],
    children: [
      { path: '', title: 'L’intrus – Papillotes', component: ConfigurationComponent },
      {
        path: 'mots-de-la-famille',
        title: 'Mots de la famille – Papillotes',
        component: MotsFamilleComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('intrus', SessionIntrusStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie de L’intrus – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartieIntrusComponent,
      },
    ],
  },
];
