import { makeSeats, seatColor, sectionCategories } from './venues.js';

function setup(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(width * density));
  canvas.height = Math.max(1, Math.round(height * density));
  const ctx = canvas.getContext('2d');
  ctx.scale(density, density);
  return { ctx, width, height };
}

function polygon(ctx, points, fill, stroke) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function footprint(cx, cz, width, depth) {
  return [
    [cx - width / 2, cz - depth / 2], [cx + width / 2, cz - depth / 2],
    [cx + width / 2, cz + depth / 2], [cx - width / 2, cz + depth / 2],
  ];
}

export function drawThumbnail(canvas, venue) {
  const { ctx, width, height } = setup(canvas);
  if (width < 2 || height < 2) return;
  const seats = makeSeats(venue);
  const centerZ = Math.max(...seats.map(seat => seat.z)) * .43;
  const isometric = (x, z, y = 0) => [x * .92 + (z - centerZ) * .56, (z - centerZ) * .36 - x * .22 - y * .66];
  const bounds = seats.map(seat => isometric(seat.x, seat.z, seat.y));
  const xs = bounds.map(([x]) => x);
  const ys = bounds.map(([, y]) => y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const scale = Math.min(width * .78 / (spanX + 5), height * .67 / (spanY + 6));
  const point = (x, z, y) => {
    const [px, py] = isometric(x, z, y);
    return [width * .50 + px * scale, height * .54 + py * scale];
  };
  const floor = (positions, y, fill, stroke) => polygon(ctx, positions.map(([x, z]) => point(x, z, y)), fill, stroke);
  const gradient = ctx.createRadialGradient(width * .56, height * .44, 5, width * .56, height * .44, width * .6);
  gradient.addColorStop(0, venue.color + '30');
  gradient.addColorStop(1, '#160f15');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = .6;
  const grid = Math.max(2, Math.round(12 / scale));
  for (let i = -20; i <= 20; i++) {
    const offset = i * grid;
    ctx.beginPath();
    ctx.moveTo(...point(offset, -40));
    ctx.lineTo(...point(offset, 92));
    ctx.moveTo(...point(-90, offset));
    ctx.lineTo(...point(90, offset));
    ctx.strokeStyle = venue.color + '15';
    ctx.stroke();
  }
  if (venue.stage) {
    const { width: stageWidth, depth, runway } = venue.stage;
    const stage = footprint(0, -depth / 2, stageWidth, depth);
    floor(stage, -1.3, '#190e14', venue.color + '6b');
    floor(stage, 0, venue.color + '53', venue.color + 'c5');
    if (runway) floor(footprint(0, runway / 2, 2.8, runway), 0, venue.color + '62', venue.color + '90');
  } else {
    floor(footprint(0, centerZ + 2, 7.8, centerZ * 2 + 6), 0, venue.color + '12', venue.color + '58');
  }
  for (const section of venue.sections) {
    const group = seats.filter(seat => seat.section === section);
    if (section.standing) {
      floor(footprint(section.x, section.z, section.width, section.depth), 0, venue.color + '22', venue.color + '6e');
      continue;
    }
    for (const seat of group) {
      const [x, y] = point(seat.x, seat.z, seat.y);
      const radius = Math.max(1, Math.min(4.5, scale * (venue.cabin ? .38 : .31)));
      ctx.fillStyle = venue.tickets || venue.theatre ? seatColor(venue, seat.category) : venue.color;
      ctx.globalAlpha = venue.cabin ? .92 : .55 + (Number(seat.number) % 3) * .105;
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * .59, -.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function createPlan(canvas, venue, seats, onSelect, onEnter, onHover) {
  let activeSeat = null;
  let level = 'All levels';
  let paintMode = 'ticket';
  let highlightedCategory = null;
  let hiddenSeats = new Set();
  let zoom = 1;
  let offset = { x: 0, y: 0 };
  let drag;
  let pinch;
  let lastTap;
  let hitAreas = [];
  const activePointers = new Map();
  const minZ = -(venue.stage?.depth ?? 1) - 2;
  const controller = new AbortController();
  const options = { signal: controller.signal };

  function paint() {
    const { ctx, width, height } = setup(canvas);
    if (width < 2 || height < 2) return;
    const drawnSeats = seats.filter(seat => level === 'All levels' || seat.section.level === level);
    const halfStage = (venue.stage?.width ?? 8) / 2;
    const minX = Math.min(-halfStage, ...drawnSeats.map(seat => seat.x - (seat.section.width ?? 1) / 2));
    const maxX = Math.max(halfStage, ...drawnSeats.map(seat => seat.x + (seat.section.width ?? 1) / 2));
    const maxZ = Math.max(1, ...drawnSeats.map(seat => seat.z + (seat.section.depth ?? 2) / 2));
    const scale = Math.min((width - 44) / (maxX - minX), (height - 48) / (maxZ - minZ)) * zoom;
    const project = (x, z) => [
      width / 2 + (x - (minX + maxX) / 2) * scale + offset.x,
      height / 2 + (z - (minZ + maxZ) / 2) * scale + offset.y,
    ];
    ctx.fillStyle = '#141216';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#2d252d';
    for (let x = 8; x < width; x += 20) {
      for (let y = 8; y < height; y += 20) ctx.fillRect(x, y, 1, 1);
    }

    const plate = (x, z, w, d, fill, stroke) => {
      polygon(ctx, footprint(x, z, w, d).map(([px, pz]) => project(px, pz)), fill, stroke);
    };
    if (venue.stage) {
      const { width: stageWidth, depth, runway, screen, thrust } = venue.stage;
      plate(0, -depth / 2, stageWidth, depth, '#482229', '#af434e');
      if (runway) plate(0, runway / 2, 3, runway, '#482229', '#af434e');
      if (thrust === 'octagon') {
        polygon(ctx, Array.from({ length: 8 }, (_, i) => {
          const angle = (i + .5) * Math.PI / 4;
          return project(Math.cos(angle) * 3, runway + Math.sin(angle) * 3);
        }), '#482229', '#af434e');
      }
      const [x, y] = project(0, -depth / 2);
      ctx.fillStyle = '#fee9e9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.fillText(screen ? 'SCREEN' : 'STAGE', x, y);
    } else {
      plate(0, maxZ / 2, 7.4, maxZ, '#22232b', '#495350');
    }

    hitAreas = [];
    for (const seat of drawnSeats) {
      const [x, y] = project(seat.x, seat.z);
      const isActive = seat.id === activeSeat?.id;
      const color = paintMode === 'ticket' ? seatColor(venue, seat.category)
        : seat.section.standing ? '#6b495c' : seat.section.level === 'Level 3' ? '#817ea2'
          : seat.section.level === 'Level 2' ? '#926781' : '#7a8197';
      const dimmed = highlightedCategory && highlightedCategory !== seat.category && !isActive;
      ctx.globalAlpha = dimmed ? .23 : 1;
      if (seat.section.standing) {
        const { width: w, depth: d } = seat.section;
        plate(seat.x, seat.z, w, d, color + (isActive ? '90' : '35'), isActive ? '#fff9f7' : color);
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#fff0ec';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(seat.section.id, x, y);
        hitAreas.push({ seat, x, y, w: w * scale / 2, h: d * scale / 2 });
        continue;
      }
      const radius = Math.min(9, Math.max(1, scale * (venue.cabin ? .38 : venue.theatre ? .21 : .24)));
      ctx.beginPath();
      ctx.arc(x, y, radius + (isActive ? 2 : 0), 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#fff7f4' : color;
      const hidden = hiddenSeats.has(seat.id);
      if (!hidden) ctx.fill();
      if (isActive || hidden) {
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = hidden ? '#b6785d' : '#ff795f';
        ctx.stroke();
      }
      hitAreas.push({ seat, x, y, w: radius + 2, h: radius + 2 });
    }
    ctx.globalAlpha = 1;
    if (venue.tickets && width >= 570) {
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const section of venue.sections) {
        if (section.standing || (level !== 'All levels' && section.level !== level)) continue;
        const [x, y] = project(section.x, section.z);
        ctx.globalAlpha = highlightedCategory && !sectionCategories(section).includes(highlightedCategory) ? .24 : 1;
        ctx.fillStyle = '#201923';
        ctx.fillRect(x - 12, y - 7, 24, 14);
        ctx.fillStyle = '#fff0ec';
        ctx.fillText(section.id, x, y + .5);
      }
      ctx.globalAlpha = 1;
    }
  }

  function pointer(event) {
    const { left, top } = canvas.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  }

  function find({ x, y }) {
    return hitAreas
      .filter(p => Math.abs(x - p.x) <= p.w && Math.abs(y - p.y) <= p.h)
      .sort((a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y))[0]?.seat;
  }

  function adjustZoom(factor) {
    zoom = Math.max(.65, Math.min(6, zoom * factor));
    paint();
  }

  function pinchGeometry() {
    const [a, b] = activePointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    adjustZoom(Math.exp(-event.deltaY * .0015));
  }, { ...options, passive: false });

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || activePointers.size >= 2) return;
    onHover();
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    if (activePointers.size === 2) {
      pinch = pinchGeometry();
      drag = null;
      lastTap = null;
      return;
    }
    drag = {
      x: event.clientX, y: event.clientY, offset: { ...offset }, moved: false,
    };
  }, options);

  canvas.addEventListener('pointermove', event => {
    if (!activePointers.has(event.pointerId)) {
      if (venue.theatre && event.pointerType === 'mouse') {
        const point = pointer(event);
        onHover(find(point), point);
      }
      return;
    }
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pinch) {
      const next = pinchGeometry();
      offset.x += next.x - pinch.x;
      offset.y += next.y - pinch.y;
      adjustZoom(next.distance / Math.max(1, pinch.distance));
      pinch = next;
      return;
    }
    if (!drag) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(x, y) < 5) return;
    drag.moved = true;
    offset = { x: drag.offset.x + x, y: drag.offset.y + y };
    paint();
  }, options);

  canvas.addEventListener('pointerup', event => {
    if (!activePointers.delete(event.pointerId)) return;
    if (pinch) {
      pinch = null;
      return;
    }
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (moved) return;
    const seat = find(pointer(event));
    if (!seat) return;
    onSelect(seat);
    if (venue.theatre || (lastTap?.id === seat.id && performance.now() - lastTap.time < 350)) {
      onEnter();
      lastTap = null;
    } else lastTap = { id: seat.id, time: performance.now() };
  }, options);

  canvas.addEventListener('pointercancel', event => {
    activePointers.delete(event.pointerId);
    drag = null;
    pinch = null;
  }, options);
  canvas.addEventListener('pointerleave', () => onHover(), options);

  const observer = new ResizeObserver(paint);
  observer.observe(canvas);
  return {
    select(seat) { activeSeat = seat; paint(); },
    setLevel(value) { level = value; paint(); },
    setPaint(mode, category) { paintMode = mode; highlightedCategory = category; paint(); },
    setHiddenSeats(value) { hiddenSeats = value; paint(); },
    zoom: adjustZoom,
    pan(x, y) { offset.x += x; offset.y += y; paint(); },
    reset() { zoom = 1; offset = { x: 0, y: 0 }; paint(); },
    dispose() { controller.abort(); observer.disconnect(); },
  };
}
