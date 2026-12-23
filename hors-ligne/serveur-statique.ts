/**
 * Sert le build de production comme le fait GitHub Pages : des fichiers statiques sous
 * `/games-4real/`, sans repli vers `index.html`. Utilisé par le contrôle hors ligne.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const PREFIXE = '/games-4real/';
const DOSSIER = resolve('dist/games-4real/browser');
const PORT = Number(process.env['PORT_HORS_LIGNE'] ?? 4300);

const TYPES: Readonly<Record<string, string>> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** Fichier du build demandé par l'adresse, `null` s'il n'existe pas ou sort du dossier servi. */
function fichierDemande(adresse: string): string | null {
  const chemin = decodeURIComponent(new URL(adresse, 'http://localhost').pathname);
  if (!chemin.startsWith(PREFIXE)) {
    return null;
  }
  const relatif = chemin.slice(PREFIXE.length);
  const fichier = normalize(join(DOSSIER, relatif === '' ? 'index.html' : relatif));
  if (!fichier.startsWith(DOSSIER + sep) || !existsSync(fichier) || !statSync(fichier).isFile()) {
    return null;
  }
  return fichier;
}

if (!existsSync(join(DOSSIER, 'index.html'))) {
  console.error(
    `Aucun build dans ${DOSSIER} : lance d’abord « npm run build -- --base-href ${PREFIXE} ».`,
  );
  process.exit(1);
}

createServer((requete, reponse) => {
  const fichier = fichierDemande(requete.url ?? '/');
  if (fichier === null) {
    reponse.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    reponse.end('Introuvable');
    return;
  }
  reponse.writeHead(200, {
    'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  createReadStream(fichier).pipe(reponse);
}).listen(PORT, () => {
  console.log(`Build de production servi sur http://localhost:${PORT}${PREFIXE}`);
});
