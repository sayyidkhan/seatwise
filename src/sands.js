const stalls = 'Stalls';
const dress = 'Dress Circle';
const grand = 'Grand Circle';
const pitch = .505;
const aisle = 1.15;
const sideLabels = { L: 'Left', C: 'Centre', R: 'Right' };

// Seat counts for each physical block, in the order shown on a ticket.
const stallsRows = [
  ['A', 3, 19, 3], ['B', 4, 19, 4], ['C', 19],
  ['D', 7, 18, 7], ['E', 8, 18, 8], ['F', 8, 18, 8], ['G', 17], ['H', 17],
  ['J', 10, 17, 10], ['K', 11, 17, 11], ['L', 11, 17, 11], ['M', 11, 16, 11],
  ['N', 12, 16, 12], ['O', 12, 16, 12], ['P', 12, 16, 12], ['Q', 12, 16, 12],
  ['R', 13, 16, 13], ['S', 13, 16, 13], ['T', 13, 3, 3, 13], ['U', 13, 3, 3, 13],
  ['V', 6, 3, 3, 6], ['W', 3, 3],
  ['AA', 13, 16, 13], ['BB', 14, 16, 14], ['CC', 13, 16, 13], ['DD', 13, 16, 13],
  ['EE', 13, 16, 13], ['FF', 13, 16, 13], ['GG', 13, 17, 13], ['HH', 17],
  ['JJ', 12, 17, 12], ['KK', 12, 17, 12], ['LL', 11, 18, 11], ['MM', 11, 18, 11],
  ['NN', 10, 18, 10], ['OO', 8, 18, 8],
];
const crossAisles = new Set(['C', 'F', 'W', 'HH']);
const dressAccessibleRow = [
  ['1', 'W1', 'W2', '2', '3', '4', 'W3', '5', '6', '7', '8', 'W4', 'W5'],
  ['9', 'W6', '10', '11', '12', 'W7', 'W8', '13', '14', '15', 'W9', '16', '17', '18', 'W10', '19'],
  ['20', '21', '22', 'W11', 'W12', '23', 'W13', '24', '25', '26', 'W14', 'W15', '27'],
];
const grandFront = [
  ['A', 14, 16, 14], ['B', 14, 16, 14], ['C', 14, 16, 14],
  ['D', 14, 16, 14], ['E', 13, 16, 13], ['F', 16],
];
const grandRear = [
  ['G', 48], ['H', 47], ['J', 48], ['K', 47], ['L', 46], ['M', 45],
  ['N', 44], ['O', 43], ['P', 42], ['Q', 41], ['R', 34], ['S', 13],
];

function section(id, name, level, y = 0, rowSpacing = .79) {
  return { id, name, level, y, rowSpacing, seatSpacing: pitch, positions: [] };
}

function sideBlocks(prefix, level, y = 0, rowSpacing) {
  return Object.fromEntries(Object.entries(sideLabels).map(([side, name]) => [
    side, section(prefix + '-' + side, level + ' ' + name, level, y, rowSpacing),
  ]));
}

function numberedGroups(counts) {
  let next = 1;
  return counts.map(count => Array.from({ length: count }, () => String(next++)));
}

function addGroup(block, row, numbers, startX, z, y, bow, category = 'standard', step = pitch) {
  for (const [index, number] of numbers.entries()) {
    const x = startX + index * step;
    const wheelchair = number.startsWith('W');
    block.positions.push({
      row, number, x, y,
      z: z + bow * (x / 10) ** 2,
      angle: Math.atan2(x, z + 10) * .66,
      category: wheelchair ? 'accessible' : category,
      countsAsSeat: !wheelchair,
    });
  }
}

function addRow(blocks, row, numbers, z, y, bow, category) {
  const [left, middle, right] = numbers.length === 1 ? [[], numbers[0], []] : numbers;
  const nominalHalfWidth = (Math.max(middle.length, 16) - 1) * pitch / 2;
  if (left.length) addGroup(blocks.L, row, left, -nominalHalfWidth - aisle - (left.length - 1) * pitch, z, y, bow, category);
  addGroup(blocks.C, row, middle, -(middle.length - 1) * pitch / 2, z, y, bow, category);
  if (right.length) addGroup(blocks.R, row, right, nominalHalfWidth + aisle, z, y, bow, category);
}

