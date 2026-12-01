import { apex } from './apex.js';
import { cabin, cabinRows, cinema, suiteDetails } from './interiors.js';
import { sands } from './sands.js';
import { stadium } from './stadium.js';
import { star } from './theatres.js';

export const venues = [stadium, apex, sands, star, cinema, cabin];

export const categoryNames = {
  standard: 'Seat',
  premium: 'Premium',
  upper: 'Upper tier',
  restricted: 'Restricted view',
  accessible: 'Wheelchair space',
  standing: 'Standing',
  suite: 'Suite',
  companion: 'Companion pair',
  recliner: 'Deluxe recliner',
  pit: 'Orchestra pit',
  'vip-box': 'VIP box / House seat',
  photo: 'Photo hold',
  emergency: 'Emergency seat',
};

const categoryColors = {
  standard: '#cd8584',
  premium: '#ef585b',
  upper: '#8b748c',
  restricted: '#e3656c',
  accessible: '#6acfbb',
  standing: '#ca4563',
  suite: '#81ad9c',
  companion: '#e5b46f',
  recliner: '#d8cbb6',
  pit: '#c88fca',
  'vip-box': '#79b7db',
  photo: '#dfaa6d',
  emergency: '#9b8bdb',
};

export function seatColor(venue, category) {
  const upholstery = category === 'standard' ? venue.upholstery : null;
  return venue.tickets?.[category]?.color ?? upholstery ?? categoryColors[category];
}

export function sectionCategories(section) {
  return [section.category, section.back].filter(Boolean);
}

function theatreCategory(section, row, number, rowCount) {
  if (row === section.rows - 1 && number < section.accessible) return 'accessible';
  if (row === section.rows - 1 && number >= rowCount - 2 && section.tags?.includes('emergency')) return 'emergency';
  if (row === 1 && number < 3 && section.tags?.includes('photo')) return 'photo';
  if (row > 0 && (number < 3 || number >= rowCount - 3) && section.tags?.includes('restricted')) return 'restricted';
  if (row === 0 && (number < 2 || number >= rowCount - 2) && section.tags?.includes('vip-box')) return 'vip-box';
  return section.category;
}

function theatrePosition(section, row, number, count) {
  const [leftStart, rightStart, leftEnd, rightEnd] = section.planCorners;
  const mix = (a, b, t) => a + (b - a) * t;
  const rowRatio = row / Math.max(1, section.rows - 1);
  const seatRatio = count === 1 ? .5 : number / (count - 1);
  const left = leftStart.map((value, axis) => mix(value, leftEnd[axis], rowRatio));
  const right = rightStart.map((value, axis) => mix(value, rightEnd[axis], rowRatio));
  const bow = .65 * Math.sin(Math.PI * seatRatio);
  return {
    x: mix(left[0], right[0], seatRatio),
    z: mix(left[1], right[1], seatRatio) + bow,
    angle: -Math.atan2(right[1] - left[1], right[0] - left[0]),
  };
}

export function makeSeats(venue) {
  return venue.sections.flatMap(section => {
    if (section.positions) return section.positions.map(position => {
      const { row, number, category } = position;
      const label = category === 'vip-box' ? row + ' · Seat ' + number
        : category === 'accessible' ? 'Row ' + row + ' · Wheelchair ' + number : 'Row ' + row + ' · Seat ' + number;
      return { ...position, id: [section.id, row, number].join('-'), section, label };
    });
    if (section.standing) {
      return [{
        id: section.id, section, row: '–', number: '–', category: section.category ?? 'standing',
        x: section.x, y: 0, z: section.z, angle: 0, label: section.name,
      }];
    }
    const { angle = 0, seatSpacing = .57, rowSpacing = .82, firstSeat = 1 } = section;
    const seats = [];
    for (let r = 0; r < section.rows; r++) {
      const row = venue.cabin ? cabinRows[r] : section.rowLabels?.[r] ??
        (section.firstRow ? String(section.firstRow + r) : String.fromCharCode(65 + r));
      const rowCount = section.rowSeatCounts?.[r] ?? section.seats;
      const gap = venue.cabin && Number(row) >= 19 ? 2.05 : 0;
      for (let n = 0; n < rowCount; n++) {
        const number = section.number ?? String(firstSeat + n);
        const style = venue.cabin ? suiteDetails({ number, row }) : null;
        const cabinOffset = style?.type.includes('True window') ? Math.sign(section.x) * .24
          : style?.companion ? -Math.sign(section.x) * .14 : 0;
        const localX = (n - (rowCount - 1) / 2) * seatSpacing + cabinOffset;
        const localZ = r * rowSpacing + gap - Math.abs(localX) * (section.bend ?? 0);
        const horizontal = section.planCorners ? theatrePosition(section, r, n, rowCount) : {
          x: section.x + localX * Math.cos(angle) + localZ * Math.sin(angle),
          z: section.z - localX * Math.sin(angle) + localZ * Math.cos(angle),
          angle,
        };
        const y = (section.y ?? 0) + r * (section.rise ?? 0);
        const cinema = Boolean(venue.stage?.screen);
        let category = section.back && r + 1 >= section.backStarts ? section.back : section.category ?? 'standard';
        if (venue.theatre) category = theatreCategory(section, r, n, rowCount);
        if (cinema) category = row === 'G' && ['3', '6'].includes(number) ? 'accessible' : 'recliner';
        if (style) category = style.companion ? 'companion' : 'suite';
        const id = cinema || venue.cabin ? row + number : [section.id, row, number].join('-');
        seats.push({
          id, section, row, number, category, ...horizontal, y,
          label: venue.cabin ? 'Suite ' + id : cinema ? id : 'Row ' + row + ' · Seat ' + number,
        });
      }
    }
    return seats;
  });
}
