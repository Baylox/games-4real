import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/configuration-retenue';
import { ConfigurationComplicesComponent } from './ui/configuration/configuration-complices.component';
import { PartieComplicesComponent } from './ui/partie/partie-complices.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionComplicesStore } from './ui/session-complices.store';

export const ROUTES_COMPLICES: Routes = [
  {
    path: '',
    providers: [SessionComplicesStore],
    children: [
      {
        path: '',
        title: 'Les complices – La Veillée',
        component: ConfigurationComplicesComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('les-complices', SessionComplicesStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie des Complices – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieComplicesComponent,
      },
    ],
  },
];
