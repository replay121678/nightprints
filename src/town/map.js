// A1 is the north-west corner. Runs include both ends.
export const width = 16, height = 9;
export const streets = [
  'D2 J2', 'C4 K4', 'A6 O6',
  'E2 E6', 'G1 G7', 'I2 I7', 'K3 K6',
  'E2 E1 C1 C4', 'I2 I1 L1 L4 K4', 'E6 E8 J8 J7 K7 K6',
];
export const stones = ['E2', 'G2', 'I2', 'E4', 'G4', 'I4', 'K4', 'E6', 'G6', 'K6'];
// The east shop fills O6–P6. Routes start on the threshold.
export const shops = {
  indigo: { edge: 'A6', from: 'A6', back: 'G1' },
  vermilion: { edge: 'P6', from: 'O6', back: 'J2' },
};
export const childHouse = 'G7';
export const homeDoors = [shops.indigo.back, shops.vermilion.back, childHouse];
export const doors = {
  A6: 'indigo', O6: 'vermilion', D2: 'well', G1: 'lantern',
  J2: 'gate', K3: 'kiln', G7: 'new', I7: 'mill',
};
export const places = {
  ...doors, I3: 'bench', F4: 'jars', H4: 'pines', C3: 'wall',
  H8: 'rice', I6: 'bridge', G5: 'pond',
};
export const slopes = { H6: 0, J6: 2 };
export const stream = ['G5', 'I5', 'I6', 'I7'];
// A plank joins these banks on days 1–4. The boat replaces it on day 5.
export const crossing = ['G4', 'G5', 'G6'];
