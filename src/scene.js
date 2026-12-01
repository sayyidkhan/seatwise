import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { readBrandColors } from './brand.js';
import { addConcertScenery } from './concert-scene.js';
import { addAuditorium, addCabinInterior, addSuiteScreen } from './interior-scene.js';
import { seatColor, sectionCategories } from './venues.js';

const position = new THREE.Object3D();

function place(box, x, y, z, angle = 0) {
  position.position.set(x, y, z);
  position.rotation.set(0, angle, 0);
  position.updateMatrix();
  box.matrix.copy(position.matrix);
  return box;
}

function batchBoxes(scene) {
  const groups = new Map();
  for (const mesh of scene.children) {
    if (!mesh.userData.staticBox) continue;
    if (!groups.has(mesh.material)) groups.set(mesh.material, []);
    groups.get(mesh.material).push(mesh);
  }
  const matrix = new THREE.Matrix4();
  for (const [material, meshes] of groups) {
    if (meshes.length < 2) continue;
    const instances = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, meshes.length);
    meshes.forEach((mesh, index) => {
      const { width, height, depth } = mesh.geometry.parameters;
      matrix.makeScale(width, height, depth).premultiply(mesh.matrix);
      instances.setMatrixAt(index, matrix);
      mesh.geometry.dispose();
    });
    scene.remove(...meshes);
    scene.add(instances);
  }
}

