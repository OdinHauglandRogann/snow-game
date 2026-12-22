import * as THREE from 'three';

const TAU = Math.PI * 2;

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function roughnessTexture(base = 205, variation = 38, seed = 41) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const image = context.createImageData(128, 128);
  const random = seededRandom(seed);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = THREE.MathUtils.clamp(base + (random() - 0.5) * variation, 0, 255);
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function detailNormalTexture(intensity = 9, seed = 83) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const image = context.createImageData(128, 128);
  const random = seededRandom(seed);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = 128 + (random() - 0.5) * intensity;
    image.data[i + 1] = 128 + (random() - 0.5) * intensity;
    image.data[i + 2] = 250;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function surfaceWearTexture(seed = 127, scratchCount = 100) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  const image = context.createImageData(canvas.width, canvas.height);
  const random = seededRandom(seed);
  for (let i = 0; i < image.data.length; i += 4) {
    const shade = 238 + Math.floor(random() * 18);
    image.data[i] = image.data[i + 1] = image.data[i + 2] = shade;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  context.lineCap = 'round';
  for (let i = 0; i < scratchCount; i += 1) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const length = 3 + random() * 34;
    context.strokeStyle = random() > 0.45 ? 'rgba(58,48,38,0.24)' : 'rgba(255,255,255,0.52)';
    context.lineWidth = 0.35 + random() * 1.2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + length, y + (random() - 0.5) * 2.5);
    context.stroke();
  }
  for (let i = 0; i < 260; i += 1) {
    const radius = 0.5 + random() * 3;
    context.fillStyle = random() > 0.5 ? 'rgba(49,43,35,0.13)' : 'rgba(255,255,255,0.35)';
    context.beginPath();
    context.ellipse(random() * 512, random() * 512, radius, radius * (0.25 + random()), 0, 0, TAU);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function material(color, roughness, metalness = 0, options = {}) {
  const settings = {
    color,
    roughness,
    metalness,
    side: options.side ?? THREE.FrontSide,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    envMapIntensity: options.envMapIntensity ?? 1,
  };
  if (options.map) settings.map = options.map;
  if (options.roughnessMap) settings.roughnessMap = options.roughnessMap;
  if (options.normalMap) settings.normalMap = options.normalMap;
  if (options.emissive) settings.emissive = options.emissive;
  if (options.emissiveIntensity) settings.emissiveIntensity = options.emissiveIntensity;
  return new THREE.MeshPhysicalMaterial(settings);
}

function addMesh(parent, geometry, mat, name) {
  const object = new THREE.Mesh(geometry, mat);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(parent, name, size, position, mat, rotation = [0, 0, 0]) {
  const object = addMesh(parent, new THREE.BoxGeometry(...size), mat, name);
  object.position.set(...position);
  object.rotation.set(...rotation);
  return object;
}

function cylinderBetween(parent, name, start, end, radius, mat, radiusEnd = radius, segments = 16) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const object = addMesh(
    parent,
    new THREE.CylinderGeometry(radiusEnd, radius, direction.length(), segments),
    mat,
    name,
  );
  object.position.copy(a.add(b).multiplyScalar(0.5));
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return object;
}

function polygon(parent, name, points, mat) {
  const positions = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    positions.push(...points[0], ...points[i], ...points[i + 1]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return addMesh(parent, geometry, mat, name);
}

function makeCabShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-1.48, 1.78);
  shape.lineTo(-1.54, 2.05);
  shape.quadraticCurveTo(-1.57, 2.16, -1.52, 2.30);
  shape.lineTo(-1.17, 3.27);
  shape.quadraticCurveTo(-1.11, 3.49, -0.84, 3.53);
  shape.lineTo(0.65, 3.53);
  shape.quadraticCurveTo(0.98, 3.53, 1.00, 3.22);
  shape.lineTo(0.99, 1.82);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 2.24,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.065,
    bevelThickness: 0.05,
    curveSegments: 20,
  });
  geometry.translate(0, 0, -1.12);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

function cabFrontSkinDepth(x, y, offset = 0) {
  const v = (y - 1.80) / 1.49;
  const crown = 0.075 * (1 - (x / 1.03) ** 2);
  return 1.49 - v * 0.34 + crown + offset;
}

function cabWindshieldDepth(x, y, offset = 0) {
  const v = (y - 2.30) / 0.97;
  const crown = 0.045 * (1 - (x / 1.03) ** 2);
  return 1.52 - v * 0.35 + crown + offset;
}

function makeWindshieldGeometry() {
  const columns = 20;
  const rows = 12;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows;
    const y = 2.44 + v * 0.80;
    const halfWidth = 0.91 - v * 0.18;
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns;
      const x = (u - 0.5) * 2 * halfWidth;
      positions.push(x, y, cabWindshieldDepth(x, y, 0.10));
      uvs.push(u, v);
    }
  }
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeFenderGeometry() {
  const outerRadius = 0.74;
  const innerRadius = 0.60;
  const shape = new THREE.Shape();
  shape.moveTo(-outerRadius, 0);
  shape.quadraticCurveTo(-outerRadius, outerRadius, 0, outerRadius);
  shape.quadraticCurveTo(outerRadius, outerRadius, outerRadius, 0);
  shape.lineTo(innerRadius, 0);
  shape.quadraticCurveTo(innerRadius, innerRadius, 0, innerRadius);
  shape.quadraticCurveTo(-innerRadius, innerRadius, -innerRadius, 0);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.018,
    bevelThickness: 0.018,
    curveSegments: 16,
  });
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

