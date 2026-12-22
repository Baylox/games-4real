import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/configuration-retenue';
import { ConfigurationNuitComponent } from './ui/configuration/configuration-nuit.component';
import { PartieNuitComponent } from './ui/partie/partie-nuit.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionNuitStore } from './ui/session-nuit.store';

export const ROUTES_NUIT: Routes = [
  {
    path: '',
    providers: [SessionNuitStore],
    children: [
      {
        path: '',
        title: 'Ne quittez pas – La Veillée',
        component: ConfigurationNuitComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('ne-quittez-pas', SessionNuitStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie de Ne quittez pas – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieNuitComponent,
      },
    ],
  },
];
