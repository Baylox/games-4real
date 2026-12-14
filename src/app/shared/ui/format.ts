export function formaterPoints(points: number): string {
  return `${points} ${Math.abs(points) >= 2 ? 'points' : 'point'}`;
}

export function formaterJoueurs(nombre: number): string {
  return `${nombre} ${Math.abs(nombre) >= 2 ? 'joueurs' : 'joueur'}`;
}

export function listerPrenoms(prenoms: readonly string[]): string {
  if (prenoms.length <= 1) {
    return prenoms[0] ?? '';
  }
  return `${prenoms.slice(0, -1).join(', ')} et ${prenoms[prenoms.length - 1]}`;
}
