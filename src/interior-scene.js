import * as THREE from 'three';
import { suiteDetails } from './interiors.js';

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function slateTexture() {
  return texture(768, 360, (ctx, width, height) => {
    const background = ctx.createRadialGradient(.5 * width, .48 * height, 10, .5 * width, .48 * height, .57 * width);
    background.addColorStop(0, '#1f180e');
    background.addColorStop(1, '#050507');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#c28b47';
    ctx.lineWidth = 2;
    for (const sign of [-1, 1]) {
      const y = height / 2 + sign * 69;
      ctx.beginPath();
      ctx.moveTo(width * .26, y);
      ctx.lineTo(width * .74, y);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eabd71';
    ctx.font = '700 46px sans-serif';
    ctx.fillText('FUNAN DELUXE', width / 2, height * .51);
    ctx.fillStyle = '#c99d65';
    ctx.font = '600 17px sans-serif';
    ctx.fillText('GOLDEN VILLAGE  ·  CINEMA PREVIEW', width / 2, height * .63);
  });
}

function slatTexture(palette, slats = 32) {
  return texture(512, 256, (ctx, width, height) => {
    const cell = width / slats;
    for (let i = 0; i < slats; i++) {
      const x = i * cell;
      const strip = ctx.createLinearGradient(x, 0, x + cell, 0);
      strip.addColorStop(0, palette[0]);
      strip.addColorStop(.23, palette[i % 4 < 2 ? 1 : 2]);
      strip.addColorStop(.78, palette[1]);
      strip.addColorStop(1, palette[0]);
      ctx.fillStyle = strip;
      ctx.fillRect(x, 0, cell, height);
    }
    ctx.fillStyle = '#100a0b32';
    for (let y = 32; y < height; y += 54) ctx.fillRect(0, y, width, 2.3);
  });
}

function panel(group, width, height, map, x, y, z, angle = 0, lit = true) {
  const geometry = new THREE.PlaneGeometry(width, height);
  const options = { map, side: THREE.DoubleSide };
  const material = lit ? new THREE.MeshStandardMaterial({ ...options, roughness: .92 }) : new THREE.MeshBasicMaterial(options);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = angle;
  group.add(mesh);
  return mesh;
}

function addCurtain(scene, stageWidth, height, lower, z, sands) {
  const folds = 28;
  const geometry = new THREE.PlaneGeometry(stageWidth, height, folds * 8, 1);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const ratio = vertices.getX(i) / stageWidth + .5;
    vertices.setZ(i, .175 * Math.cos(ratio * folds * Math.PI * 2));
  }
  geometry.computeVertexNormals();

  const map = texture(768, 384, (ctx, width, canvasHeight) => {
    const foldWidth = width / folds;
    for (let i = 0; i < folds; i++) {
      const x = i * foldWidth;
      const fold = ctx.createLinearGradient(x, 0, x + foldWidth, 0);
      fold.addColorStop(0, sands ? '#6e1e27' : '#391d1b');
      fold.addColorStop(.27, sands ? '#a73737' : '#623128');
      fold.addColorStop(.60, sands ? '#5c171f' : '#321915');
      fold.addColorStop(1, sands ? '#3d0d16' : '#211114');
      ctx.fillStyle = fold;
      ctx.fillRect(x, 0, foldWidth, canvasHeight);
    }
    const valanceShadow = ctx.createLinearGradient(0, 0, 0, canvasHeight);
    valanceShadow.addColorStop(0, '#12060976');
    valanceShadow.addColorStop(.42, '#12060900');
    valanceShadow.addColorStop(1, '#12060963');
    ctx.fillStyle = valanceShadow;
    ctx.fillRect(0, 0, width, canvasHeight);
  });
  const curtain = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    map, roughness: .97, side: THREE.DoubleSide,
  }));
  curtain.position.set(0, lower + height / 2, z);
  scene.add(curtain);
}

