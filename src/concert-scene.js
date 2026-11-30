import * as THREE from 'three';

function screenTexture(display, side) {
  const canvas = document.createElement('canvas');
  canvas.width = side ? 256 : 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, canvas.height, canvas.width, 0);
  gradient.addColorStop(0, display.palette[0]);
  gradient.addColorStop(.48, display.palette[1]);
  gradient.addColorStop(1, display.palette[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (display.movingLights) {
    ctx.fillStyle = display.flatRoof ? '#c5e2ff28' : '#ffe0f229';
    for (let x = -160; x < canvas.width + 100; x += 93) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 58, 0);
      ctx.lineTo(x + 170, canvas.height);
      ctx.lineTo(x + 95, canvas.height);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.save();
  ctx.globalAlpha = .21;
  ctx.strokeStyle = display.flatRoof ? '#d7ebff' : '#ffd1ea';
  ctx.lineWidth = side ? 3 : 5;
  for (let y = -200; y < 700; y += 39) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y + 180);
    ctx.stroke();
  }
  ctx.restore();
  if (!side) {
    ctx.textAlign = 'center';
    ctx.fillStyle = display.flatRoof ? '#f1f8ff' : '#fff2f6';
    ctx.font = '700 59px sans-serif';
    ctx.fillText(display.artist, 512, 188, 908);
    ctx.font = '900 143px sans-serif';
    ctx.fillText(display.title, 512, 338, 912);
    ctx.font = '600 23px sans-serif';
    ctx.fillText('WORLD TOUR  ·  SINGAPORE', 512, 389);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function floorGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, '#fffefdeb');
  gradient.addColorStop(.39, '#ffffffa8');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function movingHead(scene, geometry, glowTexture, stage, origin, index, color) {
  const beamMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { tint: { value: new THREE.Color(color) }, strength: { value: .4 } },
    vertexShader: `
      varying vec3 normalView;
      varying vec3 eye;
      varying float height;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        normalView = normalize(normalMatrix * normal);
        eye = -view.xyz;
        height = uv.y;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float strength;
      varying vec3 normalView;
      varying vec3 eye;
      varying float height;
      void main() {
        float edge = abs(dot(normalize(normalView), normalize(eye)));
        float mist = smoothstep(0.0, 0.3, height) * mix(0.32, 1.0, height);
        gl_FragColor = vec4(tint, strength * pow(edge, 1.45) * mist);
      }
    `,
  });
  const shaft = new THREE.Mesh(geometry, beamMaterial);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    color, map: glowTexture, transparent: true, depthWrite: false, opacity: .31,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1,
  }));
  glow.rotation.x = -Math.PI / 2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.19, 10, 6), new THREE.MeshBasicMaterial({ color }));
  head.position.copy(origin);
  scene.add(shaft, glow, head);
  const target = new THREE.Vector3();
  const facing = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  return t => {
    const phase = index * .71;
    const bank = index % 2 === 0 ? 1 : -1;
    const sweep = t * .70 * bank + phase;
    const nearStage = index % 3 === 1;
    const x = origin.x * .46 + (nearStage ? 6 : 11.3) * Math.sin(sweep) + 4 * Math.sin(t * .31 + phase);
    const z = nearStage ? 4 + 4.8 * Math.cos(t * .56 + phase)
      : 11 + (index % 4) * 4.1 + 8.1 * Math.cos(t * .51 + phase);
    const { smoothstep } = THREE.MathUtils;
    const apron = 1 - smoothstep(z, -.35, .42);
    const runway = (1 - smoothstep(Math.abs(x), 1.12, 1.72)) * (1 - smoothstep(z, stage.runway, stage.runway + .35));
    const thrust = 1 - smoothstep(Math.hypot(x, z - stage.runway), 2.58, 3.12);
    const floorY = .13 + Math.max(apron * (stage.height - .095), Math.max(runway, thrust) * (stage.height * .82 - .089));
    const strength = .63 + .37 * Math.sin(t * .95 + phase);
    target.set(x, floorY, z);
    facing.subVectors(origin, target);
    shaft.position.copy(origin).lerp(target, .5);
    shaft.scale.set(1.4 + (index % 3) * .31, facing.length(), 1.4 + (index % 3) * .31);
    shaft.quaternion.setFromUnitVectors(up, facing.normalize());
    beamMaterial.uniforms.strength.value = .23 + .31 * strength;
    glow.position.copy(target);
    glow.scale.setScalar(4 + (index % 3) * 1.1);
    glow.material.opacity = .16 + strength * .25;
  };
}

