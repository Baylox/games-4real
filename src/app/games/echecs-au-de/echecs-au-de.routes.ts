import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationEchecsAuDeComponent } from './ui/configuration/configuration-echecs-au-de.component';
import { PartieEchecsAuDeComponent } from './ui/partie/partie-echecs-au-de.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionEchecsAuDeStore } from './ui/session-echecs-au-de.store';

export const ROUTES_ECHECS_AU_DE: Routes = [
  {
    path: '',
    providers: [SessionEchecsAuDeStore],
    children: [
      {
        path: '',
        title: 'Échecs au dé – Papillotes',
        component: ConfigurationEchecsAuDeComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('echecs-au-de', SessionEchecsAuDeStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie d’Échecs au dé – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartieEchecsAuDeComponent,
      },
    ],
  },
];
