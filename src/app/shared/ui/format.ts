export function formaterPoints(points: number): string {
  return `${points} ${Math.abs(points) >= 2 ? 'points' : 'point'}`;
}
