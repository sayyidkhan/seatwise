export const stadiumTickets = {
  'vip-standing': { label: 'VIP Standing', price: 348, color: '#d35bcd' },
  'vip-seated': { label: 'VIP Seated', price: 358, color: '#59cbb6' },
  'cat-1': { label: 'CAT 1 Standing', price: 298, color: '#e4c854' },
  'cat-2': { label: 'CAT 2', price: 308, color: '#5ca8e8' },
  'cat-3': { label: 'CAT 3', price: 298, color: '#e56a5f' },
  'cat-4': { label: 'CAT 4', price: 258, color: '#78b569' },
  'cat-5': { label: 'CAT 5', price: 228, color: '#e6a15f' },
  'cat-6': { label: 'CAT 6', price: 188, color: '#a69bdd' },
  'cat-7': { label: 'CAT 7', price: 258, color: '#e58cb2', restricted: true },
  'cat-8': { label: 'CAT 8', price: 168, color: '#b8c879', restricted: true },
};

const bowlPath = [
  [-29, -1, -90], [-29, 4.1, -90], [-29, 9.5, -90],
  [-29, 15, -90], [-29, 20.3, -90], [-29, 25.8, -90],
  [-29, 31.5, -88], [-28.5, 37.6, -75], [-26.4, 42.3, -55],
  [-22, 46.3, -35], [-16.4, 48.6, -14], [-10.7, 49.1, -5],
  [-5.4, 49.2, 0], [0, 49.2, 0], [5.4, 49.2, 0],
  [10.7, 49.1, 5], [16.4, 48.6, 14], [22, 46.3, 35],
  [26.4, 42.3, 55], [28.5, 37.6, 75], [29, 31.5, 88],
  [29, 25.8, 90], [29, 20.3, 90], [29, 15, 90],
  [29, 9.5, 90], [29, 4.1, 90], [29, -1, 90],
];

const seatsPerRow = (count, rows) => Array(rows).fill(count);

// Seat-number limits exposed by the stadium seating study for this event configuration.
const rowLimits = {
  208: seatsPerRow(11, 15), 209: seatsPerRow(10, 15), 210: seatsPerRow(11, 15),
  211: seatsPerRow(11, 15), 212: seatsPerRow(11, 15), 213: seatsPerRow(11, 15), 214: seatsPerRow(11, 15),
  215: [6, 6, 7, 7, 8, 8, 9, 9, 10, 11, 11, 12, 12, 13],
  216: [1, 2, 3, 10, 10, 11, 11, 11, 12, 12, 13, 13, 14, 14],
  217: [2, 3, 8, 9, 11, 12, 13, 14, 16, 17, 18, 18, 17],
  218: [3, 4, 5, 6, 7, 7, 8, 9, 10, 11, 12, 12, 13, 14],
  219: [...seatsPerRow(9, 9), ...seatsPerRow(10, 6)],
  220: seatsPerRow(11, 15),
  221: [9, 9, 9, 9, 10, 10, 10, 10, 10, 10, 10, 10, 10, 5, 6],
  222: [...seatsPerRow(10, 14), 11],
  223: [...seatsPerRow(10, 4), ...seatsPerRow(11, 11)],
  224: [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17],
  225: [1, 2, 2, 8, 9, 11, 12, 14, 16, 17, 19, 20, 20, 20],
  226: [1, 2, 4, 11, 12, 12, 13, 14, 14, 15, 16, 16, 17, 16],
  227: [6, 7, 7, 8, 8, 9, 10, 10, 11, 11, 12, 12, 13, 11],
  228: [...seatsPerRow(12, 8), ...seatsPerRow(13, 7)],
  229: seatsPerRow(12, 15),
  230: [6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 7, 1, 2],
  231: seatsPerRow(18, 13), 232: seatsPerRow(5, 13), 233: seatsPerRow(11, 13), 234: seatsPerRow(11, 15),
  308: [17, 14, 11, 7, 4, 1],
  309: [10, 10, 10, 10, 10, 10, 9, 6],
  310: seatsPerRow(11, 9), 311: seatsPerRow(12, 9), 312: seatsPerRow(10, 9),
  313: [11, 11, 11, 11, 11, 10, 9, 6],
  314: [17, 14, 11, 7, 4, 1],
  318: [15, 14, 13, 12, 11, 10, 9, 8, 7],
  319: [4, 4, 3, 3, 9, 9, 9, 10, 10],
  320: seatsPerRow(10, 6), 322: seatsPerRow(11, 7),
  323: [5, 5, 5, 5, 11, 11, 11, 11, 11],
  324: [18, 17, 15, 14, 13, 12, 11, 10, 9],
  328: [17, 14, 11, 7, 4, 1],
  329: [...seatsPerRow(13, 8), 11],
  330: [12, 12, 12, 13, 13, 13, 13],
  331: seatsPerRow(14, 7), 332: seatsPerRow(12, 7),
  333: [...seatsPerRow(12, 7), 11, 9],
  334: [17, 14, 11, 7, 4, 1],
};
const laterStarts = { 217: 14, 230: 15, 231: 15, 232: 15 };