function addCinema(scene, interior, venue, box, detail) {
  const { width, depth, bottom, screenHeight } = venue.stage;
  box(width + .64, screenHeight + .52, .34, 0, bottom + screenHeight / 2, -depth + .18, '#151413');
  panel(scene, width, screenHeight, slateTexture(), 0, bottom + screenHeight / 2, -depth + .38, 0, false);
  detail(12.1, 6.0, .20, 0, 3, -depth - .13, '#1f1816');
  box(width + 2.4, .16, .23, 0, .30, -.63, '#302329');
  const walnut = slatTexture(['#322921', '#746044', '#897351'], 56);
  for (const side of [-1, 1]) {
    detail(.24, 5.8, 20.4, side * 6.15, 2.9, 8, '#2a211c');
    panel(interior, 20.4, 5.8, walnut, side * 6.02, 2.9, 8, -side * Math.PI / 2);
    detail(.08, .04, 18, side * 5.94, .26, 8.8, '#b26a37', { glow: .55 });
    detail(.42, .16, .11, side * 5.27, .97, -.74, '#83b9a0', { glow: .71 });
    for (let z = 1.7; z < 18; z += 4.13) {
      detail(.24, .84, .57, side * 5.81, 3.34, z, '#1c191c');
      detail(.23, .095, .38, side * 5.89, 4.61, z - .44, '#edd6a6', { glow: .77 });
      const sconce = new THREE.PointLight('#f9ca87', 6.4, 4.7, 1.72);
      sconce.position.set(side * 5.72, 4.50, z - .45);
      interior.add(sconce);
    }
  }
  detail(12.25, .18, 20.4, 0, 5.86, 8, '#181719');
  const spill = new THREE.PointLight('#deae73', 14, 15, 1.6);
  spill.position.set(0, 3.4, -.75);
  interior.add(spill);
}

function addTheatre(scene, interior, venue, box, detail) {
  const { width, depth, height } = venue.stage;
  const sands = venue.id === 'sands';
  const trim = sands ? '#c1934f' : '#60403c';
  const portalHeight = sands ? height + venue.stage.openingHeight : 9.6;
  const portalZ = sands ? -venue.stage.apron / 2 : -.84;
  const drapeZ = sands ? portalZ - 1.2 : -depth * .40;
  const wood = slatTexture(sands ? ['#543725', '#a47548', '#bd905b'] : ['#211713', '#4d3529', '#6a4937'], 57);

  box(width + 3.9, sands ? .76 : .38, .74, 0, portalHeight, portalZ, trim, { glow: sands ? .12 : 0 });
  for (const side of [-1, 1]) {
    box(sands ? .92 : .62, portalHeight, .72, side * width * .52, portalHeight / 2, portalZ, trim);
    if (sands) box(.16, portalHeight - .6, .21, side * width * .488, portalHeight / 2, portalZ + .45, '#d5a867', { glow: .21 });
    detail(.30, 13.6, 48, side * (sands ? 20.5 : 45.3), 6.8, 23, '#312421');
    panel(interior, 23, portalHeight + 3, wood, side * (sands ? 14.6 : 17.2), 5.2, 5.8,
      -side * (Math.PI / 2 - .22));
    panel(interior, 4.3, portalHeight + 2, wood, side * (width / 2 + 2.48), 5.1, -.56, -side * .08);
    box(.66, 4.6, .36, side * width * .427, height + 2.45, drapeZ + .43, '#141115');
  }
  box(width + (sands ? 2.5 : .85), .13, .24, 0, height, .045, sands ? '#c69b57' : '#a99a85');
  if (sands) {
    for (let i = -22; i <= 22; i++) box(.075, .28, .08, i * width / 46, portalHeight + .11, portalZ + .41, '#e2b970', { glow: .21 });
  }
  addCurtain(scene, width * .96, portalHeight - height + .11, height, drapeZ, sands);
  if (venue.mixDesk) {
    const desk = venue.mixDesk;
    box(desk.width, .69, desk.depth, 0, desk.y + .25, desk.z, '#292127');
    box(desk.width - .38, .07, .50, 0, desk.y + .63, desk.z - .25, '#40323b');
    for (const x of [-.92, 0, .92]) box(.53, .024, .21, x, desk.y + .675, desk.z - .25, '#a28b81', { glow: .14 });
  }
  const spill = new THREE.PointLight(sands ? '#ffe3ca' : '#f1b280', sands ? 86 : 93, 43, 1.28);
  spill.position.set(0, portalHeight * .71, .9);
  scene.add(spill);
}

export function addAuditorium(scene, venue, box) {
  const interior = new THREE.Group();
  scene.add(interior);
  function detail(w, h, d, x, y, z, color, options = {}) {
    const mesh = box(w, h, d, x, y, z, color, { ...options, movable: true });
    interior.add(mesh);
    return mesh;
  }

  if (venue.stage.screen) addCinema(scene, interior, venue, box, detail);
  else addTheatre(scene, interior, venue, box, detail);
  interior.visible = false;
  return { setMode(mode) { interior.visible = mode === 'pov'; } };
}

