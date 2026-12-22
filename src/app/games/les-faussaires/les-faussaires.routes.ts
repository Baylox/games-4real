import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationFaussairesComponent } from './ui/configuration/configuration-faussaires.component';
import { PartieFaussairesComponent } from './ui/partie/partie-faussaires.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionFaussairesStore } from './ui/session-faussaires.store';

export const ROUTES_FAUSSAIRES: Routes = [
  {
    path: '',
    providers: [SessionFaussairesStore],
    children: [
      {
        path: '',
        title: 'Les faussaires – La Veillée',
        component: ConfigurationFaussairesComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('les-faussaires', SessionFaussairesStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie des Faussaires – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieFaussairesComponent,
      },
    ],
  },
];