function addRoof(scene, flat) {
  const roof = new THREE.Group();
  const positions = [];
  const profile = flat ? [[-45, 13], [-30, 15.1], [-15, 16.3], [0, 16.8], [15, 16.3], [30, 15.1], [45, 13]] : [[-49, 18], [-39, 22], [-27, 26], [-13, 29], [0, 30], [13, 29], [27, 26], [39, 22], [49, 18]];
  for (let z = -15; z <= 68; z += 4.6) {
    for (let i = 1; i < profile.length; i++) {
      const [x1, y1] = profile[i - 1];
      const [x2, y2] = profile[i];
      positions.push(x1, y1, z, x2, y2, z);
      if (flat) positions.push(x1, y1 - .52, z, x2, y2 - .52, z, x1, y1 - .52, z, x1, y1, z);
    }
  }
  for (const [x, y] of profile) positions.push(x, y, -15, x, y, 68);
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roof.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: flat ? '#45546b' : '#62505c', transparent: true, opacity: .54 })));
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(98, 95),
    new THREE.MeshBasicMaterial({ color: flat ? '#090d16' : '#111016', side: THREE.DoubleSide }),
  );
  ceiling.rotation.x = Math.PI * .5;
  ceiling.position.set(0, flat ? 17.4 : 30.7, 27);
  roof.add(ceiling);

  const lampGeometry = new THREE.BoxGeometry(1.1, .08, 1.8);
  const lampMaterial = new THREE.MeshBasicMaterial({ color: flat ? '#c9dbed' : '#c4adb7' });
  for (let z = -12; z <= 65; z += 4.6) {
    for (const x of flat ? [-21, 0, 21] : [0]) {
      const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
      lamp.position.set(x, flat ? 16.3 - Math.abs(x) / 26 : 29.8, z);
      roof.add(lamp);
    }
  }
  roof.visible = false;
  scene.add(roof);
  return roof;
}

function addAudience(scene, sections, cool) {
  const geometry = new THREE.CapsuleGeometry(.135, .82, 2, 5);
  const material = new THREE.MeshStandardMaterial({ roughness: .89 });
  const pens = sections.map(section => ({
    section, count: Math.round(section.width * section.depth * 3.75),
  }));
  const population = pens.reduce((sum, pen) => sum + pen.count, 0);
  const crowd = new THREE.InstancedMesh(geometry, material, population);
  const body = new THREE.Object3D();
  const colors = (cool ? ['#161c29', '#242635', '#303b4b', '#18232e', '#262b38'] :
    ['#21192a', '#312033', '#392943', '#172232', '#4c2d42']).map(color => new THREE.Color(color));
  let index = 0;
  const positions = [];
  const phases = [];
  let seed = 7391;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const { section, count } of pens) {
    const columns = Math.ceil(Math.sqrt(count * section.width / section.depth));
    const rows = Math.ceil(count / columns);
    for (let p = 0; p < count; p++) {
      const x = ((p % columns + .2 + random() * .6) / columns - .5) * (section.width - .46);
      const z = ((Math.floor(p / columns) + .2 + random() * .6) / rows - .5) * (section.depth - .44);
      const height = .84 + .22 * random();
      body.position.set(section.x + x, .77 * height, section.z + z);
      body.scale.set(1, height * 1.34, 1);
      body.updateMatrix();
      crowd.setMatrixAt(index, body.matrix);
      crowd.setColorAt(index, colors[p % colors.length]);
      if (random() > .25) {
        positions.push(body.position.x + .17, 1.40 + random() * .46, body.position.z - .14);
        phases.push(random() * 6.283);
      }
      index++;
    }
  }
  scene.add(crowd);
  const lightsticks = addLightsticks(scene, positions, phases, cool ? [0.78, 0.90, 1.0] : [1.0, 0.73, 0.93]);
  return {
    setVisible(visible) {
      crowd.visible = visible;
      lightsticks.visible = visible;
    },
    move(t) {
      lightsticks.material.uniforms.time.value = t;
    },
  };
}

