const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function distribute(total, length, spread = .18) {
  const weights = Array.from({ length }, (_, index) => 1 + spread * (2 * index / Math.max(1, length - 1) - 1));
  const sum = weights.reduce((value, weight) => value + weight, 0);
  const targets = weights.map(weight => total * weight / sum);
  const counts = targets.map(Math.floor);
  const fractions = targets.map((target, index) => ({ index, rest: target - counts[index] }))
    .sort((left, right) => right.rest - left.rest);
  const remainder = total - counts.reduce((value, count) => value + count, 0);
  for (const { index } of fractions.slice(0, remainder)) counts[index]++;
  return counts;
}

function block(level, { id, name, total, rows, x, z, y = 0, turn = 0, rise = .27, rowSpacing = .76,
  seatSpacing = .49, rake = 0, prefix = '', category = 'standard', accessible = 0, tags = [] }) {
  const counts = distribute(total, rows, category === 'pit' || category === 'vip-box' ? 0 : .13);
  return {
    id, name, level, x, y, z, rows, rise, rowSpacing, seatSpacing, category, accessible, tags,
    angle: turn * Math.PI / 180,
    rowSeatCounts: counts,
    rowLabels: counts.map((_, index) => prefix + letters[index]),
    seats: Math.max(...counts),
    bend: rake,
  };
}

const sandsStalls = 'Stalls';
const dress = 'Dress Circle';
const grand = 'Grand Circle';

function numberAcrossRows(sections) {
  const blocks = new Map(sections.map(section => [section.id, section]));
  for (const tier of ['S', 'D', 'G']) {
    const left = blocks.get(tier + '-L');
    const centre = blocks.get(tier + '-C');
    const right = blocks.get(tier + '-R');
    centre.rowSeatStarts = left.rowSeatCounts.map(count => count + 1);
    right.rowSeatStarts = centre.rowSeatCounts.map((count, row) => count + left.rowSeatCounts[row] + 1);
  }
  return sections;
}

export const sands = {
  id: 'sands', path: 'mbs', theatre: true,
  name: 'Sands Theatre', type: 'Theatre', place: 'Marina Bay Sands, Singapore',
  description: 'Plan your sightline from the Stalls, Dress Circle or Grand Circle.',
  color: '#eeb267', upholstery: '#ac4040', stage: { width: 17.8, depth: 7.3, height: 1.14 },
  officialVenue: 'https://www.marinabaysands.com/content/dam/singapore/marinabaysands/master/main/home/entertainment/Grand-Theatre-Seating-Plan.pdf',
  sections: numberAcrossRows([
    block(sandsStalls, { id: 'PIT', name: 'Orchestra pit', total: 71, rows: 3, x: 0, z: 2.4, category: 'pit', prefix: 'P', rowSpacing: .72 }),
    ...[[-12.1, 280, -19, 'L'], [0, 607, 0, 'C'], [12.1, 280, 19, 'R']].map(([x, total, turn, side]) =>
      block(sandsStalls, { id: 'S-' + side, name: 'Stalls ' + ({ L: 'Left', C: 'Centre', R: 'Right' })[side], total, rows: 23, x, z: x ? 7.4 : 7,
        turn, rise: .23, seatSpacing: .43, rake: .046, accessible: x ? 2 : 0 })),
    ...[[-9.5, 32, -16, 'L'], [0, 79, 0, 'C'], [9.5, 32, 16, 'R']].map(([x, total, turn, side]) =>
      block(dress, { id: 'D-' + side, name: 'Dress Circle ' + ({ L: 'Left', C: 'Centre', R: 'Right' })[side], total, rows: 4, x, z: x ? 21.8 : 23,
        y: 5.8, turn, rise: .35, rake: .05 })),
    ...Array.from({ length: 6 }, (_, index) => {
      const side = index < 3 ? 1 : -1;
      return block(dress, { id: 'B' + (index + 1), name: 'Box ' + (index + 1), total: index % 3 === 1 ? 5 : 6,
        rows: 2, x: 14 * side, z: 11 + (index % 3) * 3, y: 5.3, turn: side * 48, category: 'vip-box' });
    }),
    ...[[-11, 177, -22, 'L'], [0, 372, 0, 'C'], [11, 177, 22, 'R']].map(([x, total, turn, side]) =>
      block(grand, { id: 'G-' + side, name: 'Grand Circle ' + ({ L: 'Left', C: 'Centre', R: 'Right' })[side], total, rows: 18, x, z: x ? 26 : 29,
        y: 9.7, turn, rise: .37, seatSpacing: .47, rake: .07, accessible: x ? 1 : 0 })),
    ...[-1, 1].map((side, index) => block(grand, {
      id: 'B' + (index + 7), name: 'Box ' + (index + 7), total: 7, rows: 2, x: 14 * side, z: 21, y: 9.7,
      turn: side * 46, category: 'vip-box',
    })),
  ]),
};

