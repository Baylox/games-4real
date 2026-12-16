import type { Routes } from '@angular/router';
import { ConfigurationGuirlandeComponent } from './ui/configuration/configuration-guirlande.component';
import { PartieGuirlandeComponent } from './ui/partie/partie-guirlande.component';
import { partieEnCoursGuard } from './ui/partie-en-cours.guard';
import { SessionGuirlandeStore } from './ui/session-guirlande.store';

export const ROUTES_GUIRLANDE: Routes = [
  {
    path: '',
    providers: [SessionGuirlandeStore],
    children: [
      { path: '', title: 'La guirlande – Papillotes', component: ConfigurationGuirlandeComponent },
      {
        path: 'partie',
        title: 'Partie de La guirlande – Papillotes',
        canActivate: [partieEnCoursGuard],
        component: PartieGuirlandeComponent,
      },
    ],
  },
];
