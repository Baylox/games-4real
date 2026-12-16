import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationPenduleComponent } from './ui/configuration/configuration-pendule.component';
import { PartiePenduleComponent } from './ui/partie/partie-pendule.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionPenduleStore } from './ui/session-pendule.store';

export const ROUTES_PENDULE: Routes = [
  {
    path: '',
    providers: [SessionPenduleStore],
    children: [
      {
        path: '',
        title: 'La pendule d’échecs – Papillotes',
        component: ConfigurationPenduleComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('la-pendule', SessionPenduleStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie de La pendule d’échecs – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartiePenduleComponent,
      },
    ],
  },
];