function makeCabFrontSkin() {
  const columns = 28;
  const rows = 18;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows;
    const y = 1.80 + v * 1.49;
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns;
      const x = (u - 0.5) * 2.0;
      positions.push(x, y, cabFrontSkinDepth(x, y));
      uvs.push(u, v);
    }
  }
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function sidePolygon(points, side, name, parent, mat) {
  const mapped = points.map(([z, y]) => [side * 1.205, y, z]);
  const object = polygon(parent, name, side < 0 ? mapped.reverse() : mapped, mat);
  object.material.side = THREE.DoubleSide;
  return object;
}

function buildCab(parent, mats) {
  const cab = new THREE.Group();
  cab.name = 'Modular cab shell';
  addMesh(cab, makeCabShape(), mats.paint, 'Pressed cab shell');
  addMesh(cab, makeCabFrontSkin(), mats.paint, 'Crowned pressed front cab panel');
  parent.add(cab);

  const windshield = material('#000305', 0.48, 0, {
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    envMapIntensity: 0.65,
  });
  windshield.roughness = 0.2;
  windshield.clearcoat = 0.8;
  windshield.clearcoatRoughness = 0.14;
  addMesh(cab, makeWindshieldGeometry(), windshield, 'Crowned laminated panoramic windscreen');
  polygon(cab, 'Rear cab window', [
    [-0.73, 2.52, -1.07], [0.73, 2.52, -1.07],
    [0.73, 3.24, -1.07], [-0.73, 3.24, -1.07],
  ], windshield);

  for (const side of [-1, 1]) {
    sidePolygon([
      [-0.75, 2.55], [-0.67, 3.27], [0.14, 3.27], [0.13, 2.55],
    ], side, 'Tinted side door glass', cab, windshield);
    sidePolygon([
      [0.20, 2.55], [0.20, 3.27], [0.74, 3.23], [0.74, 2.55],
    ], side, 'Tinted rear quarter glass', cab, windshield);

    cylinderBetween(cab, 'Window dividing pillar', [side * 1.18, 2.52, 0.16],
      [side * 1.18, 3.31, 0.16], 0.025, mats.trim);
    sidePolygon([
      [-0.73, 1.91], [0.73, 1.91], [0.73, 2.00], [-0.73, 2.00],
    ], side, 'Cab door lower seam', cab, mats.trimDark);
    sidePolygon([
      [-0.18, 2.06], [0.06, 2.06], [0.06, 2.10], [-0.18, 2.10],
    ], side, 'Flush door handle', cab, mats.chrome);
    sidePolygon([
      [-0.68, 1.84], [0.17, 1.84], [0.17, 2.50], [-0.68, 2.50],
    ], side, 'Sculpted door skin panel', cab, mats.paintPanel);
    sidePolygon([
      [-0.66, 2.52], [-0.63, 2.52], [-0.63, 3.19], [-0.66, 3.19],
    ], side, 'Door window seal', cab, mats.rubber);
    for (const y of [1.95, 2.32]) {
      box(cab, 'Door hinge', [0.045, 0.12, 0.085], [side * 1.19, y, -0.64], mats.metal);
    }

    box(cab, 'Cab access step', [0.22, 0.09, 0.53], [side * 1.20, 1.72, 0.32], mats.metal);
    box(cab, 'Lower access step', [0.25, 0.08, 0.38], [side * 1.21, 1.48, 0.27], mats.metal);
    cylinderBetween(cab, 'Grab rail', [side * 1.21, 1.8, 0.03],
      [side * 1.21, 2.42, 0.03], 0.022, mats.chrome);

    // Two-piece, swept mirror arms and aerodynamic mirror housings.
    cylinderBetween(cab, 'Mirror upper arm', [side * 1.08, 3.04, 0.67],
      [side * 1.42, 3.12, 0.91], 0.035, mats.metal);
    cylinderBetween(cab, 'Mirror lower arm', [side * 1.08, 2.87, 0.65],
      [side * 1.42, 2.97, 0.91], 0.027, mats.metal);
    box(cab, 'Heated mirror housing', [0.17, 0.36, 0.13],
      [side * 1.45, 3.06, 0.96], mats.trim, [0.10, 0, side * -0.08]);
    box(cab, 'Mirror reflective insert', [0.018, 0.27, 0.085],
      [side * 1.54, 3.06, 0.96], windshield);
    box(cab, 'Convex spot mirror', [0.13, 0.16, 0.09],
      [side * 1.44, 2.81, 0.95], mats.trimDark);

    const sideMarker = addMesh(cab, new THREE.BoxGeometry(0.025, 0.08, 0.19),
      mats.amberLens, 'Side indicator repeater');
    sideMarker.position.set(side * 1.225, 1.97, 0.78);
  }

  // Pressed fender shells cover the tyre shoulders instead of using exposed arch hoops.
  for (const side of [-1, 1]) {
    const fender = addMesh(cab, makeFenderGeometry(), mats.paintPanel, 'Formed front wheel fender');
    fender.position.set(side > 0 ? 1.19 : -1.33, 0.69, 1.30);
    for (const zOffset of [-0.38, 0.38]) {
      cylinderBetween(cab, 'Fender mounting fastener', [side * 1.31, 0.88, 1.30 + zOffset],
        [side * 1.37, 0.88, 1.30 + zOffset], 0.025, mats.chrome, 0.025, 10);
    }
  }

  // Sloped windscreen surround, two articulate wipers, and rain channels.
  for (const side of [-1, 1]) {
    cylinderBetween(cab, 'Windscreen side gasket',
      [side * 0.91, 2.44, cabWindshieldDepth(0.91, 2.44, 0.11)],
      [side * 0.73, 3.24, cabWindshieldDepth(0.73, 3.24, 0.11)], 0.035, mats.trimDark);
    cylinderBetween(cab, 'Windscreen top gasket',
      [-0.73, 3.24, cabWindshieldDepth(-0.73, 3.24, 0.11)],
      [0.73, 3.24, cabWindshieldDepth(0.73, 3.24, 0.11)], 0.035, mats.trimDark);
    cylinderBetween(cab, 'Windscreen wiper arm',
      [side * 0.13, 2.43, cabWindshieldDepth(0.13, 2.43, 0.11)],
      [side * 0.77, 2.47, cabWindshieldDepth(0.77, 2.47, 0.11)], 0.014, mats.rubber);
    cylinderBetween(cab, 'Windscreen wiper blade',
      [side * 0.77, 2.47, cabWindshieldDepth(0.77, 2.47, 0.11)],
      [side * 0.86, 2.51, cabWindshieldDepth(0.86, 2.51, 0.11)], 0.022, mats.trimDark);
  }

  // Interior fitted behind the glazing.
  box(cab, 'Instrument binnacle', [1.54, 0.30, 0.48], [0, 2.12, 0.82], mats.interior);
  box(cab, 'Instrument cluster display', [0.52, 0.16, 0.035], [0, 2.31, 0.60], mats.screen);
  box(cab, 'Dashboard fascia', [1.82, 0.13, 0.18], [0, 2.20, 1.00], mats.trimDark);
  box(cab, 'Driver seat cushion', [0.68, 0.18, 0.70], [-0.46, 1.91, -0.08], mats.seat);
  box(cab, 'Driver seat back', [0.68, 0.85, 0.18], [-0.46, 2.32, -0.34], mats.seat, [-0.08, 0, 0]);
  box(cab, 'Passenger seat cushion', [0.68, 0.18, 0.70], [0.46, 1.91, -0.08], mats.seat);
  box(cab, 'Passenger seat back', [0.68, 0.85, 0.18], [0.46, 2.32, -0.34], mats.seat, [-0.08, 0, 0]);
  cylinderBetween(cab, 'Steering column', [-0.44, 2.30, 0.94], [-0.44, 2.52, 0.70], 0.055, mats.trimDark);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.026, 10, 32), mats.trimDark);
  wheel.name = 'Three-spoke steering wheel';
  wheel.position.set(-0.44, 2.54, 0.67);
  wheel.rotation.x = Math.PI / 2.2;
  wheel.castShadow = true;
  cab.add(wheel);
  cylinderBetween(cab, 'Steering spoke', [-0.44, 2.54, 0.67], [-0.44, 2.76, 0.67], 0.018, mats.metal);
  cylinderBetween(cab, 'Steering spoke crossbar', [-0.61, 2.51, 0.67], [-0.27, 2.51, 0.67], 0.014, mats.metal);
  box(cab, 'Overhead console', [0.78, 0.10, 0.29], [0, 3.39, 0.12], mats.trimDark);

  // Front fascia: inset black radiator matrix, chrome surround and layered lamps.
  box(cab, 'Grille surround', [1.71, 0.88, 0.10], [0, 2.16, 1.505], mats.chrome);
  box(cab, 'Recessed radiator grille', [1.56, 0.73, 0.07], [0, 2.16, 1.562], mats.trimDark);
  for (let i = 0; i < 13; i += 1) {
    const y = 1.84 + i * 0.052;
    box(cab, 'Grille horizontal louvre', [1.48, 0.018, 0.032], [0, y, 1.609], mats.metal);
  }
  for (let i = 0; i < 17; i += 1) {
    const x = -0.72 + i * 0.09;
    box(cab, 'Grille vertical matrix bar', [0.012, 0.68, 0.025], [x, 2.16, 1.615], mats.trim);
  }
  box(cab, 'Central grille badge', [0.29, 0.36, 0.055], [0, 2.18, 1.63], mats.chrome);
  box(cab, 'Badge dark inset', [0.20, 0.27, 0.025], [0, 2.18, 1.663], mats.trimDark);
  box(cab, 'Lower air intake', [1.43, 0.20, 0.12], [0, 1.65, 1.53], mats.trimDark);
  for (const side of [-1, 1]) {
    const lamp = addMesh(cab, new THREE.BoxGeometry(0.39, 0.24, 0.11), mats.headlamp,
      'Multi-element LED headlight');
    lamp.position.set(side * 0.84, 1.82, 1.53);
    for (const offset of [-0.09, 0.09]) {
      const projector = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.025, 20), mats.whiteLens);
      projector.name = 'LED projector optic';
      projector.rotation.x = Math.PI / 2;
      projector.position.set(side * 0.84 + offset, 1.82, 1.61);
      projector.castShadow = true;
      cab.add(projector);
    }
    box(cab, 'Amber indicator lens', [0.10, 0.11, 0.12], [side * 1.08, 1.77, 1.54], mats.amberLens);
    box(cab, 'LED running light strip', [0.30, 0.028, 0.035], [side * 0.84, 1.67, 1.61], mats.whiteLens);
    box(cab, 'Bumper end cap', [0.30, 0.31, 0.48], [side * 1.17, 1.42, 1.25], mats.trim);
    box(cab, 'Bumper corner reflector', [0.13, 0.07, 0.035], [side * 1.17, 1.47, 1.50], mats.amberLens);
    const fogLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.035, 18), mats.whiteLens);
    fogLamp.name = 'Bumper fog lamp';
    fogLamp.rotation.x = Math.PI / 2;
    fogLamp.position.set(side * 0.52, 1.42, 1.60);
    cab.add(fogLamp);
  }
  box(cab, 'Heavy front bumper', [2.28, 0.31, 0.39], [0, 1.42, 1.38], mats.trim);
  box(cab, 'Bumper steel top edge', [2.12, 0.045, 0.40], [0, 1.59, 1.39], mats.metal);
  box(cab, 'Front registration plate', [0.48, 0.12, 0.025], [0, 1.46, 1.591], mats.plate);

  // Six roof-mounted amber warning beacons on a rigid lightbar.
  box(cab, 'Warning lightbar rail', [1.58, 0.10, 0.17], [0, 3.59, 0.04], mats.trimDark);
  for (const side of [-1, 1]) {
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 20), mats.beacon);
    beacon.name = 'Amber LED warning beacon';
    beacon.position.set(side * 0.58, 3.72, 0.04);
    beacon.castShadow = true;
    cab.add(beacon);
    const beaconCap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 8, 0, TAU, 0, Math.PI / 2), mats.beacon);
    beaconCap.position.set(side * 0.58, 3.80, 0.04);
    cab.add(beaconCap);
  }
  for (const side of [-1, 1]) {
    box(cab, 'Cab roof work lamp', [0.18, 0.13, 0.08], [side * 0.83, 3.53, 0.76], mats.whiteLens);
  }
  return cab;
}