function buildModel(scene, venue, seats, theme) {
  const meshes = [];
  const materials = new Map();
  const lastZ = Math.max(...seats.map(seat => seat.z + 2));
  const halfWidth = Math.max(...seats.map(seat => Math.abs(seat.x) + 2));
  const floorWidth = venue.cabin ? 7.65 : halfWidth * 2 + 6;
  const floorDepth = venue.cabin ? lastZ + .6 : lastZ + 13;

  function material(color, glow = 0) {
    const key = color + ':' + glow;
    if (!materials.has(key)) {
      materials.set(key, new THREE.MeshStandardMaterial({
        color, roughness: .83, emissive: color, emissiveIntensity: glow,
      }));
    }
    return materials.get(key);
  }

  function box(width, height, depth, x, y, z, color, { angle = 0, glow = 0, seat, movable = false } = {}) {
    const shared = material(color, glow);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), seat ? shared.clone() : shared);
    mesh.matrixAutoUpdate = false;
    place(mesh, x, y, z, angle);
    mesh.userData.staticBox = !seat && !movable;
    scene.add(mesh);
    if (seat) {
      mesh.userData.seat = seat;
      meshes.push(mesh);
    }
    return mesh;
  }

  box(floorWidth, .6, floorDepth, 0, -.35, venue.cabin ? lastZ / 2 : (lastZ - 10) / 2, venue.cabin ? '#4b4353' : '#29232c');
  const grid = new THREE.GridHelper(Math.max(floorDepth, floorWidth) * 2, 42, '#352833', '#251f29');
  grid.position.set(0, -.66, lastZ / 2);
  scene.add(grid);

  if (venue.stage) {
    const { width, depth, height, runway, thrust } = venue.stage;
    const coolShow = venue.display?.flatRoof;
    const edgeColor = coolShow ? '#b3d6ff' : '#e9a6df';
    box(width, height, depth, 0, height * .5, -depth / 2, coolShow ? '#2c3444' : '#37313d');
    box(width, .07, .09, 0, height, .045, coolShow ? edgeColor : venue.color, { glow: .65 });
    if (runway) {
      box(2.8, height * .8, runway, 0, height * .4, runway / 2, coolShow ? '#303b4f' : '#45313f');
      box(2.9, .05, .1, 0, height * .8, runway, coolShow ? edgeColor : venue.color, { glow: .5 });
      if (thrust === 'octagon') {
        const platform = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, height * .82, 8), material('#293445'));
        platform.position.set(0, height * .41, runway);
        scene.add(platform);
        const border = new THREE.Mesh(
          new THREE.RingGeometry(2.92, 3.01, 8),
          new THREE.MeshBasicMaterial({ color: edgeColor, side: THREE.DoubleSide }),
        );
        border.rotation.x = -Math.PI / 2;
        border.position.set(0, height * .82 + .033, runway);
        scene.add(border);
      } else box(6, height * .8, 4, 0, height * .4, runway + 1.5, '#49323f');
      if (venue.tickets) {
        for (const x of [-1.42, 1.42]) box(.07, .04, runway, x, height * .8 + .035, runway / 2, edgeColor, { glow: .48 });
        if (!thrust) box(6, .04, .07, 0, height * .8 + .035, runway + 3.45, edgeColor, { glow: .48 });
      }
    }
  }

  const regularSeats = seats.filter(seat => !seat.section.standing);
  const cabin = venue.cabin;
  const cinema = venue.stage?.screen;
  const cushion = new THREE.InstancedMesh(
    cinema ? new RoundedBoxGeometry(.78, .22, .64, 2, .07)
      : new THREE.BoxGeometry(cabin ? .84 : .42, cabin ? .2 : .16, cabin ? .66 : .42),
    material('#ffffff'), regularSeats.length,
  );
  const back = new THREE.InstancedMesh(
    cinema ? new RoundedBoxGeometry(.80, .81, .27, 2, .10)
      : new THREE.BoxGeometry(cabin ? .84 : .42, cabin ? .70 : .49, .13),
    material('#ffffff'), regularSeats.length,
  );
  regularSeats.forEach((seat, i) => {
    const { x, y, z, angle } = seat;
    const isAccessible = seat.category === 'accessible';
    const color = new THREE.Color(venue.mixDesk && !isAccessible ? venue.upholstery : seatColor(venue, seat.category));
    const seatUnderFloor = (cinema || venue.mixDesk) && isAccessible;
    place(cushion, x, seatUnderFloor ? -15 : y + (isAccessible ? .07 : .36), z, angle);
    cushion.setMatrixAt(i, position.matrix);
    cushion.setColorAt(i, color);
    const backShift = cabin ? .33 : .20;
    place(back, x + Math.sin(angle) * backShift, seatUnderFloor ? -15 : y + (isAccessible ? .10 : cinema ? .69 : .62),
      z + Math.cos(angle) * backShift, angle);
    if (cinema && !seatUnderFloor) {
      position.rotation.x = .17;
      position.updateMatrix();
    }
    back.setMatrixAt(i, position.matrix);
    back.setColorAt(i, color.clone().multiplyScalar(.78));
    if (seatUnderFloor) {
      const bayWidth = cinema ? .83 : .43;
      box(bayWidth, .028, .83, x, y + .03, z, '#647466', { seat });
      box(bayWidth * .64, .025, .56, x, y + .054, z, '#8fa991');
    } else if (cinema) {
      for (const side of [-1, 1]) {
        box(.108, .16, .72, x + side * .42, y + .53, z - .04, '#84715b');
      }
      box(.71, .15, .47, x, y + .19, z - .44, '#b9a287');
    }
  });
  for (const mesh of [cushion, back]) {
    mesh.userData.seats = regularSeats;
    scene.add(mesh);
    meshes.push(mesh);
  }

  const dividers = new Map();
  const cabinUnits = new Map();
  const pens = [];
  for (const section of venue.sections) {
    const { x, z, width, depth } = section;
    if (section.standing) {
      const seat = seats.find(item => item.section === section);
      const base = box(width, .065, depth, x, .024, z, seatColor(venue, seat.category), { glow: .035, seat });
      pens.push({ seat, base });
      for (const sign of [-1, 1]) {
        box(.09, .92, depth, x + sign * width / 2, .46, z, '#6c525e');
        if (venue.tickets) box(width, .94, .09, x, .47, z + sign * depth / 2, '#684d58');
      }
      continue;
    }
    const rows = new Map();
    for (const seat of regularSeats) {
      if (seat.section !== section) continue;
      if (!rows.has(seat.row)) rows.set(seat.row, []);
      rows.get(seat.row).push(seat);
    }
    for (const [index, row] of [...rows.values()].entries()) {
      const seat = row[0];
      if (cabin) {
        const unitBox = (w, h, d, dx, dy, dz, color, options = {}) =>
          box(w, h, d, seat.x + dx, dy, seat.z + dz, color, { ...options, movable: true });
        const side = Math.sign(x);
        const window = section.id === 'L' || section.id === 'R';
        const shell = '#c2b7a8';
        const parts = [
          unitBox(1.25, .08, 1.90, 0, .021, -.16, '#574554'),
          unitBox(1.21, 1.13, .13, 0, .57, .72, shell),
          unitBox(.10, 1.14, 1.56, side * .57, .57, -.08, '#b8afa4'),
          unitBox(.10, .75, .73, -side * .56, .38, .32, '#766d70'),
          unitBox(.82, .54, .43, 0, .27, -.78, '#3f3940'),
          unitBox(.75, .52, .09, 0, .99, -1.03, '#25252c'),
          addSuiteScreen(scene, seat, theme),
          unitBox(.35, .07, .67, side * .37, .71, -.29, '#d1b498'),
        ];
        if (window) {
          parts.push(unitBox(.14, .04, .25, side * .33, .76, -.38, '#7c634d'));
        }
        const bedding = [
          unitBox(.82, .14, 1.81, 0, .60, -.15, '#d4b4a4', { seat }),
          unitBox(.73, .10, .33, 0, .70, .48, '#e6cbb8'),
          unitBox(.77, .033, .87, 0, .69, -.43, '#94747e'),
        ];
        const placeholder = unitBox(1.17, .025, 1.69, 0, .065, -.11, '#805746', { seat });
        placeholder.material.wireframe = true;
        placeholder.visible = false;
        for (const item of bedding) item.visible = false;
        cabinUnits.set(seat.id, { parts, bedding, placeholder });
        if (section.id === 'CL' && seat.category === 'companion') {
          dividers.set(seat.row, box(.095, .86, 1.60, 0, .73, seat.z - .10, '#8c7681', { movable: true }));
        }
        continue;
      }
      const spacing = section.seatSpacing ?? .57;
      const last = row.at(-1);
      const centreX = (seat.x + last.x) / 2;
      const centreZ = (seat.z + last.z) / 2;
      const rowWidth = Math.hypot(last.x - seat.x, last.z - seat.z) + spacing;
      const angle = seat.angle;
      const step = (section.rise ?? .1) + .14;
      const rowDepth = section.rowSpacing ?? .82;
      const start = index === 0 && (section.y ?? 0) > .5 ? .45 : step;
      const riserHeight = venue.tickets && section.y ? Math.max(.45, seat.y) : start;
      box(rowWidth + .2, start, rowDepth + .01, centreX, seat.y - start / 2, centreZ,
        index % 2 ? '#48404d' : '#423947', { angle });
      if (venue.tickets && section.y) {
        box(rowWidth + .18, riserHeight, rowDepth + .01, centreX, seat.y - riserHeight / 2 - .13,
          centreZ, section.level === 'Level 3' ? '#211e2a' : '#27232e', { angle });
      }
      if (venue.theatre && index === 0 && section.y > 1 && section.level !== 'Stalls') {
        const railX = centreX - Math.sin(angle) * .53;
        const railZ = centreZ - Math.cos(angle) * .53;
        box(rowWidth + .28, 1.05, .18, railX, seat.y + .13, railZ, venue.color, { angle });
      }
    }
  }
  const scenery = venue.tickets ? addConcertScenery(scene, venue, box)
    : cabin ? addCabinInterior(scene, lastZ, box) : addAuditorium(scene, venue, box);
  batchBoxes(scene);
  return { meshes, dividers, cabinUnits, pens, cushion, back, regularSeats, scenery, lastZ, halfWidth };
}

