import { fautesDeLectureFacile } from '../regles/aides-test';
import { deplacer, lirePosition, type CampAuxEchecs, type Case, type Position } from './echiquier';
import { positionsDeLaDemo, type DemoEchecs } from './demo';

/**
 * Un petit arbitre d'échecs, pour les tests seulement : il vérifie que chaque coup d'une démo est
 * légal. Ni roque, ni prise en passant, ni promotion : les démos n'en montrent pas.
 */

type Coordonnees = readonly [colonne: number, rangee: number];

const lire = (nom: Case): Coordonnees => [nom.charCodeAt(0) - 97, Number(nom[1]) - 1];
const nommer = ([colonne, rangee]: Coordonnees): Case =>
  `${String.fromCharCode(97 + colonne)}${rangee + 1}` as Case;
const surLePlateau = ([colonne, rangee]: Coordonnees): boolean =>
  colonne >= 0 && colonne < 8 && rangee >= 0 && rangee < 8;

const DROITES: readonly Coordonnees[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAGONALES: readonly Coordonnees[] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const SAUTS: readonly Coordonnees[] = [1, 2].flatMap((x) =>
  [1, -1].flatMap((sx) => [1, -1].map((sy): Coordonnees => [x * sx, (3 - x) * sy])),
);

export const adverse = (camp: CampAuxEchecs): CampAuxEchecs =>
  camp === 'blancs' ? 'noirs' : 'blancs';

/** Les cases où la pièce posée en `depart` peut aller, sans regarder si son roi reste en prise. */
export function destinations(position: Position, depart: Case): Case[] {
  const piece = position[depart];
  if (piece === undefined) {
    return [];
  }
  const origine = lire(depart);
  const pas = ([dx, dy]: Coordonnees, nombre = 1): Coordonnees => [
    origine[0] + dx * nombre,
    origine[1] + dy * nombre,
  ];
  const occupant = (la: Coordonnees): CampAuxEchecs | null => position[nommer(la)]?.camp ?? null;
  const libreOuPrise = (la: Coordonnees): boolean =>
    surLePlateau(la) && occupant(la) !== piece.camp;
  const glisser = (directions: readonly Coordonnees[]): Coordonnees[] =>
    directions.flatMap((direction) => {
      const atteintes: Coordonnees[] = [];
      for (let nombre = 1; libreOuPrise(pas(direction, nombre)); nombre += 1) {
        atteintes.push(pas(direction, nombre));
        if (occupant(pas(direction, nombre)) !== null) {
          break;
        }
      }
      return atteintes;
    });

  const cases = (): Coordonnees[] => {
    switch (piece.type) {
      case 'tour':
        return glisser(DROITES);
      case 'fou':
        return glisser(DIAGONALES);
      case 'dame':
        return glisser([...DROITES, ...DIAGONALES]);
      case 'roi':
        return [...DROITES, ...DIAGONALES].map((d) => pas(d)).filter(libreOuPrise);
      case 'cavalier':
        return SAUTS.map((d) => pas(d)).filter(libreOuPrise);
      case 'pion': {
        const sens = piece.camp === 'blancs' ? 1 : -1;
        const enPlace = origine[1] === (piece.camp === 'blancs' ? 1 : 6);
        const avances = [pas([0, sens]), pas([0, 2 * sens])].slice(0, enPlace ? 2 : 1);
        const bloquee = avances.findIndex((la) => !surLePlateau(la) || occupant(la) !== null);
        return [
          ...avances.slice(0, bloquee === -1 ? avances.length : bloquee),
          ...[pas([-1, sens]), pas([1, sens])].filter(
            (la) => surLePlateau(la) && occupant(la) === adverse(piece.camp),
          ),
        ];
      }
    }
  };
  return cases().map(nommer);
}

const casesDe = (position: Position, camp: CampAuxEchecs): Case[] =>
  (Object.keys(position) as Case[]).filter((nom) => position[nom]?.camp === camp);

/** Vrai si une pièce adverse attaque le roi de `camp`. */
export function enEchec(position: Position, camp: CampAuxEchecs): boolean {
  const roi = casesDe(position, camp).find((nom) => position[nom]?.type === 'roi');
  return (
    roi !== undefined &&
    casesDe(position, adverse(camp)).some((nom) => destinations(position, nom).includes(roi))
  );
}

/** Vrai si `camp` est mat : son roi est attaqué, et aucun coup ne le sauve. */
export function estMat(position: Position, camp: CampAuxEchecs): boolean {
  return (
    enEchec(position, camp) &&
    casesDe(position, camp).every((depart) =>
      destinations(position, depart).every((arrivee) =>
        enEchec(deplacer(position, depart, arrivee), camp),
      ),
    )
  );
}

function fautesDePosition(position: Position, avecEchec: boolean): string[] {
  const fautes: string[] = [];
  for (const camp of ['blancs', 'noirs'] as const) {
    const pieces = casesDe(position, camp).map((nom) => ({ nom, type: position[nom]?.type }));
    const nombre = (type: string): number => pieces.filter((piece) => piece.type === type).length;
    if (nombre('roi') !== 1) {
      fautes.push(`${camp} : ${nombre('roi')} roi`);
    }
    if (nombre('pion') > 8 || nombre('dame') > 1) {
      fautes.push(`${camp} : trop de pions ou de dames`);
    }
    if (pieces.some(({ nom, type }) => type === 'pion' && /[18]/.test(nom))) {
      fautes.push(`${camp} : un pion au bord`);
    }
    const teintes = pieces
      .filter(({ type }) => type === 'fou')
      .map(({ nom }) => (lire(nom)[0] + lire(nom)[1]) % 2);
    if (new Set(teintes).size !== teintes.length) {
      fautes.push(`${camp} : deux fous sur la même couleur`);
    }
  }
  if (avecEchec && enEchec(position, 'noirs')) {
    fautes.push('les noirs sont en échec, au tour des blancs');
  }
  return fautes;
}

/**
 * Ce qui cloche dans une démo ; une liste vide si tout va bien. La position de départ est
 * plausible, les blancs commencent, les camps jouent chacun leur tour, chaque coup est légal et
 * joué par quelqu'un de ce camp. `avecEchec` faux : on a le droit de laisser son roi en prise.
 */
export function fautesDeLaDemo(demo: DemoEchecs, avecEchec = true): string[] {
  const fautes = fautesDePosition(lirePosition(demo.position), avecEchec);
  const positions = positionsDeLaDemo(demo);
  let auTrait: CampAuxEchecs = 'blancs';
  demo.etapes.forEach(({ coup, joueur, texte, telephone }, rang) => {
    const ici = `étape ${rang + 1}`;
    // Son coup joué, un joueur peut encore toucher le téléphone avant de passer la main.
    const toujoursLui = coup === undefined && joueur === demo.etapes[rang - 1]?.joueur;
    if (joueur !== null && !toujoursLui && !demo.camps[auTrait].includes(joueur)) {
      fautes.push(`${ici} : ${joueur} joue hors de son tour`);
    }
    fautes.push(
      ...fautesDeLectureFacile({
        but: 'But.',
        etapes: [texte, telephone].filter((ligne) => ligne !== undefined),
        details: [],
      }).map((faute) => `${ici} : ${faute}`),
    );
    if (coup === undefined) {
      return;
    }
    const avant = positions[rang - 1] ?? lirePosition(demo.position);
    const [depart, arrivee] = coup;
    if (joueur === null || avant[depart]?.camp !== auTrait) {
      fautes.push(`${ici} : ${depart} n’est pas une pièce des ${auTrait}`);
    }
    if (!destinations(avant, depart).includes(arrivee)) {
      fautes.push(`${ici} : ${depart} ne va pas en ${arrivee}`);
    }
    if (avecEchec && (enEchec(positions[rang], auTrait) || avant[arrivee]?.type === 'roi')) {
      fautes.push(`${ici} : le roi reste en prise`);
    }
    auTrait = adverse(auTrait);
  });
  return fautes;
}
