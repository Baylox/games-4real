import type { Routes } from '@angular/router';
import { ConfigurationBombeComponent } from './ui/configuration/configuration-bombe.component';
import { PartieBombeComponent } from './ui/partie/partie-bombe.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionBombeStore } from './ui/session-bombe.store';

export const ROUTES_BOMBE: Routes = [
  {
    path: '',
    providers: [SessionBombeStore],
    children: [
      { path: '', title: 'La bombe – Papillotes', component: ConfigurationBombeComponent },
      {
        path: 'partie',
        title: 'Partie de La bombe – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartieBombeComponent,
      },
    ],
  },
];
