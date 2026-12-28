/** The paths change scenery as you go: every few puzzle levels, and every course. */
export const ZONES = [
  { id: 'meadow', name: 'Green meadow' }, { id: 'desert', name: 'Sandstone pass' }, { id: 'ocean', name: 'Deep water' },
  { id: 'ice', name: 'Frozen peaks' }, { id: 'ember', name: 'Ember hills' }, { id: 'night', name: 'Night sky' },
];
export const ZONE_SIZE = 3;
export const zoneAt = (i: number) => ZONES[i % ZONES.length];
export const zoneOf = (level: number) => zoneAt(Math.floor((level - 1) / ZONE_SIZE));
