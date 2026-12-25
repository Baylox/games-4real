import { ecrireDemo, type DemoEchecs, type EtapeDeDemo } from '../../../shared/ui/demo-echecs/demo';
import { POSITION_DE_DEPART } from '../../../shared/ui/demo-echecs/echiquier';
import { enAlerte, formaterPendule, SEUIL_ALERTE_EN_MS } from '../domaine/temps';
import type { Configuration } from '../domaine/types';
import {
  commencer,
  constaterChute,
  declarerFin,
  demarrerSession,
  restantsA,
  toucher,
} from '../session/session';
import type { Instant, SessionPendule } from '../session/types';
import { titreFin } from './libelles';

/** La partie de l'exemple des règles : Léa, qui débute, a plus de temps que Bruno. */
const PARTIE: Configuration = { prenoms: ['Léa', 'Bruno'], minutes: [15, 5], ajout: 0 };
const [LEA, BRUNO] = PARTIE.prenoms;
const [BLANCS, NOIRS] = [0, 1] as const;

/** `secondes` après « Commencer », sur les deux horloges. */
const a = (secondes: number): Instant => ({
  murale: secondes * 1_000,
  monotone: secondes * 1_000,
});

/** Les deux temps, tels que la pendule les montre à cet instant de la partie. */
function temps(session: SessionPendule, instant: Instant): NonNullable<EtapeDeDemo['temps']> {
  const { etape } = session;
  const [blancs, noirs] = restantsA(session, instant).map((restant, joueur) => ({
    affichage: formaterPendule(restant),
    enMarche: etape.phase === 'tour' && etape.joueur === joueur,
    // L'écran de fin donne les temps restants sans alerte.
    alerte: etape.phase !== 'fin' && enAlerte(restant),
  }));
  return { blancs, noirs };
}

/**
 * Une partie éclair en huit étapes, « Voir une démo » : « Commencer », toucher sa moitié, l'oubli,
 * les dernières secondes, la chute du temps, puis l'autre fin, le mat. Les temps affichés sont
 * ceux de la vraie session, rejouée geste après geste : la démo ne peut pas dire autre chose que
 * le jeu.
 */
export function demoDuJeu(): DemoEchecs {
  const prete = demarrerSession(PARTIE);
  const commencee = commencer(prete, a(0));
  // Léa joue en 12 secondes et touche sa moitié.
  const auTourDeBruno = toucher(commencee, BLANCS, a(12));
  // Bruno joue, oublie sa moitié, et ne la touche que 40 secondes après Léa.
  const oubliRepare = toucher(auTourDeBruno, NOIRS, a(52));
  // Léa joue en 12 secondes : Bruno a un mat en un coup, et 4 minutes 20 pour le jouer.
  const matEnVue = toucher(oubliRepare, BLANCS, a(64));
  const dernieresSecondes = a(64 + 4 * 60 + 11);
  const tombe = constaterChute(matEnVue, a(64 + 4 * 60 + 20));
  // L'autre fin : Bruno joue le mat 4 secondes avant la chute, et le déclare.
  const declare = declarerFin(matEnVue, a(64 + 4 * 60 + 16), { comment: 'mat', gagnant: NOIRS });

  return ecrireDemo({
    camps: { blancs: [LEA], noirs: [BRUNO] },
    position: POSITION_DE_DEPART,
    etapes: [
      {
        joueur: null,
        texte: `Le téléphone est posé à côté de l’échiquier, une moitié de l’écran face à chaque joueur. ${LEA} débute : elle a ${PARTIE.minutes[BLANCS]} minutes. ${BRUNO} n’en a que ${PARTIE.minutes[NOIRS]}.`,
        telephone: 'Le téléphone affiche le temps de chacun. Il attend « Commencer ».',
        temps: temps(prete, a(0)),
      },
      {
        joueur: LEA,
        texte: `${LEA} a les blancs. On touche « Commencer » : les blancs commencent, et leur temps s’écoule.`,
        telephone: `Le téléphone décompte le temps de ${LEA}. Celui de ${BRUNO} ne bouge pas.`,
        temps: temps(commencee, a(3)),
      },
      {
        joueur: LEA,
        coup: ['g2', 'g4'],
        texte: `${LEA} joue son coup, puis touche sa moitié de l’écran. Son temps s’arrête, celui de ${BRUNO} part.`,
        telephone: `La moitié de ${BRUNO} s’éclaire : c’est à lui de jouer.`,
        temps: temps(auTourDeBruno, a(13)),
      },
      {
        joueur: BRUNO,
        coup: ['e7', 'e5'],
        texte: `L’oubli classique : ${BRUNO} joue son coup, mais il ne touche pas sa moitié. Son temps continue de s’écouler.`,
        telephone: `Le téléphone attend que ${BRUNO} touche sa moitié. Toucher celle de ${LEA} ne fait rien.`,
        temps: temps(auTourDeBruno, a(37)),
      },
      {
        joueur: LEA,
        coup: ['f2', 'f3'],
        texte: `${BRUNO} touche enfin sa moitié. ${LEA} joue à son tour, puis touche la sienne.`,
        telephone: `Le téléphone a décompté à ${BRUNO} tout le temps de son oubli.`,
        temps: temps(matEnVue, a(64)),
      },
      {
        joueur: BRUNO,
        cases: ['d8', 'h4'],
        texte: `${BRUNO} a vu un mat avec sa dame. Il vérifie longtemps, trop longtemps. Sous ${SEUIL_ALERTE_EN_MS / 1_000} secondes, son temps passe en rouge.`,
        telephone: 'Si les sons sont activés, le téléphone bipe à chaque seconde.',
        temps: temps(matEnVue, dernieresSecondes),
      },
      {
        joueur: null,
        texte: `Le temps de ${BRUNO} tombe à zéro. ${BRUNO} a perdu, même s’il allait gagner.`,
        telephone: `Le téléphone affiche : « ${titreFin('temps', LEA)} ».`,
        temps: temps(tombe, dernieresSecondes),
      },
      {
        joueur: BRUNO,
        coup: ['d8', 'h4'],
        texte: `Autre fin : si ${BRUNO} avait joué à temps, sa dame faisait mat. Mat ou abandon : on touche « Fin de partie », puis le prénom du vainqueur.`,
        telephone: `On touche « ${BRUNO} ». Le téléphone affiche : « ${titreFin('mat', BRUNO)} ».`,
        temps: temps(declare, dernieresSecondes),
      },
    ],
  });
}