function buildWheel(parent, x, z, axleIndex, mats) {
  const wheelPivot = new THREE.Group();
  wheelPivot.name = `Wheel assembly · axle ${axleIndex + 1}`;
  wheelPivot.position.set(x, 0.68, z);
  parent.add(wheelPivot);
  const spin = new THREE.Group();
  spin.name = 'Tyre and rim';
  spin.rotation.z = Math.PI / 2;
  wheelPivot.add(spin);

  const tireProfile = [
    new THREE.Vector2(0.365, -0.215), new THREE.Vector2(0.455, -0.215),
    new THREE.Vector2(0.515, -0.185), new THREE.Vector2(0.55, -0.12),
    new THREE.Vector2(0.558, -0.06), new THREE.Vector2(0.558, 0.06),
    new THREE.Vector2(0.55, 0.12), new THREE.Vector2(0.515, 0.185),
    new THREE.Vector2(0.455, 0.215), new THREE.Vector2(0.365, 0.215),
  ];
  const tire = addMesh(spin, new THREE.LatheGeometry(tireProfile, 48), mats.tire, 'Deep-tread winter tyre');
  for (const y of [-0.195, 0.195]) {
    for (const radius of [0.424, 0.465]) {
      const bead = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.009, 6, 48), mats.tread);
      bead.name = 'Moulded tyre sidewall bead';
      bead.rotation.x = Math.PI / 2;
      bead.position.y = y;
      bead.castShadow = true;
      spin.add(bead);
    }
  }

  // Sculpted circumferential grooves provide a legible winter tread silhouette.
  const tread = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.068, 0.075), mats.tread, 36 * 3);
  tread.name = 'Chevron winter tread blocks';
  tread.castShadow = true;
  tread.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let index = 0;
  for (let row = 0; row < 3; row += 1) {
    const y = (row - 1) * 0.12;
    for (let i = 0; i < 36; i += 1) {
      const angle = (i / 36) * TAU + row * 0.11;
      const radius = 0.558;
      dummy.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
      dummy.rotation.set(0, angle, (row - 1) * 0.18);
      dummy.updateMatrix();
      tread.setMatrixAt(index++, dummy.matrix);
    }
  }
  spin.add(tread);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.115, 40), mats.rim);
  rim.name = 'Cast alloy wheel rim';
  rim.castShadow = true;
  rim.rotation.z = Math.PI / 2;
  rim.position.x = x < 0 ? -0.105 : 0.105;
  wheelPivot.add(rim);
  const outerX = x < 0 ? -0.172 : 0.172;
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.055, 40), mats.chassis);
  rotor.name = 'Ventilated disc brake rotor';
  rotor.rotation.z = Math.PI / 2;
  rotor.position.x = x < 0 ? -0.045 : 0.045;
  rotor.castShadow = true;
  wheelPivot.add(rotor);
  const spokes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.035, 0.17, 0.045),
    mats.metal,
    10,
  );
  spokes.name = 'Alloy rim radial spokes';
  spokes.castShadow = true;
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * TAU;
    const spoke = new THREE.Object3D();
    spoke.position.set(outerX, Math.sin(angle) * 0.19, Math.cos(angle) * 0.19);
    spoke.rotation.x = Math.PI / 2 - angle;
    spoke.updateMatrix();
    spokes.setMatrixAt(i, spoke.matrix);
  }
  wheelPivot.add(spokes);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.18, 24), mats.chrome);
  hub.name = 'Polished wheel hub';
  hub.rotation.z = Math.PI / 2;
  hub.position.x = outerX;
  wheelPivot.add(hub);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.018, 8, 40), mats.chrome);
  ring.name = 'Rim rolled lip';
  ring.rotation.y = Math.PI / 2;
  ring.position.x = outerX;
  wheelPivot.add(ring);

  const studs = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.021, 0.021, 0.036, 8),
    mats.metal,
    10,
  );
  studs.name = 'Wheel stud set';
  studs.castShadow = true;
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * TAU;
    const stud = new THREE.Object3D();
    stud.rotation.z = Math.PI / 2;
    stud.position.set(outerX, Math.sin(angle) * 0.205, Math.cos(angle) * 0.205);
    stud.updateMatrix();
    studs.setMatrixAt(i, stud.matrix);
  }
  wheelPivot.add(studs);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8), mats.trimDark);
  valve.name = 'Tyre inflation valve';
  valve.position.set(outerX, 0.29, -0.04);
  valve.rotation.z = Math.PI / 2;
  wheelPivot.add(valve);
  return wheelPivot;
}