function addLightsticks(scene, positions, phases, tint) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));
  const lights = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, tint: { value: new THREE.Vector3(...tint) } },
    vertexShader: `
      uniform float time;
      attribute float phase;
      varying float glow;
      void main() {
        vec3 swayed = position;
        swayed.x += 0.11 * sin(time * 1.15 + phase);
        swayed.y += 0.07 * sin(time * 1.37 + phase);
        vec4 view = modelViewMatrix * vec4(swayed, 1.0);
        gl_PointSize = clamp(18.2 / sqrt(max(1.0, -view.z)), 1.75, 6.2);
        glow = 0.73 + 0.24 * sin(time * 0.76 + phase);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      varying float glow;
      void main() {
        float r = length(gl_PointCoord - vec2(0.5)) * 2.0;
        float halo = 1.0 - smoothstep(0.19, 1.0, r);
        gl_FragColor = vec4(tint, glow * halo);
      }
    `,
  }));
  scene.add(lights);
  return lights;
}

export function addConcertScenery(scene, venue, box) {
  const { width, depth, height } = venue.stage;
  const { display } = venue;
  const scale = width / 30;
  const backZ = -.91 * depth;
  const rigMetal = display.flatRoof ? '#2b3340' : '#403044';
  const beamMotion = [];
  box(width + (display.flatRoof ? 21 : 4), 10.7, .55, 0, 6.4, backZ - .23,
    display.flatRoof ? '#101521' : '#211d28');
  const textures = [screenTexture(display, false), screenTexture(display, true)];
  const screenMaterial = textures.map(map => new THREE.MeshBasicMaterial({ map }));
  for (const [offset, panelWidth, h, side] of [[0, 17.8, 7.8, 0], [-12.3, 4.7, 6.5, 1], [12.3, 4.7, 6.5, 1]]) {
    const [x, w] = [offset * scale, panelWidth * scale];
    box(w + .27, h + .27, .30, x, height + h * .5, backZ, '#09090d');
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMaterial[side]);
    screen.position.set(x, height + h * .5, backZ + .17);
    scene.add(screen);
  }
  for (const sign of [-1, 1]) {
    box(.53, 13.3, .54, 16.3 * sign * scale, 6.65, -7.4, rigMetal);
    box(.53, 13.3, .54, 16.3 * sign * scale, 6.65, .9, rigMetal);
    box(.37, .42, 8.3, 16.3 * sign * scale, 13.2, -3.3, rigMetal);
    for (let i = 0; i < 7; i++) box(1, .54, 1.15, 15.2 * sign * scale, 9.5 - .56 * i, -2.2 + .075 * i, '#191722');
  }
  for (const z of [-7.4, -3.1, .9]) box(33 * scale, .35, .42, 0, 13.15, z, rigMetal);
  const glowTexture = floorGlowTexture();
  const shaftGeometry = new THREE.ConeGeometry(1, 1, 20, 1, true);
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 2.72 * scale;
    const z = i % 2 ? -.9 : -5.3;
    box(.47, .32, .44, x, 13.08, z, rigMetal);
    const color = display.beamColors[i % display.beamColors.length];
    beamMotion.push(movingHead(scene, shaftGeometry, glowTexture, venue.stage, new THREE.Vector3(x, 12.85, z), i, color));
  }
  for (const sign of [-1, 1]) {
    const x = sign * 22.3 * scale;
    box(7.5, 4.35, .35, x, 9.2, -5, display.flatRoof ? '#141d2d' : '#331d2b');
    const sideScreen = new THREE.Mesh(new THREE.PlaneGeometry(7.28, 4.15), screenMaterial[1]);
    sideScreen.position.set(x, 9.2, -4.81);
    scene.add(sideScreen);
    if (!display.flatRoof) {
      box(.21, 1.9, 36, sign * 26.4, 1.0, 20, '#35303c');
      box(.24, .12, 36, sign * 26.4, 2.01, 20, '#725c69');
    }
  }
  box(9.1, .32, 3.9, 0, .17, display.foh, '#2b2734');
  box(8.7, .92, .13, 0, .55, display.foh + 1.8, '#48404d');
  for (let i = -3; i <= 3; i++) box(.82, .10, .42, i * 1.01, .85, display.foh - .57, '#698090', { glow: .27 });

  const crowd = addAudience(scene, venue.sections.filter(section => section.standing), display.flatRoof);
  const roof = addRoof(scene, display.flatRoof);
  function updateLighting(t) {
    for (const move of beamMotion) move(t);
    crowd.move(t);
    screenMaterial[0].color.setScalar(.84 + .16 * Math.sin(t * .63 + .68));
    screenMaterial[1].color.setScalar(.80 + .15 * Math.sin(t * .63 + .20));
  }
  updateLighting(0);
  return {
    updateLighting,
    setMode(mode) {
      roof.visible = mode === 'pov';
      crowd.setVisible(mode !== 'plan');
    },
  };
}