function lowerCategory(id) {
  if (id === 208 || id === 234) return 'cat-7';
  if ([215, 218, 224, 227].includes(id)) return 'cat-4';
  if ([216, 217, 225, 226].includes(id)) return 'cat-5';
  return 'cat-3';
}

function bowlSection(position, index, upper) {
  const [x, z, degrees] = position;
  const angle = degrees * Math.PI / 180;
  const offset = upper ? 13.3 : 0;
  const id = (upper ? 308 : 208) + index;
  const rowSeatCounts = rowLimits[id];
  return {
    id: String(id),
    level: upper ? 'Level 3' : 'Level 2',
    view: upper ? 'Level 3 · Raked' : 'Level 2 · Raked',
    category: upper ? ([308, 334].includes(id) ? 'cat-8' : 'cat-6') : lowerCategory(id),
    x: x + Math.sin(angle) * offset,
    z: z + Math.cos(angle) * offset,
    y: upper ? 9.1 : 2,
    rise: upper ? .46 : .42,
    rows: rowSeatCounts.length,
    firstRow: upper ? 28 : laterStarts[id] ?? 13,
    rowSpacing: upper ? .86 : .78,
    seatSpacing: Math.max(...rowSeatCounts) >= 17 ? .43 : .47,
    rowSeatCounts,
    angle,
  };
}

const floorSections = [
  ...[12, 0, -12].map((x, index) => ({
    id: 'PA' + (index + 1), level: 'Floor', category: 'vip-seated', x, z: 23,
    view: 'Floor · Seated', firstRow: 1, rows: 11, seats: index === 1 ? 17 : 18, seatSpacing: .52, rowSpacing: .80, rise: .035,
  })),
  ...[[12, 'W', 'West'], [0, 'C', 'Centre'], [-12, 'E', 'East']].map(([x, id, side]) => ({
    id: 'C2-' + id, name: 'CAT 2 Floor ' + side, level: 'Floor', category: 'cat-2', x, z: 33,
    view: 'Floor · Seated', firstRow: 1, rows: 3, seats: id === 'C' ? 17 : 18, seatSpacing: .52, rowSpacing: .80, rise: .035,
  })),
];

const pens = ['A', 'B'].flatMap((pen, index) =>
  [['VIP', 'vip-standing', 6.2, 7.6], ['CAT 1', 'cat-1', 14.5, 8.2]].map(([name, category, z, depth]) => ({
    id: pen + (category === 'cat-1' ? '-C1' : '-VIP'),
    name: 'Pen ' + pen + ' · ' + name,
    level: 'Floor',
    view: 'Floor · Standing',
    category,
    x: index === 0 ? -10.5 : 10.5,
    z,
    width: 15,
    depth,
    standing: true,
  })),
);

export const stadium = {
  id: 'stadium', path: 'sis',
  name: 'Singapore Indoor Stadium',
  type: 'Arena',
  place: 'Kallang, Singapore',
  description: 'Explore the south-stage arena setup for BABYMONSTER’s CHOOM World Tour.',
  color: '#e24325',
  stage: { width: 30, depth: 10, height: 1.65, runway: 16 },
  tickets: stadiumTickets,
  setup: 'South stage',
  penCount: 4,
  display: {
    artist: 'BABYMONSTER', title: 'CHOOM', palette: ['#321357', '#a63792', '#ff9068'],
    foh: 40.15, movingLights: true, beamColors: ['#c9a7ff', '#f78cbf', '#ffa188', '#9cb6ff'],
  },
  event: 'BABYMONSTER · CHOOM World Tour',
  eventDate: '28–29 Nov 2026',
  eventSource: 'https://www.livenation.sg/event/2026-27-babymonster-world-tour-%25ec%25b6%25a4-choom-in-singapore-singapore-tickets-edp1680505',
  officialVenue: 'https://www.thekallang.com.sg/en/plan-your-visit/stadium-seat-view.html',
  defaultSeat: '220-20-6',
  sections: [
    ...floorSections,
    ...pens,
    ...bowlPath.map((position, index) => bowlSection(position, index, false)),
    ...bowlPath.flatMap((position, index) => rowLimits[308 + index] ? [bowlSection(position, index, true)] : []),
  ],
};
