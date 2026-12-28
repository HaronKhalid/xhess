/** The puzzle path changes scenery every ten levels. */
export const ZONES = [
  { id: 'meadow', name: 'Green meadow' }, { id: 'desert', name: 'Sandstone pass' }, { id: 'ocean', name: 'Deep water' },
  { id: 'ice', name: 'Frozen peaks' }, { id: 'ember', name: 'Ember hills' }, { id: 'night', name: 'Night sky' },
];
export const ZONE_SIZE = 10;
export const zoneOf = (level: number) => ZONES[Math.floor((level - 1) / ZONE_SIZE) % ZONES.length];
