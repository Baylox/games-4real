import type { Routes } from '@angular/router';
import { rejouerGuard } from '../rejouer.guard';
import { configurationRetenue } from './session/reglages';
import { ConfigurationBombeComponent } from './ui/configuration/configuration-bombe.component';
import { PartieBombeComponent } from './ui/partie/partie-bombe.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionBombeStore } from './ui/session-bombe.store';
import { ThemesFamilleComponent } from './ui/themes-famille/themes-famille.component';

export const ROUTES_BOMBE: Routes = [
  {
    path: '',
    providers: [SessionBombeStore],
    children: [
      { path: '', title: 'La bombe – La Veillée', component: ConfigurationBombeComponent },
      {
        path: 'themes-de-la-famille',
        title: 'Thèmes de la famille – La Veillée',
        component: ThemesFamilleComponent,
      },
      {
        path: 'rejouer',
        canActivate: [rejouerGuard('la-bombe', SessionBombeStore, configurationRetenue)],
        children: [],
      },
      {
        path: 'partie',
        title: 'Partie de La bombe – La Veillée',
        canActivate: [partieEnCoursGuard],
        component: PartieBombeComponent,
      },
    ],
  },
];
