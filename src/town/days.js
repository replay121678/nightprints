import { stones, shops, childHouse, homeDoors } from './map.js';
import { build, blank } from './survey.js';

export { address, cell, at, turn, send } from './survey.js';

// Left to right and then down, in map.stones order. A dot in the
// lock pattern means the apprentice can turn that stone.
const people = [['indigo', shops.indigo.from], ['vermilion', shops.vermilion.from], ['child', childHouse]];
function day(number, pose, locks, goals, boat) {
  const walkers = goals.map((to, i) => ({ who: people[i][0], from: people[i][1], to }));
  const active = stones.filter((id, i) => locks[i] === '.');
  return { number, pose, active, walkers, boat };
}

export const DAYS = [
  day(1, '0000000100', '.000000.00', ['D2']),
  day(2, '0100100100', '0...10.100', ['K3', 'J2']),
  day(3, '0001010100', '00.1......', ['J2', 'I7']),
  day(4, '0100101100', '0...10..0.', ['K3', 'G7']),
  day(5, '0001101101', '00.....1..', ['J2', 'G1'], 'G4'),
  day(6, '0000111110', '00.....1..', ['J2', 'G1'], 'G6'),
  day(7, '0010101000', '0.10......', ['J2', 'I7', 'G1'], 'G6'),
  day(8, '0111100111', '0..1..0..1', [homeDoors, homeDoors], 'G4'),
];

export const orderFor = number => build(DAYS[number - 1]);
export const begin = number => blank(orderFor(number));
