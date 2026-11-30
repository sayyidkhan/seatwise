const tickets = {
  'vip-standing': { label: 'VIP Standing', price: 348, color: '#57cdb5' },
  'vip-seated': { label: 'VIP Seated', price: 348, color: '#d56ccc' },
  'cat-1': { label: 'CAT 1 Standing', price: 308, color: '#e6cc5f' },
  'cat-2': { label: 'CAT 2', price: 298, color: '#6ba9e9' },
  'cat-3': { label: 'CAT 3', price: 268, color: '#e47560' },
  'cat-4': { label: 'CAT 4', price: 238, color: '#78bd73' },
  'cat-5': { label: 'CAT 5', price: 198, color: '#e9ad61', restricted: true },
};

// Numbered row limits and category boundaries verified in the public event viewer.
const shape = (frontWidth, frontRows, rearWidth, rearRows) => [
  ...Array(frontRows).fill(frontWidth), ...Array(rearRows).fill(rearWidth),
];
const tapered = shape(10, 7, 11, 10);
const rearCentre = shape(19, 16, 20, 1);
const sides = [
  [20.4, 2.9, 90, shape(20, 6, 21, 2), 'cat-4', 'cat-5', 6],
  [20.4, 11.9, 90, shape(13, 4, 14, 4), 'vip-seated', 'cat-2', 6],
  [20.4, 20.7, 90, Array(9).fill(21), 'vip-seated', 'cat-2', 7],
  [20.4, 31.4, 90, shape(21, 5, 22, 3), 'cat-2', 'cat-3', 6],
];
const rear = [
  [25, 39, 12, tapered, 'cat-3', 'cat-4', 14],
  [19.1, 39.1, 7, tapered, 'cat-2', 'cat-3', 14],
  [13, 39.1, 3, tapered, 'vip-seated', 'cat-2', 14],
  [5, 38.7, 0, rearCentre, 'vip-seated', 'cat-2', 14],
];
const mirror = ([x, z, angle, ...rows]) => [-x, z, -angle, ...rows];
const blocks = [...sides, ...rear, ...[...rear].reverse().map(mirror), ...[...sides].reverse().map(mirror)];

const pens = [
  ['A', 'Pen A', -10.3, 8.1, 14.5, 13.6, 'vip-standing'],
  ['B', 'Pen B', 10.3, 8.1, 14.5, 13.6, 'vip-standing'],
  ['C', 'Pen C', 0, 25.1, 34.5, 9.4, 'vip-standing'],
  ['C-C1', 'Pen C · CAT 1', 0, 32.1, 34.5, 4.2, 'cat-1'],
];

export const apex = {
  id: 'apex', path: 'expo',
  name: 'APEX @ EXPO', type: 'Concert hall', place: 'Changi, Singapore',
  description: 'Explore the three standing pens, thrust stage and tiered seating for LE SSERAFIM’s PUREFLOW tour.',
  color: '#fa885d',
  event: 'LE SSERAFIM · PUREFLOW Tour',
  eventDate: '28 Nov 2026',
  eventSource: 'https://help.ticketmaster.sg/hc/en-us/articles/18966351291153-2026-LE-SSERAFIM-TOUR-PUREFLOW-IN-SINGAPORE',
  officialVenue: 'https://www.singaporeexpo.com.sg/events-at-expo/2026-le-sserafim-tour-pureflow-in-singapore/',
  setup: 'Runway and thrust stage',
  stage: { width: 22, depth: 8.1, height: 1.25, runway: 15, thrust: 'octagon' },
  display: {
    artist: 'LE SSERAFIM', title: 'PUREFLOW', palette: ['#12233b', '#557ca9', '#cfe7ff'],
    foh: 36.9, flatRoof: true, movingLights: true, beamColors: ['#8ecbff', '#e1f2ff', '#e1f2ff'],
  },
  tickets,
  penCount: 3,
  defaultSeat: '210-6-10',
  sections: [
    ...pens.map(([id, name, x, z, width, depth, category]) => ({
      id, name, x, z, width, depth, category, level: 'Floor', view: 'Floor · Standing', standing: true,
    })),
    ...blocks.map(([x, z, degrees, rowSeatCounts, category, back, backStarts], index) => {
      const isRear = index >= sides.length && index < blocks.length - sides.length;
      return {
        id: String(202 + index), x, z, category, back, backStarts, rowSeatCounts,
        level: isRear ? 'Rear tier' : 'Side tier',
        view: isRear ? 'Rear tier · Raked' : 'Side tier · Raked',
        firstRow: 1, rows: rowSeatCounts.length, y: .9, rise: .28,
        seatSpacing: .49, rowSpacing: .76,
        angle: degrees * Math.PI / 180,
      };
    }),
  ],
};