export function addSuiteScreen(scene, seat, theme) {
  const details = suiteDetails(seat);
  const map = texture(384, 226, (ctx, width, height) => {
    const wash = ctx.createLinearGradient(0, height, width, 0);
    wash.addColorStop(0, theme.black);
    wash.addColorStop(1, theme.raised);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(18, 23, 24, 3);
    ctx.fillStyle = theme.gray;
    ctx.font = '600 13px sans-serif';
    ctx.fillText('BANDWAGON  /  CABIN PREVIEW', 50, 30);
    ctx.fillStyle = theme.white;
    ctx.font = '700 79px sans-serif';
    ctx.fillText(seat.id, 17, 128);
    ctx.font = '500 17px sans-serif';
    ctx.fillText(details.type, 21, 155);
    ctx.fillStyle = theme.gray;
    ctx.font = '600 13px sans-serif';
    ctx.fillText('A350  ·  BUSINESS CLASS', 22, 193);
    ctx.beginPath();
    ctx.strokeStyle = theme.controlBorder;
    ctx.lineWidth = 2;
    ctx.arc(width - 29, height - 34, 51, Math.PI, Math.PI * 1.56);
    ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.fillRect(width - 31, height - 87, 5, 5);
  });
  return panel(scene, .67, .43, map, seat.x, .991, seat.z - .973, 0, false);
}

function skyTexture() {
  return texture(216, 160, (ctx, width, height) => {
    const horizon = ctx.createLinearGradient(0, 0, 0, height);
    horizon.addColorStop(0, '#3f83bd');
    horizon.addColorStop(.69, '#83c1eb');
    horizon.addColorStop(1, '#d8eaf2');
    ctx.fillStyle = horizon;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#d7e9f5a8';
    for (let i = 0; i < 17; i++) {
      const x = (i * 43) % (width + 12);
      const y = 112 + 12 * Math.sin(i * 1.5);
      ctx.beginPath();
      ctx.ellipse(x, y, 22 + i % 5 * 5, 4.5 + i % 3 * 2.6, -.11, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function addCabinInterior(scene, lastZ, box) {
  const sky = skyTexture();
  for (const side of [-1, 1]) {
    const x = side * 3.74;
    box(.16, 1.67, lastZ - .2, x, .83, lastZ / 2, '#aeaa9d');
    box(.17, .13, lastZ, x, 1.62, lastZ / 2, '#ded1bf');
    box(.07, .04, lastZ, side * 3.64, .18, lastZ / 2, '#c88257', { glow: .48 });
    for (let z = 2.2; z < lastZ - 1; z += 1.11) {
      box(.18, .46, .57, x, 1.17, z, '#ded4c4');
      box(.205, .36, .44, x, 1.17, z, '#625d59');
      panel(scene, .386, .308, sky, side * 3.633, 1.17, z, -side * Math.PI / 2, false);
    }
    box(.54, 1.81, .26, side * 3.47, .91, 17.52, '#a99089');
    box(.85, 1.29, .89, side * 3.04, .64, lastZ - .5, '#ae9484');
  }
  box(7.4, 2.04, .28, 0, 1.02, .41, '#ad988b');
  box(7.4, 1.7, .23, 0, .85, lastZ - .04, '#9a837d');
  box(2.18, 1.62, 1.28, 0, .81, 17.72, '#b09a8a');
  box(2.06, .05, 1.17, 0, 1.63, 17.72, '#d4b59b');

  const overhead = new THREE.Group();
  for (const side of [-1, 1]) {
    const bin = box(1.9, .25, lastZ - 1.1, side * 2.55, 2.40, lastZ / 2, '#dbcdba', { movable: true });
    overhead.add(bin);
    const light = box(.11, .029, lastZ - 1.1, side * 1.45, 2.34, lastZ / 2, '#ede4cc', { glow: .72, movable: true });
    overhead.add(light);
  }
  overhead.add(box(3, .13, lastZ - .9, 0, 2.53, lastZ / 2, '#b3a99b', { movable: true }));
  overhead.visible = false;
  scene.add(overhead);
  return { setMode(mode) { overhead.visible = mode === 'pov'; } };
}
