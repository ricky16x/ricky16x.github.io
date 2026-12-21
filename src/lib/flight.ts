// The route the home page flies. The drawing is in lib/clouds.ts and components/ForwardView.tsx.

/** Distance between one project and the next. */
export const LEG = 1500;
export const SPEED = 100;
/** Feet above the cloud. */
export const CRUISE = 2400;

export interface Flight {
  z: number;
  roll: number;
  pitch: number;
  altitude: number;
}

/** Where the route is, side to side, at a distance along it. */
export const routeX = (z: number) => 230 * Math.sin(z / 1500) + 110 * Math.sin(z / 830 + 1);

/** Which way the route points: sideways movement for each unit forward. */
export const routeHeading = (z: number) => (routeX(z + 5) - routeX(z - 5)) / 10;

/** How far to bank for the turn here, in degrees. Right is positive. */
export const routeBank = (z: number) => Math.max(-3, Math.min(3, (routeHeading(z + 60) - routeHeading(z - 60)) * 95));

/** The next project ahead, counting from 0, and how far away it is. */
export function nextFix(z: number): { index: number; distance: number } {
  const index = Math.max(0, Math.floor(z / LEG));
  return { index, distance: (index + 1) * LEG - z };
}
