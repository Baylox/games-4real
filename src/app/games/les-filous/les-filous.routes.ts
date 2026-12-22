import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationFilousComponent } from './ui/configuration/configuration-filous.component';
import { PartieFilousComponent } from './ui/partie/partie-filous.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionFilousStore } from './ui/session-filous.store';

export const ROUTES_FILOUS: Routes = [
  {
    path: '',
    providers: [SessionFilousStore],
    children: [
      {
        path: '',
        title: 'Les filous – La Veillée',
        component: ConfigurationFilousComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('les-filous', SessionFilousStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie des Filous – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieFilousComponent,
      },
    ],
  },
];