function buildPlough(parent, mats) {
  const plough = new THREE.Group();
  plough.name = 'Modular hydraulic V-plough assembly';
  plough.position.set(0, 0, 2.02);
  parent.add(plough);

  const bladeWidth = 3.28;
  const half = bladeWidth * 0.5;
  const segments = 28;
  const rows = 8;
  const planOffset = (x) => 0.48 * (1 - Math.abs(x) / half) + 0.04 * (1 - (x / half) ** 2);
  const frontPositions = [];
  const backPositions = [];
  const indices = [];
  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows;
    for (let i = 0; i <= segments; i += 1) {
      const u = i / segments;
      const x = (u - 0.5) * bladeWidth;
      const sweep = 0.13 * Math.sin((u - 0.5) * Math.PI);
      frontPositions.push(x, 0.12 + v * 1.05, 0.38 + planOffset(x) + sweep + v * 0.08);
      backPositions.push(x, 0.12 + v * 1.05, 0.28 + planOffset(x) + sweep + v * 0.08);
    }
  }
  for (let row = 0; row < rows; row += 1) {
    for (let i = 0; i < segments; i += 1) {
      const a = row * (segments + 1) + i;
      const b = a + segments + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const bladeGeometry = new THREE.BufferGeometry();
  bladeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(frontPositions, 3));
  bladeGeometry.setIndex(indices);
  bladeGeometry.computeVertexNormals();
  const blade = addMesh(plough, bladeGeometry, mats.plough, 'Curved rolled-steel mouldboard');
  blade.material.side = THREE.DoubleSide;

  const backGeometry = new THREE.BufferGeometry();
  backGeometry.setAttribute('position', new THREE.Float32BufferAttribute(backPositions, 3));
  backGeometry.setIndex(indices.slice().reverse());
  backGeometry.computeVertexNormals();
  addMesh(plough, backGeometry, mats.ploughBack, 'Mouldboard reinforced backing');

  for (const side of [-1, 1]) {
    polygon(plough, 'Mouldboard formed end plate', [
      [side * 1.63, 0.14, 0.40],
      [side * 1.63, 1.10, 0.49],
      [side * 1.52, 1.15, 0.82],
      [side * 1.50, 0.14, 0.81],
    ], mats.ploughBack);
    cylinderBetween(plough, 'End plate rolled hem', [side * 1.62, 0.16, 0.42],
      [side * 1.62, 1.08, 0.51], 0.025, mats.wear, 0.025, 8);
  }

  const wearPlates = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.29, 0.19, 0.045),
    mats.wear,
    11,
  );
  wearPlates.name = 'Replaceable mouldboard wear shoes';
  wearPlates.castShadow = true;
  for (let i = 0; i < 11; i += 1) {
    const x = (i / 10 - 0.5) * bladeWidth;
    const z = 0.38 + planOffset(x) + 0.13 * Math.sin((x / bladeWidth) * Math.PI) + 0.17 * 0.08;
    const angle = Math.atan((0.76 * x) / (half * half));
    const plate = new THREE.Object3D();
    plate.position.set(x, 0.30, z);
    plate.rotation.y = angle;
    plate.updateMatrix();
    wearPlates.setMatrixAt(i, plate.matrix);
  }
  plough.add(wearPlates);
  const wearBolts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.026, 8),
    mats.chrome,
    22,
  );
  wearBolts.name = 'Mouldboard wear-strip fasteners';
  for (let i = 0; i < 11; i += 1) {
    const x = (i / 10 - 0.5) * bladeWidth;
    const z = 0.38 + planOffset(x) + 0.13 * Math.sin((x / bladeWidth) * Math.PI) + 0.17 * 0.08 + 0.035;
    for (let row = 0; row < 2; row += 1) {
      const bolt = new THREE.Object3D();
      bolt.position.set(x, 0.25 + row * 0.10, z);
      bolt.rotation.x = Math.PI / 2;
      bolt.rotation.y = Math.atan((0.76 * x) / (half * half));
      bolt.updateMatrix();
      wearBolts.setMatrixAt(i * 2 + row, bolt.matrix);
    }
  }
  plough.add(wearBolts);

  // Edge cutting strip and a top reinforcing tube follow the blade's horizontal curve.
  const edgeCurve = new THREE.CatmullRomCurve3(Array.from({ length: segments + 1 }, (_, i) => {
    const x = (i / segments - 0.5) * bladeWidth;
    const sweep = 0.13 * Math.sin((x / bladeWidth) * Math.PI);
    return new THREE.Vector3(x, 0.11, 0.38 + planOffset(x) + sweep);
  }));
  const topCurve = new THREE.CatmullRomCurve3(Array.from({ length: segments + 1 }, (_, i) => {
    const x = (i / segments - 0.5) * bladeWidth;
    const sweep = 0.13 * Math.sin((x / bladeWidth) * Math.PI);
    return new THREE.Vector3(x, 1.18, 0.46 + planOffset(x) + sweep);
  }));
  addMesh(plough, new THREE.TubeGeometry(edgeCurve, 64, 0.035, 8, false),
    mats.wear, 'Replaceable hardened cutting edge');
  addMesh(plough, new THREE.TubeGeometry(topCurve, 64, 0.045, 10, false),
    mats.metal, 'Mouldboard top stiffener');

  // Structural ribs, A-frame, pivot pins, lift rams and angle cylinders.
  for (const x of [-1.25, -0.65, 0, 0.65, 1.25]) {
    const curve = planOffset(x);
    cylinderBetween(plough, 'Mouldboard vertical reinforcement rib',
      [x, 0.20, 0.34 + curve], [x, 1.08, 0.43 + curve], 0.055, mats.ploughBack, 0.035, 10);
  }
  box(plough, 'V-plough centre hinge plate', [0.20, 0.88, 0.10], [0, 0.64, 0.91], mats.metal);
  box(plough, 'Central drawframe crossbar', [1.74, 0.16, 0.20], [0, 0.73, -0.12], mats.metal);
  cylinderBetween(plough, 'A-frame left arm', [-0.90, 0.62, -0.15], [0, 0.61, -0.67], 0.09, mats.metal, 0.065);
  cylinderBetween(plough, 'A-frame right arm', [0.90, 0.62, -0.15], [0, 0.61, -0.67], 0.09, mats.metal, 0.065);
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.15, 24), mats.chrome);
  pivot.name = 'Heavy central articulation pin';
  pivot.rotation.z = Math.PI / 2;
  pivot.position.set(0, 0.58, -0.68);
  plough.add(pivot);
  for (const side of [-1, 1]) {
    cylinderBetween(plough, 'Hydraulic lift-cylinder barrel', [side * 0.56, 0.58, -0.52],
      [side * 0.83, 1.18, -0.20], 0.11, mats.hydraulic, 0.085, 20);
    cylinderBetween(plough, 'Chrome lift-cylinder ram', [side * 0.83, 1.15, -0.18],
      [side * 1.05, 1.54, 0.12], 0.048, mats.chrome, 0.04, 16);
    cylinderBetween(plough, 'Blade angle actuator barrel', [side * 0.17, 0.58, -0.66],
      [side * 0.78, 0.66, -0.29], 0.075, mats.hydraulic, 0.06, 18);
    cylinderBetween(plough, 'Blade angle actuator ram', [side * 0.72, 0.65, -0.31],
      [side * 0.95, 0.69, 0.05], 0.034, mats.chrome, 0.03, 14);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.22, 16), mats.chrome);
    pin.name = 'Hydraulic clevis pin';
    pin.rotation.z = Math.PI / 2;
    pin.position.set(side * 0.85, 0.66, -0.25);
    plough.add(pin);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.54, 0.56, -0.61),
      new THREE.Vector3(side * 0.67, 0.82, -0.47),
      new THREE.Vector3(side * 0.78, 0.97, -0.21),
      new THREE.Vector3(side * 0.98, 1.13, 0.08),
    ]);
    addMesh(plough, new THREE.TubeGeometry(hoseCurve, 24, 0.018, 8, false),
      mats.rubber, 'Braided hydraulic hose');
    cylinderBetween(plough, 'Hydraulic hose coupling', [side * 0.96, 1.10, 0.03],
      [side * 1.02, 1.17, 0.11], 0.033, mats.metal, 0.03, 10);
  }
  box(plough, 'Plough upper amber marker left', [0.12, 0.18, 0.08], [-1.52, 1.16, 0.57], mats.amberLens);
  box(plough, 'Plough upper amber marker right', [0.12, 0.18, 0.08], [1.52, 1.16, 0.57], mats.amberLens);
  return plough;
}

