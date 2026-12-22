import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationGrainComponent } from './ui/configuration/configuration-grain.component';
import { PartieGrainComponent } from './ui/partie/partie-grain.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionGrainStore } from './ui/session-grain.store';

export const ROUTES_GRAIN_DE_SABLE: Routes = [
  {
    path: '',
    providers: [SessionGrainStore],
    children: [
      { path: '', title: 'Le grain de sable – La Veillée', component: ConfigurationGrainComponent },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('le-grain-de-sable', SessionGrainStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie du Grain de sable – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieGrainComponent,
      },
    ],
  },
];