function box(id, side, level, baseZ, y) {
  const result = section('B' + id, 'Box ' + id, level, y, .61);
  for (let i = 0; i < 4; i++) {
    result.positions.push({
      row: 'Box ' + id, number: String(i + 1), category: 'vip-box', countsAsSeat: true,
      x: side * (level === grand ? 13.1 : 12.6), y, z: baseZ + i * .56,
      angle: side * .77,
    });
  }
  return result;
}

function buildStalls() {
  const orchestra = section('PIT', 'Orchestra pit', stalls);
  const sections = sideBlocks('S', stalls);
  const mixDesk = { z: 0, y: 0, width: 3.45, depth: 3.0 };
  let z = 1.23;

  for (const [index, [row, ...counts]] of stallsRows.entries()) {
    const y = Math.max(index - 2, 0) * .229;
    const groups = numberedGroups(counts);
    if (index < 3) {
      addRow({ L: orchestra, C: orchestra, R: orchestra }, row, groups, z, y, 1.28, 'pit');
    } else if (counts.length === 4 || row === 'W') {
      const [left, middleLeft, middleRight, right] = row === 'W'
        ? [[], groups[0], groups[1], []] : groups;
      const half = 3.88;
      if (left.length) addGroup(sections.L, row, left, -half - aisle - (left.length - 1) * pitch, z, y, 1.72);
      addGroup(sections.C, row, middleLeft, -half, z, y, 1.72);
      addGroup(sections.C, row, middleRight, half - (middleRight.length - 1) * pitch, z, y, 1.72);
      if (right.length) addGroup(sections.R, row, right, half + aisle, z, y, 1.72);
      if (row === 'U') Object.assign(mixDesk, { z: z + .33, y: y + .1 });
    } else {
      addRow(sections, row, groups, z, y, 1.72);
    }
    z += .79 + (crossAisles.has(row) ? .72 : 0);
  }
  return { sections: [orchestra, ...Object.values(sections)], mixDesk };
}

function buildDress() {
  const sections = sideBlocks('D', dress, 5.8, .94);
  for (const [index, row] of ['A', 'B', 'C', 'D'].entries()) {
    const numbers = row === 'D' ? dressAccessibleRow : numberedGroups([13, 16, 13]);
    addRow(sections, row, numbers, 22.9 + index * .94, 5.8 + index * .29, 2.1);
  }
  return [
    ...Object.values(sections),
    ...[1, 2, 3, 4, 5, 6].map(id =>
      box(id, id <= 3 ? 1 : -1, dress, 12.4 + (id <= 3 ? id - 1 : 6 - id) * 3.2, 5.35)
    ),
  ];
}

function buildGrand() {
  const sections = sideBlocks('G', grand, 9.65, .79);
  const rear = section('G-RR', 'Grand Circle Rear', grand, 11.6);
  for (const [index, [row, ...counts]] of grandFront.entries()) {
    addRow(sections, row, numberedGroups(counts), 28.35 + index * .79, 9.65 + index * .33, 1.83);
  }
  for (const [index, [row, count]] of grandRear.entries()) {
    addRow({ C: rear }, row, numberedGroups([count]), 33.92 + index * .79, 11.6 + index * .34, 1.98);
  }
  return [...Object.values(sections), rear, box(7, 1, grand, 27.0, 9.4), box(8, -1, grand, 27.0, 9.4)];
}

const floor = buildStalls();

export const sands = {
  id: 'sands', path: 'mbs', theatre: true,
  name: 'Sands Theatre', type: 'Theatre', place: 'Marina Bay Sands, Singapore',
  description: 'Explore the Stalls, Dress Circle and Grand Circle, then choose a seat to see the stage.',
  color: '#eeb267', upholstery: '#ac4040',
  stage: { width: 18, depth: 7.1, height: 1.14, openingHeight: 10, apron: 1.61 },
  mixDesk: floor.mixDesk,
  officialVenue: 'https://www.marinabaysands.com/content/dam/singapore/marinabaysands/master/main/home/entertainment/Grand-Theatre-Seating-Plan.pdf',
  sections: [...floor.sections, ...buildDress(), ...buildGrand()],
};
