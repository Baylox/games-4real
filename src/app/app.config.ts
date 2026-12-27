import {
  isDevMode,
  provideBrowserGlobalErrorListeners,
  type ApplicationConfig,
} from '@angular/core';
import { provideRouter, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { fournirMotsFamilleAuTransfert } from './games/intrus/ui/mots-famille.service';
import { fournirThemesFamilleAuTransfert } from './games/la-bombe/ui/themes-famille.service';
import { fournirAlibisFamilleAuTransfert } from './games/les-complices/ui/alibis-famille.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Le hachage dans l'URL évite toute configuration serveur sur GitHub Pages.
    provideRouter(
      routes,
      withHashLocation(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    // Mode hors ligne : le service worker met tout le site en cache à la première visite.
    // Chemin relatif, résolu depuis `<base href>` : sa portée est donc `/games-4real/` en ligne.
    // Une nouvelle version est téléchargée en arrière-plan et servie à l'ouverture suivante :
    // rien ici ne recharge la page, pour ne jamais couper une partie.
    // Absent en développement (`npm start`), où il gênerait le rechargement à chaud.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
    // « Changer de téléphone » emporte les mots de la famille de L'intrus, les thèmes de la
    // famille de La bombe et les alibis de la famille des Complices, sans que le cœur de
    // l'application connaisse ces jeux.
    fournirMotsFamilleAuTransfert(),
    fournirThemesFamilleAuTransfert(),
    fournirAlibisFamilleAuTransfert(),
  ],
};