const starTiers = [
  {
    level: 'Stalls', y: .12, rise: .30, rowSpacing: .79,
    blocks: [
      ['A', 281, 17, -19.4, 14.5, -34], ['B', 350, 19, 0, 11, 0], ['C', 281, 17, 19.4, 14.5, 34],
      ['D', 297, 17, -20.5, 31.2, -29], ['E', 397, 20, 0, 28.4, 0], ['F', 297, 17, 20.5, 31.2, 29],
    ],
  },
  {
    level: 'Circle 1', y: 8.8, rise: .31, rowSpacing: .84,
    blocks: [
      ['G', 228, 13, -25.7, 10, -70], ['H', 251, 13, -27.7, 23, -54], ['J', 269, 13, -17.1, 31.5, -27],
      ['K', 316, 13, 0, 36, 0], ['L', 269, 13, 17.1, 31.5, 27], ['M', 251, 13, 27.7, 23, 54], ['N', 228, 13, 25.7, 10, 70],
    ],
  },
  {
    level: 'Circle 2', y: 15.1, rise: .34, rowSpacing: .78,
    blocks: [
      ['P', 48, 5, -28, 12, -77], ['Q', 357, 17, -30, 24, -59], ['R', 193, 11, -18.5, 35.8, -26],
      ['S', 231, 11, 0, 42, 0], ['T', 193, 11, 18.5, 35.8, 26], ['U', 357, 17, 30, 24, 59], ['V', 48, 5, 28, 12, 77],
    ],
  },
];

// Approximate block corners traced from the venue's published level diagrams.
const corners = {
  A: [[256, 132], [282, 148], [158, 418], [272, 453]],
  B: [[307, 121], [451, 121], [297, 439], [462, 439]],
  D: [[153, 436], [265, 472], [139, 728], [250, 765]],
  E: [[290, 488], [474, 488], [284, 778], [472, 778]],
  G: [[279, 67], [334, 139], [164, 211], [311, 319]],
  H: [[148, 243], [231, 333], [126, 470], [239, 535]],
  J: [[287, 363], [389, 400], [277, 549], [419, 588]],
  K: [[430, 405], [648, 405], [449, 595], [627, 595]],
  P: [[190, 73], [222, 124], [145, 112], [199, 181]],
  Q: [[140, 183], [208, 265], [131, 466], [260, 537]],
  R: [[309, 423], [392, 446], [273, 569], [430, 602]],
  S: [[431, 452], [648, 452], [461, 608], [620, 608]],
};
const opposite = { C: 'A', F: 'D', N: 'G', M: 'H', L: 'J', V: 'P', U: 'Q', T: 'R' };

function starPlanCorners(id, level) {
  const stalls = level === 'Stalls';
  const mid = stalls ? 379 : 536;
  const reflect = opposite[id];
  const points = corners[id] ?? corners[reflect];
  const ordered = reflect ? [points[1], points[0], points[3], points[2]] : points;
  return ordered.map(([x, y]) => [
    (reflect ? mid - x : x - mid) * (stalls ? .064 : .063),
    3 + (y - (stalls ? 108 : 66)) * (stalls ? .074 : .084),
  ]);
}

export const star = {
  id: 'star', path: 'star', theatre: true,
  name: 'The Star Theatre', type: 'Theatre', place: 'Buona Vista, Singapore',
  description: 'Explore the auditorium’s stalls and two horseshoe-shaped balconies.',
  color: '#c58256', upholstery: '#bd613d', stage: { width: 22, depth: 9, height: 1.28 },
  officialVenue: 'https://www.thestar.sg/star-theatre',
  sections: starTiers.flatMap(starTierBlocks),
};

function starTierBlocks({ level, y, rise, rowSpacing, blocks }) {
  return blocks.map(([id, total, rows, x, z, turn]) =>
    ({
      ...block(level, {
        id, name: 'Section ' + id, total, rows, x, z, y: level === 'Stalls' && 'DEF'.includes(id) ? 2.6 : y,
        turn, rise, rowSpacing, prefix: id, seatSpacing: .48, rake: .06,
        accessible: ['A', 'B', 'C', 'J', 'K', 'L', 'R', 'S', 'T'].includes(id) ? 2 : 0,
        tags: level === 'Stalls' ? ['photo', 'emergency', 'vip-box']
          : /[HMQUPV]/.test(id) ? ['restricted', 'vip-box'] : ['vip-box'],
      }),
      planCorners: starPlanCorners(id, level),
    }));
}