export function createScene(container, venue, seats, { select, enter }) {
  const theme = readBrandColors();
  const stageShow = Boolean(venue.display?.movingLights);
  const coolShow = Boolean(venue.display?.flatRoof);
  const cinema = Boolean(venue.stage?.screen);
  const theatre = Boolean(venue.theatre);
  const background = coolShow ? '#0c1019' : stageShow ? '#100d18' : cinema || theatre ? '#151012' : '#17131a';
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.FogExp2(background, .004);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(background);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', 'Interactive 3D model');
  canvas.setAttribute('role', 'img');
  container.append(canvas);

  const ambientColor = coolShow ? '#d0e8ff' : stageShow ? '#e4d4ff' : theatre || cinema ? '#fff0d4' : '#fff3f4';
  const ambient = new THREE.HemisphereLight(ambientColor,
    coolShow ? '#242e45' : stageShow ? '#312740' : '#45384c', stageShow ? 1.45 : 2.1);
  scene.add(ambient);
  const light = new THREE.DirectionalLight(coolShow ? '#d7e8ff' : stageShow ? '#e5cfff' : '#ffe2dc', stageShow ? 1.55 : 2.3);
  light.position.set(-15, 25, 12);
  scene.add(light);
  const stageColor = coolShow ? '#bfd8ff' : stageShow ? '#c6b4ff' : cinema ? '#e8b279' : venue.color;
  const stageLight = new THREE.PointLight(stageColor, stageShow ? 166 : cinema ? 35 : venue.mixDesk ? 52 : 86, 46, 1.05);
  stageLight.position.set(0, 7, 0);
  scene.add(stageLight);

  const { meshes, dividers, cabinUnits, pens, cushion, back, regularSeats, scenery, lastZ, halfWidth } = buildModel(scene, venue, seats, theme);
  const camera = new THREE.PerspectiveCamera(50, 1, .065, 420);
  const target = new THREE.Vector3(0, lastZ * .06, lastZ * .45);
  const span = Math.max(lastZ, halfWidth * 1.65);
  const overview = venue.tickets
    ? new THREE.Vector3(span * .55, span * .88, target.z + span * .69)
    : new THREE.Vector3(span * .64, span * .86, target.z + span * .85);
  camera.position.copy(overview);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.maxPolarAngle = Math.PI * .49;
  controls.minDistance = 2;
  controls.maxDistance = span * 3.6;
  controls.update();

  const marker = new THREE.Mesh(
    new THREE.RingGeometry(venue.tickets ? .41 : .32, venue.tickets ? .58 : .38, 28),
    new THREE.MeshBasicMaterial({ color: theme.white, side: THREE.DoubleSide }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const lookDirection = new THREE.Vector3();
  let currentSeat = null;
  let pov = false;
  let beds = new Set();
  let openDividers = new Set();
  let hiddenSuites = new Set();
  let visible = true;
  let overviewPose = null;
  let yaw = 0;
  let pitch = 0;
  let drag;
  let lastTap;
  let pinchDistance = 0;
  const lookTouches = new Map();
  let frame = 0;
  let flight = null;
  let lightingPlaying = false;
  let inViewport = true;
  let lightingTime = 0;
  let lastFrameTime = null;
  let paintMode = 'ticket';
  let highlightedCategory = null;
  const labels = venue.tickets ? document.createElement('div') : null;
  const labelPoint = new THREE.Vector3();
  const lastLabelPose = new THREE.Matrix4();
  let labelsDirty = true;
  const sectionLabels = venue.tickets ? venue.sections.map(section => {
    const label = document.createElement('span');
    label.textContent = section.id;
    labels.append(label);
    return { section, label };
  }) : [];
  if (labels) {
    labels.className = 'section-labels';
    labels.setAttribute('aria-hidden', 'true');
    container.append(labels);
  }

  function sectionPaint(section, category) {
    if (paintMode === 'ticket') return seatColor(venue, category);
    if (section.standing) return '#4f3547';
    if (section.level === 'Level 3') return '#66658c';
    if (section.level === 'Level 2') return '#775068';
    return '#596175';
  }

  function setPaint(mode, category) {
    paintMode = mode;
    highlightedCategory = category;
    labelsDirty = true;
    const shade = new THREE.Color();
    const opacity = item => category && item !== category ? .24 : 1;
    for (const [i, seat] of regularSeats.entries()) {
      shade.set(sectionPaint(seat.section, seat.category)).multiplyScalar(opacity(seat.category));
      cushion.setColorAt(i, shade);
      back.setColorAt(i, shade.multiplyScalar(.78));
    }
    cushion.instanceColor.needsUpdate = true;
    back.instanceColor.needsUpdate = true;
    for (const { seat, base } of pens) {
      const baseColor = stageShow && pov ? '#333b4d' : sectionPaint(seat.section, seat.category);
      shade.set(baseColor).multiplyScalar(opacity(seat.category) * .33);
      base.material.color.copy(shade);
      base.material.emissive.copy(shade);
    }
    render();
  }

  function drawLabels() {
    if (!labels) return;
    labels.hidden = pov;
    if (pov) return;
    if (!labelsDirty && lastLabelPose.equals(camera.matrixWorld)) return;
    labelsDirty = false;
    lastLabelPose.copy(camera.matrixWorld);
    const width = container.clientWidth;
    const height = container.clientHeight;
    const occupied = [];
    const active = sectionLabels.find(item => item.section === currentSeat?.section);
    const ordered = active ? [active, ...sectionLabels.filter(item => item !== active)] : sectionLabels;
    for (const { section, label } of ordered) {
      labelPoint.set(section.x, (section.y ?? 0) + (section.standing ? 1.8 : .98), section.z).project(camera);
      const x = (1 + labelPoint.x) * width / 2;
      const y = (1 - labelPoint.y) * height / 2;
      const halfLabel = (6 * section.id.length + 10) / 2;
      const inFrame = x > halfLabel && x < width - halfLabel && y > 9 && y < height - 9 && labelPoint.z >= -1 && labelPoint.z <= 1;
      const overlap = occupied.some(item => Math.abs(x - item.x) < halfLabel + item.halfLabel && Math.abs(y - item.y) < 15);
      label.hidden = !inFrame || overlap;
      if (label.hidden) continue;
      occupied.push({ x, y, halfLabel });
      label.style.left = x + 'px';
      label.style.top = y + 'px';
      label.classList.toggle('selected', section === currentSeat?.section);
      label.classList.toggle('dimmed', Boolean(highlightedCategory && !sectionCategories(section).includes(highlightedCategory)));
    }
  }

  function render() {
    if (!visible || frame) return;
    frame = requestAnimationFrame(now => {
      frame = 0;
      if (!visible) return;
      const moving = lightingPlaying && inViewport && !document.hidden;
      if (moving) {
        if (lastFrameTime !== null) lightingTime += Math.min((now - lastFrameTime) / 1000, .075);
        lastFrameTime = now;
        scenery.updateLighting(lightingTime);
      } else lastFrameTime = null;
      if (flight) {
        const progress = Math.min(1, (now - flight.start) / 430);
        const ease = 1 - (1 - progress) ** 3;
        camera.position.lerpVectors(flight.from, flight.to, ease);
        camera.quaternion.slerpQuaternions(flight.fromRotation, flight.toRotation, ease);
        if (progress >= .8) scenery?.setMode('pov');
        if (progress === 1) flight = null;
      }
      renderer.render(scene, camera);
      drawLabels();
      if (flight || moving) render();
    });
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h);
    labelsDirty = true;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }

  function updateLook() {
    lookDirection.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(lookDirection.add(camera.position));
    render();
  }

  function lookFromSeat() {
    if (!currentSeat) return;
    const bed = beds.has(currentSeat.id);
    const eye = currentSeat.section.standing ? 1.67 : venue.stage?.screen && currentSeat.category !== 'accessible' ? 1.07 : 1.18;
    camera.position.set(currentSeat.x, currentSeat.y + (bed ? .87 : eye), currentSeat.z + (bed ? .38 : 0));
    const focusZ = venue.cabin ? currentSeat.z - 2 : cinema ? -venue.stage.depth + .38 : -3;
    const together = currentSeat.category === 'companion' && openDividers.has(currentSeat.row);
    const focusX = venue.cabin ? currentSeat.x - (together ? Math.sign(currentSeat.x) * .48 : 0) : 0;
    const focusHeight = cinema ? venue.stage.bottom + venue.stage.screenHeight / 2
      : venue.mixDesk ? venue.stage.height + venue.stage.openingHeight * .33 : (venue.stage?.height ?? 0) + 2.1;
    const focusY = venue.cabin ? (bed ? 2.2 : 1.12) : focusHeight;
    const distance = Math.hypot(focusX - camera.position.x, focusZ - camera.position.z);
    yaw = Math.atan2(focusX - camera.position.x, camera.position.z - focusZ);
    pitch = Math.atan2(focusY - camera.position.y, distance);
    updateLook();
  }

  function enterPointOfView() {
    const from = camera.position.clone();
    const fromRotation = camera.quaternion.clone();
    lookFromSeat();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    flight = {
      from, fromRotation, start: performance.now(),
      to: camera.position.clone(), toRotation: camera.quaternion.clone(),
    };
    camera.position.copy(from);
    camera.quaternion.copy(fromRotation);
    scenery?.setMode('model');
  }

  function finishFlight() {
    if (!flight) return;
    camera.position.copy(flight.to);
    camera.quaternion.copy(flight.toRotation);
    flight = null;
    scenery?.setMode('pov');
    render();
  }

  function resetOverview(usePrevious = false) {
    if (usePrevious && overviewPose) {
      controls.target.copy(overviewPose.target);
      camera.position.copy(overviewPose.position);
    } else {
      controls.target.copy(target);
      camera.position.copy(overview);
    }
    camera.fov = 50;
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    scene.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(meshes.filter(mesh => mesh.visible), false)[0];
    return hit?.object.userData.seat ?? hit?.object.userData.seats?.[hit.instanceId];
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    if (pov && event.pointerType === 'touch') {
      if (lookTouches.size === 2) return;
      lookTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      if (lookTouches.size === 2) {
        pinchDistance = touchDistance();
        drag = null;
        lastTap = null;
        return;
      }
    }
    if (!event.isPrimary) return;
    finishFlight();
    drag = { x: event.clientX, y: event.clientY, yaw, pitch, moved: false };
    if (pov) canvas.setPointerCapture(event.pointerId);
  }, options);
  canvas.addEventListener('pointermove', event => {
    if (lookTouches.has(event.pointerId)) {
      lookTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (lookTouches.size === 2) {
        const distance = touchDistance();
        zoom(distance / Math.max(1, pinchDistance));
        pinchDistance = distance;
        return;
      }
    }
    if (!drag || !event.isPrimary) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (pov && drag.moved) {
      yaw = drag.yaw - dx * .007;
      pitch = Math.max(-1.4, Math.min(1.4, drag.pitch + dy * .007));
      updateLook();
    }
  }, options);
  canvas.addEventListener('pointerup', event => {
    lookTouches.delete(event.pointerId);
    if (!drag || !event.isPrimary) return;
    const moved = drag.moved;
    drag = null;
    if (moved) return;
    if (pov) {
      if (lastTap?.id === 'pov' && performance.now() - lastTap.time < 350) {
        lookFromSeat();
        lastTap = null;
      } else lastTap = { id: 'pov', time: performance.now() };
      return;
    }
    const seat = pick(event);
    if (!seat) return;
    select(seat);
    if (lastTap?.id === seat.id && performance.now() - lastTap.time < 350) {
      enter();
      lastTap = null;
    } else lastTap = { id: seat.id, time: performance.now() };
  }, options);
  canvas.addEventListener('pointercancel', event => {
    lookTouches.delete(event.pointerId);
    drag = null;
  }, options);
  canvas.addEventListener('wheel', event => {
    if (!pov) return;
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * .0015));
  }, { ...options, passive: false });

  function touchDistance() {
    const [a, b] = lookTouches.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function zoom(factor) {
    if (pov) {
      camera.fov = Math.max(24, Math.min(85, camera.fov / factor));
      camera.updateProjectionMatrix();
    } else {
      const delta = camera.position.clone().sub(controls.target);
      const distance = THREE.MathUtils.clamp(delta.length() / factor, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(delta.setLength(distance));
      controls.update();
    }
    render();
  }

  controls.addEventListener('change', render);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const visibilityObserver = stageShow ? new IntersectionObserver(([entry]) => {
    inViewport = entry.isIntersecting;
    if (inViewport) render();
    else lastFrameTime = null;
  }) : null;
  if (visibilityObserver) {
    visibilityObserver.observe(container);
    document.addEventListener('visibilitychange', () => {
      lastFrameTime = null;
      if (!document.hidden) render();
    }, options);
  }
  if (venue.tickets) setPaint('ticket', null);
  resize();

  return {
    select(seat) {
      currentSeat = seat;
      labelsDirty = true;
      marker.visible = Boolean(seat) && !pov && !hiddenSuites.has(seat.id);
      if (seat) marker.position.set(seat.x, seat.y + (seat.section.standing ? .08 : 1), seat.z);
      if (pov && seat) {
        finishFlight();
        lookFromSeat();
      }
      render();
    },
    setMode(mode) {
      visible = mode !== 'plan';
      if (!visible) lastFrameTime = null;
      scenery?.setMode(mode);
      if (mode === 'pov' && !pov) {
        overviewPose = { position: camera.position.clone(), target: controls.target.clone() };
        pov = true;
        controls.enabled = false;
        marker.visible = false;
        enterPointOfView();
      } else if (mode !== 'pov' && pov) {
        flight = null;
        lookTouches.clear();
        pov = false;
        controls.enabled = true;
        marker.visible = Boolean(currentSeat) && !hiddenSuites.has(currentSeat.id);
        resetOverview(true);
      }
      if (stageShow && visible) {
        ambient.intensity = pov ? .44 : 1.45;
        light.intensity = pov ? .32 : 1.55;
        scene.fog.density = pov ? .009 : .004;
        setPaint(paintMode, highlightedCategory);
      }
      if ((cinema || theatre) && visible) {
        ambient.intensity = pov ? (cinema ? .46 : .83) : 2.1;
        light.intensity = pov ? (cinema ? .61 : 1.04) : 2.3;
      }
      if (visible) resize();
    },
    setLightingPlaying(playing) {
      lightingPlaying = Boolean(scenery?.updateLighting && playing);
      lastFrameTime = null;
      render();
    },
    setPaint,
    zoom,
    reset() {
      if (pov) {
        finishFlight();
        camera.fov = 50;
        camera.updateProjectionMatrix();
        lookFromSeat();
      } else resetOverview();
    },
    look(dx, dy) {
      if (pov) {
        finishFlight();
        yaw += dx;
        pitch = THREE.MathUtils.clamp(pitch + dy, -1.4, 1.4);
        updateLook();
        return;
      }
      const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      spherical.theta += dx;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi + dy, .08, controls.maxPolarAngle);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
      controls.update();
    },
    setCabinConfig(flatSeats, loweredDividers, hidden) {
      beds = flatSeats;
      openDividers = loweredDividers;
      hiddenSuites = hidden;
      for (const [index, seat] of regularSeats.entries()) {
        const unit = cabinUnits.get(seat.id);
        const isHidden = hidden.has(seat.id);
        const isFlat = beds.has(seat.id);
        const showChair = !isHidden && !isFlat;
        place(cushion, seat.x, showChair ? .36 : -15, seat.z, seat.angle);
        cushion.setMatrixAt(index, position.matrix);
        place(back, seat.x, showChair ? .62 : -15, seat.z + .33, seat.angle);
        back.setMatrixAt(index, position.matrix);
        for (const mesh of unit.parts) mesh.visible = !isHidden;
        for (const mesh of unit.bedding) mesh.visible = !isHidden && isFlat;
        unit.placeholder.visible = isHidden;
      }
      cushion.instanceMatrix.needsUpdate = true;
      back.instanceMatrix.needsUpdate = true;
      for (const [row, mesh] of dividers) {
        mesh.visible = !hidden.has(row + 'D') || !hidden.has(row + 'F');
        mesh.matrix.elements[13] = loweredDividers.has(row) ? .13 : .73;
        mesh.matrixWorldNeedsUpdate = true;
      }
      marker.visible = Boolean(currentSeat) && !pov && !hidden.has(currentSeat.id);
      if (pov) {
        finishFlight();
        lookFromSeat();
      }
      render();
    },
    dispose() {
      observer.disconnect();
      visibilityObserver?.disconnect();
      controller.abort();
      controls.dispose();
      cancelAnimationFrame(frame);
      scene.traverse(object => {
        object.geometry?.dispose();
        if (!object.material) return;
        for (const material of [].concat(object.material)) {
          material.map?.dispose();
          material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels?.remove();
    },
  };
}
