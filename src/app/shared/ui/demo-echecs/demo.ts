import { avecInsecables } from '../regles/regles';
import {
  deplacer,
  lirePosition,
  type CampAuxEchecs,
  type Case,
  type Position,
  type TypeDePiece,
} from './echiquier';

/** Le temps d'un camp, quand le téléphone sert de pendule. */
export interface TempsDeDemo {
  /** Tel que la pendule l'affiche : « 14:52 », « 9,0 ». */
  readonly affichage: string;
  /** Ce temps s'écoule : il est mis en avant, et le dit. */
  readonly enMarche: boolean;
  /** Presque écoulé : en rouge sur la pendule, avec un signe ici. */
  readonly alerte: boolean;
}

/** Une étape de la démo : au plus un coup, une phrase, et ce que fait le téléphone. */
export interface EtapeDeDemo {
  /** Qui agit ; `null` quand personne ne joue. */
  readonly joueur: string | null;
  readonly coup?: readonly [depart: Case, arrivee: Case];
  /** Des cases à montrer en plus de celles du coup. */
  readonly cases?: readonly Case[];
  readonly texte: string;
  readonly telephone?: string;
  /** Ce que seul le lecteur de la démo voit, à côté de chaque camp. */
  readonly secrets?: Readonly<Partial<Record<CampAuxEchecs, string>>>;
  /** Le temps de chaque camp, affiché près des prénoms : pour un jeu qui montre sa pendule. */
  readonly temps?: Readonly<Record<CampAuxEchecs, TempsDeDemo>>;
}

export interface DemoEchecs {
  readonly camps: Readonly<Record<CampAuxEchecs, readonly string[]>>;
  /** La position de départ, premier champ d'une notation FEN. */
  readonly position: string;
  /** Les pièces à suivre des yeux, sur leur case de départ. */
  readonly marquees?: readonly Case[];
  readonly etapes: readonly EtapeDeDemo[];
}

const typographier = (secrets: NonNullable<EtapeDeDemo['secrets']>): typeof secrets =>
  Object.fromEntries(
    Object.entries(secrets).map(([camp, secret]) => [camp, avecInsecables(secret)]),
  );

/** Une démo écrite avec des espaces simples, rendue avec la typographie française. */
export function ecrireDemo(demo: DemoEchecs): DemoEchecs {
  return {
    ...demo,
    etapes: demo.etapes.map((etape) => ({
      ...etape,
      texte: avecInsecables(etape.texte),
      ...(etape.secrets === undefined ? {} : { secrets: typographier(etape.secrets) }),
      ...(etape.telephone === undefined ? {} : { telephone: avecInsecables(etape.telephone) }),
    })),
  };
}

function positionInitiale({ position, marquees = [] }: DemoEchecs): Position {
  return marquees.reduce<Position>((posees, nom) => {
    const piece = posees[nom];
    if (piece === undefined) {
      throw new Error(`Aucune pièce à marquer en ${nom}`);
    }
    return { ...posees, [nom]: { ...piece, marquee: true } };
  }, lirePosition(position));
}

/** La position après chaque étape. */
export function positionsDeLaDemo(demo: DemoEchecs): Position[] {
  let position = positionInitiale(demo);
  return demo.etapes.map(({ coup }) => {
    if (coup !== undefined) {
      position = deplacer(position, coup[0], coup[1]);
    }
    return position;
  });
}

const FEMININS: readonly TypeDePiece[] = ['tour', 'dame'];

/** « le cavalier blanc », « la tour noire » */
function nommer(type: TypeDePiece, camp: CampAuxEchecs): string {
  return FEMININS.includes(type)
    ? `la ${type} ${camp === 'blancs' ? 'blanche' : 'noire'}`
    : `le ${type} ${camp === 'blancs' ? 'blanc' : 'noir'}`;
}

/** Ce que montre l'échiquier à cette étape, pour qui ne le voit pas. */
export function decrireLeCoup(demo: DemoEchecs, rang: number): string {
  const { coup } = demo.etapes[rang];
  if (coup === undefined) {
    return 'Échiquier. Aucune pièce ne bouge.';
  }
  const [depart, arrivee] = coup;
  const avant = rang === 0 ? positionInitiale(demo) : positionsDeLaDemo(demo)[rang - 1];
  const [piece, prise] = [avant[depart], avant[arrivee]];
  if (piece === undefined) {
    throw new Error(`Aucune pièce en ${depart}`);
  }
  const sujet = nommer(piece.type, piece.camp);
  const suite = prise === undefined ? '' : ` et prend ${nommer(prise.type, prise.camp)}`;
  return `Échiquier. ${sujet[0].toUpperCase()}${sujet.slice(1)} va de ${depart} à ${arrivee}${suite}.`;
}

/**
 * Les temps de l'étape, pour qui ne les voit pas : lequel s'écoule, lequel est en alerte. `null`
 * quand la démo ne montre pas de pendule.
 */
export function decrireLesTemps({ temps }: EtapeDeDemo): string | null {
  if (temps === undefined) {
    return null;
  }
  const dire = (camp: CampAuxEchecs): string => {
    const { affichage, enMarche, alerte } = temps[camp];
    const etat = `${enMarche ? 'il s’écoule' : 'arrêté'}${alerte ? ', en alerte' : ''}`;
    return `Temps des ${camp} : ${affichage}, ${etat}.`;
  };
  return avecInsecables(`${dire('blancs')} ${dire('noirs')}`);
}

const ORDRE: readonly TypeDePiece[] = ['roi', 'dame', 'tour', 'fou', 'cavalier', 'pion'];

/** « Blancs : roi e1, dame d1… Noirs : … » */
export function decrireLaPosition(position: Position): string {
  const pieces = (camp: CampAuxEchecs): string =>
    ORDRE.flatMap((type) =>
      (Object.keys(position) as Case[])
        .filter((nom) => position[nom]?.camp === camp && position[nom]?.type === type)
        .sort()
        .map((nom) => `${type} ${nom}`),
    ).join(', ');
  return avecInsecables(`Blancs : ${pieces('blancs')}. Noirs : ${pieces('noirs')}.`);
}
