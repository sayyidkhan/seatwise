export const cabinRows = ['11', '12', '14', '15', '16', '17', '18', '19', '20', '21'];
const companionRows = new Set(['11', '14', '16', '18', '19', '21']);

export function suiteDetails(seat) {
  const window = ['A', 'K'].includes(seat.number);
  const companion = !window && companionRows.has(seat.row);
  return {
    type: window
      ? (companionRows.has(seat.row) ? 'Window · Aisle side' : 'Window · True window')
      : (companion ? 'Centre · Companion pair' : 'Centre · Aisle side'),
    cabin: Number(seat.row) <= 18 ? 'Forward · Rows 11–18' : 'Rear · Rows 19–21',
    privacy: window ? 'Sliding door · Window' : companion ? 'Sliding door · Lowerable divider' : 'Sliding door',
    companion,
  };
}

export function cinemaMetrics(venue, seat) {
  const { width, depth, bottom, screenHeight } = venue.stage;
  const eye = seat.y + (seat.category === 'accessible' ? 1.19 : 1.07);
  const forward = seat.z + depth - .45;
  const toCentre = bottom + screenHeight / 2 - eye;
  const arc = (Math.atan2(width / 2 - seat.x, forward) - Math.atan2(-width / 2 - seat.x, forward));
  const degrees = radians => Math.round(radians * 180 / Math.PI) + '°';
  return {
    distance: Math.hypot(seat.x, forward, toCentre).toFixed(1) + ' m',
    angle: degrees(arc),
    offCentre: degrees(Math.atan2(Math.abs(seat.x), forward)),
  };
}

export const cinema = {
  id: 'funan', path: 'movie',
  name: 'GV Funan Deluxe', type: 'Cinema', place: 'City Hall, Singapore',
  description: 'Compare the screen angle from seven rows of paired recliners and two wheelchair bays.',
  color: '#77b9db',
  stage: { width: 9.3, depth: 1.5, height: .36, bottom: 1.1, screenHeight: 4.6, screen: true },
  defaultSeat: 'F8',
  sections: [-4.45, -1.46, 1.46, 4.45].map((x, index) => ({
    id: String(index + 1), name: 'Pair ' + (index + 1), level: 'Cinema',
    x, z: 3.2, rows: 7, seats: 2, firstSeat: index * 2 + 1, seatSpacing: 1.03, rowSpacing: 2.08, rise: .32,
  })),
};

export const cabin = {
  id: 'cabin', path: 'sia',
  name: 'Business Class 2027', type: 'Cabin', place: 'Singapore Airlines-inspired',
  description: 'Explore a 40-suite A350 concept with fully flat beds and six centre companion pairs.',
  color: '#7bc5ae', cabin: true, defaultSeat: '11A',
  sections: [
    { id: 'L', number: 'A', name: 'Left window', x: -2.78 },
    { id: 'CL', number: 'D', name: 'Centre left', x: -.74 },
    { id: 'CR', number: 'F', name: 'Centre right', x: .74 },
    { id: 'R', number: 'K', name: 'Right window', x: 2.78 },
  ].map(section => ({ ...section, level: 'Cabin', z: 3, rows: cabinRows.length, seats: 1, rowSpacing: 2.20, rise: 0 })),
};