export function buildTruck() {
  const mats = {
    paint: material('#c87320', 0.3, 0.65, {
      map: surfaceWearTexture(213, 150),
      roughnessMap: roughnessTexture(82, 26, 19),
      normalMap: detailNormalTexture(5, 23),
    }),
    paintPanel: material('#ba681f', 0.34, 0.61, {
      map: surfaceWearTexture(221, 80),
      roughnessMap: roughnessTexture(92, 20, 27),
    }),
    trim: material('#252d32', 0.4, 0.26),
    trimDark: material('#11181c', 0.52, 0.18),
    rubber: material('#101316', 0.82),
    tire: material('#171a1c', 0.88, 0, {
      map: surfaceWearTexture(323, 420),
      roughnessMap: roughnessTexture(225, 22, 33),
      normalMap: detailNormalTexture(15, 37),
    }),
    tread: material('#202326', 0.84),
    rim: material('#9da6aa', 0.27, 0.82),
    metal: material('#59636a', 0.4, 0.76, {
      map: surfaceWearTexture(541, 180),
      roughnessMap: roughnessTexture(148, 32, 71),
      normalMap: detailNormalTexture(6, 73),
    }),
    chrome: material('#c4cbcc', 0.19, 0.92),
    chassis: material('#30383d', 0.55, 0.62, {
      roughnessMap: roughnessTexture(188, 26, 79),
      normalMap: detailNormalTexture(10, 81),
    }),
    tank: material('#737c80', 0.32, 0.82, {
      map: surfaceWearTexture(643, 130),
      roughnessMap: roughnessTexture(118, 24, 89),
      normalMap: detailNormalTexture(4, 91),
    }),
    seat: material('#202729', 0.72, 0.02),
    interior: material('#292f31', 0.6, 0.12),
    screen: material('#243c42', 0.2, 0.35),
    plate: material('#e4e6df', 0.35, 0.05),
    headlamp: material('#d9e6e8', 0.14, 0.38, { emissive: '#adbbc0', emissiveIntensity: 0.12 }),
    whiteLens: material('#eef3e7', 0.15, 0.28, { emissive: '#fff7df', emissiveIntensity: 0.34 }),
    amberLens: material('#e99524', 0.2, 0.25, { emissive: '#d66c13', emissiveIntensity: 0.18 }),
    redLens: material('#9e2520', 0.2, 0.18, { emissive: '#8f1009', emissiveIntensity: 0.2 }),
    beacon: material('#e58b1c', 0.18, 0.22, { emissive: '#db7615', emissiveIntensity: 0.28 }),
    plough: material('#414b51', 0.34, 0.78, {
      map: surfaceWearTexture(423, 230),
      roughnessMap: roughnessTexture(104, 35, 44),
      normalMap: detailNormalTexture(8, 47),
    }),
    ploughBack: material('#333c41', 0.46, 0.74, { roughnessMap: roughnessTexture(160, 30, 59) }),
    wear: material('#acb2b1', 0.27, 0.84),
    hydraulic: material('#22292d', 0.3, 0.66),
  };
  const truck = new THREE.Group();
  truck.name = 'Nordic 6×6 heavy winter-maintenance truck';

  // Box-section ladder frame, crossmembers and three heavy axle/differential housings.
  for (const x of [-0.77, 0.77]) {
    box(truck, 'Ladder-frame chassis rail', [0.16, 0.25, 4.72], [x, 1.20, -0.40], mats.chassis);
    box(truck, 'Ladder-frame upper flange', [0.23, 0.055, 4.55], [x, 1.355, -0.40], mats.metal);
    box(truck, 'Ladder-frame lower flange', [0.23, 0.055, 4.55], [x, 1.045, -0.40], mats.metal);
  }
  const railBolts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.024, 8),
    mats.chrome,
    32,
  );
  railBolts.name = 'Chassis rail fastener rows';
  railBolts.castShadow = true;
  let railBoltIndex = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i += 1) {
      const bolt = new THREE.Object3D();
      bolt.position.set(side * 0.865, 1.20, -2.58 + i * 0.29);
      bolt.rotation.z = Math.PI / 2;
      bolt.updateMatrix();
      railBolts.setMatrixAt(railBoltIndex++, bolt.matrix);
    }
  }
  truck.add(railBolts);
  for (const z of [1.53, 0.68, -0.34, -1.16, -2.15, -2.72]) {
    box(truck, 'Chassis crossmember', [1.75, 0.15, 0.18], [0, 1.18, z], mats.metal);
  }
  const axles = [1.30, -0.91, -2.05];
  axles.forEach((z, i) => {
    cylinderBetween(truck, `Axle housing ${i + 1}`, [-1.12, 0.69, z], [1.12, 0.69, z], 0.105, mats.chassis);
    const diff = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), mats.chassis);
    diff.name = `Differential housing ${i + 1}`;
    diff.position.set(0, 0.69, z);
    diff.scale.set(1.05, 0.85, 1.0);
    diff.castShadow = true;
    truck.add(diff);
    const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 24), mats.metal);
    cover.name = `Differential inspection cover ${i + 1}`;
    cover.rotation.x = Math.PI / 2;
    cover.position.set(0, 0.69, z + 0.225);
    cover.castShadow = true;
    truck.add(cover);
    const coverBolts = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.026, 8),
      mats.chrome,
      8,
    );
    coverBolts.name = 'Differential cover fasteners';
    for (let boltIndex = 0; boltIndex < 8; boltIndex += 1) {
      const angle = (boltIndex / 8) * TAU;
      const bolt = new THREE.Object3D();
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(Math.sin(angle) * 0.145, 0.69 + Math.cos(angle) * 0.145, z + 0.26);
      bolt.updateMatrix();
      coverBolts.setMatrixAt(boltIndex, bolt.matrix);
    }
    truck.add(coverBolts);
    for (const side of [-1, 1]) {
      const wheel = buildWheel(truck, side * 1.10, z, i, mats);
      wheel.rotation.z = 0;
      for (let leaf = 0; leaf < 3; leaf += 1) {
        const springY = 0.77 + leaf * 0.045;
        const halfLength = 0.54 - leaf * 0.08;
        cylinderBetween(truck, 'Layered leaf-spring pack', [side * 0.66, springY, z - halfLength],
          [side * 0.66, springY, z + halfLength], 0.037 - leaf * 0.004,
          mats.metal, 0.037 - leaf * 0.004, 10);
      }
      box(truck, 'Suspension bump stop', [0.18, 0.24, 0.22],
        [side * 0.68, 1.04, z + 0.12], mats.rubber);
      cylinderBetween(truck, 'Axle U-bolt clamp', [side * 0.66, 0.72, z - 0.08],
        [side * 0.66, 1.02, z - 0.08], 0.018, mats.chrome, 0.018, 8);
      cylinderBetween(truck, 'Suspension damper', [side * 0.60, 0.72, z - 0.38],
        [side * 0.60, 1.15, z - 0.16], 0.042, mats.hydraulic, 0.036, 12);
      const brakeHoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.74, 1.07, z - 0.28),
        new THREE.Vector3(side * 0.91, 0.98, z - 0.12),
        new THREE.Vector3(side * 1.02, 0.83, z + 0.03),
        new THREE.Vector3(side * 1.08, 0.71, z + 0.16),
      ]);
      addMesh(truck, new THREE.TubeGeometry(brakeHoseCurve, 18, 0.014, 6, false),
        mats.rubber, 'Flexible air-brake hose');
      if (i === 0) {
        cylinderBetween(truck, 'Steering knuckle arm', [side * 0.91, 0.76, z],
          [side * 0.78, 0.78, z + 0.24], 0.045, mats.metal, 0.035, 12);
      }
      wheel.userData.axle = i;
    }
    if (i === 0) {
      cylinderBetween(truck, 'Front steering tie rod', [-0.92, 0.77, z + 0.24],
        [0.92, 0.77, z + 0.24], 0.035, mats.metal, 0.035, 16);
    }
  });

  // Exposed driveline and transmission, arranged on the longitudinal frame centerline.
  cylinderBetween(truck, 'Front prop shaft', [0, 0.88, 1.20], [0, 0.88, 0.13], 0.055, mats.metal);
  cylinderBetween(truck, 'Inter-axle prop shaft', [0, 0.88, -0.13], [0, 0.88, -0.78], 0.055, mats.metal);
  cylinderBetween(truck, 'Rear prop shaft', [0, 0.88, -1.12], [0, 0.88, -1.92], 0.055, mats.metal);
  for (const z of [1.20, 0.13, -0.13, -0.78, -1.12, -1.92]) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), mats.metal);
    joint.name = 'Prop-shaft universal joint';
    joint.position.set(0, 0.88, z);
    joint.scale.set(1.3, 0.75, 0.8);
    joint.castShadow = true;
    truck.add(joint);
  }
  box(truck, 'Automatic transmission case', [0.47, 0.39, 0.86], [0, 0.96, 0.35], mats.chassis);

  buildCab(truck, mats);

  for (const z of [-0.91, -2.05]) {
    for (const side of [-1, 1]) {
      const mudguard = addMesh(truck, makeFenderGeometry(), mats.trim, 'Formed rear axle mudguard');
      mudguard.position.set(side > 0 ? 1.19 : -1.33, 0.69, z);
    }
  }

  // Fuel tank, battery box, exhaust stack, air reservoirs and winter-protected lines.
  for (const side of [-1, 1]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 1.12, 32), mats.tank);
    tank.name = side < 0 ? 'Aluminium diesel tank' : 'AdBlue and service tank';
    tank.rotation.z = Math.PI / 2;
    tank.position.set(side * 0.99, 0.89, -0.04);
    tank.castShadow = true;
    tank.receiveShadow = true;
    truck.add(tank);
    for (const offset of [-0.35, 0.35]) {
      box(truck, 'Tank mounting strap', [0.09, 0.65, 0.11],
        [side * 0.99, 0.89, -0.04 + offset], mats.chassis);
    }
    box(truck, 'Side battery enclosure', [0.42, 0.50, 0.58], [side * 0.94, 1.15, -1.40], mats.trim);
    cylinderBetween(truck, 'Exhaust stack', [side * 0.89, 1.42, -0.83],
      [side * 0.89, 3.22, -0.83], 0.085, mats.metal, 0.07, 20);
    cylinderBetween(truck, 'Exhaust rain cap', [side * 0.89, 3.20, -0.83],
      [side * 0.89, 3.30, -0.83], 0.105, mats.chassis, 0.085, 20);
    box(truck, 'Black exhaust heat shield', [0.22, 0.71, 0.20],
      [side * 0.89, 2.35, -0.83], mats.trimDark);
  }
  for (const z of [0.08, -0.48, -1.56]) {
    const reservoir = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.86, 24), mats.metal);
    reservoir.name = 'Pneumatic brake air reservoir';
    reservoir.rotation.z = Math.PI / 2;
    reservoir.position.set(0, 1.03, z);
    reservoir.castShadow = true;
    truck.add(reservoir);
  }

  // Rear crossmember, lamp clusters and mudflaps.
  box(truck, 'Rear towing crossmember', [2.05, 0.29, 0.24], [0, 1.08, -2.78], mats.chassis);
  box(truck, 'Rear underride protection', [2.25, 0.13, 0.14], [0, 0.69, -2.88], mats.metal);
  for (const side of [-1, 1]) {
    box(truck, 'Rear LED lamp cluster', [0.16, 0.34, 0.10], [side * 0.94, 1.34, -2.86], mats.trimDark);
    box(truck, 'Rear brake light', [0.12, 0.11, 0.035], [side * 0.94, 1.42, -2.92], mats.redLens);
    box(truck, 'Rear indicator light', [0.12, 0.08, 0.035], [side * 0.94, 1.28, -2.92], mats.amberLens);
    box(truck, 'Rear mud flap', [0.44, 0.65, 0.045], [side * 1.10, 0.48, -2.48], mats.rubber);
    box(truck, 'Mudflap retaining rail', [0.48, 0.07, 0.10], [side * 1.10, 0.81, -2.45], mats.metal);
  }

  buildPlough(truck, mats);

  // A subtle frost/grime patina on the lower body is a separate, replaceable material layer.
  const grime = material('#6b6d68', 0.82, 0.02, { transparent: true, opacity: 0.14 });
  for (const side of [-1, 1]) {
    box(truck, 'Winter road-salt lower cab texture', [0.012, 0.12, 1.02],
      [side * 1.132, 1.84, 0.24], grime);
  }
  return truck;
}
