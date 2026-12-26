// What stands on the boards. One function per engagement, each telling what clients.json says.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, EdgesGeometry, ExtrudeGeometry, Group,
  InstancedMesh, LatheGeometry, LineSegments, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import {
  bar, box, District, facade, GLOW, lattice, merged, outline, person, pipe, rod, sequence, sheet,
  type Materials, type V3,
} from './kit';

/** The brackets, from the same coordinates as Mark.astro. */
export function brackets() {
  const cut = (points: number[][]) => {
    const shape = new Shape(points.map(([x, y]) => new Vector2((x - 220) / 40, (140 - y) / 40)));
    return new ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 })
      .translate(0, 3.12, -0.8);
  };
  return {
    left: () => cut([[150, 18], [172, 40], [72, 140], [172, 240], [150, 262], [28, 140]]),
    right: () => cut([[290, 18], [268, 40], [368, 140], [268, 240], [290, 262], [412, 140]]),
  };
}

export function monument(m: Materials) {
  const d = new District(m, 0, 0);
  const { left, right } = brackets();
  d.piece(m.card, [left(), right()]);
  d.piece(m.card, [box(12.5, 0.14, 5.4, 0, 0, 0), box(11.7, 0.14, 4.6, 0, 0.14, 0)]);
  // People give the monument its size.
  d.piece(m.card, [...person(1.2, 3.6), ...person(1.75, 3.5), ...person(6.8, 1.5)]);
  return d;
}

/** The way into the closed factory network: one bridge, and three checks that every release passes. */
export function theCrossing(m: Materials) {
  const d = new District(m, 40, 0);
  // Railings along both edges: this is where the ground stops.
  const rail: BufferGeometry[] = [];
  for (const x of [-5.4, 5.4]) {
    for (let z = -19; z <= 13; z += 1.6) if (Math.abs(z) > 1.8) rail.push(bar([x, 0, z], [x, 1, z], 0.05));
    for (const [a, b] of [[-19, -1.9], [1.9, 13]]) rail.push(bar([x, 1, a], [x, 1, b], 0.06), bar([x, 0.55, a], [x, 0.55, b], 0.04));
  }
  d.piece(m.card, rail, 0);
  const deck: BufferGeometry[] = [box(17, 0.24, 2.6, 0, 0.1, 0), box(17, 0.1, 0.16, 0, 0.34, 0.7), box(17, 0.1, 0.16, 0, 0.34, -0.7)];
  for (const z of [-1.2, 1.2]) deck.push(...lattice([-6.4, -0.75, z], [6.4, -0.75, z], 0.9, 0.9, 12, 0.06));
  d.piece(m.card, deck, 0.1);
  const gates = [-3.8, 0, 3.8];
  gates.forEach((x, i) => d.piece(m.card, [
    box(0.5, 3.6, 0.42, x, 0.34, 1.35), box(0.5, 3.6, 0.42, x, 0.34, -1.35), box(0.62, 0.5, 3.3, x, 3.94, 0),
  ], 0.25 + i * 0.12));
  // Each gate lights up while a release is inside it.
  const lights = gates.map((x, i) => {
    const light = new MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false });
    d.add(new Mesh(new BoxGeometry(0.1, 3.5, 2.2).translate(x, 2.15, 0), light), 0.4 + i * 0.12);
    return light;
  });
  const COUNT = 7;
  const releases = new InstancedMesh(box(0.95, 0.95, 0.95), m.signal, COUNT);
  releases.frustumCulled = false;
  d.add(releases, 0.8);
  const at = new Matrix4();
  d.move = time => {
    const near = gates.map(() => 9);
    for (let i = 0; i < COUNT; i++) {
      const x = -8 + ((time * 1.1 + (i * 16) / COUNT) % 16);
      releases.setMatrixAt(i, at.makeTranslation(x, 0.46, 0));
      gates.forEach((g, k) => { near[k] = Math.min(near[k], Math.abs(x - g)); });
    }
    releases.instanceMatrix.needsUpdate = true;
    lights.forEach((light, k) => { light.opacity = 0.07 + 0.4 * Math.max(0, 1 - near[k] / 0.9); });
  };
  d.piece(m.card, [...person(-6.6, 3.4), ...person(-7.1, 3.9), ...person(6.7, 3.6), ...person(7.6, -2.6)], 0.6);
  return d;
}

export function theFactory(m: Materials) {
  const d = new District(m, 56, 0);
  d.piece(m.grey, [box(19, 0.16, 15, 0, 0, 0)], 0);
  // Back and side walls with their windows, and a sawtooth roof left open to look into.
  d.piece(m.card, [facade(19, 4.2, 14, 2).translate(0, 0.16, -7.4), facade(5.2, 4.2, 4, 2).rotateY(Math.PI / 2).translate(-9.4, 0.16, -4.8), facade(5.2, 4.2, 4, 2).rotateY(Math.PI / 2).translate(9.4, 0.16, -4.8)], 0.08);
  const frames: BufferGeometry[] = [];
  for (let i = 0; i <= 5; i++) {
    const x = -9.4 + i * 3.76;
    frames.push(bar([x, 0.16, 7.2], [x, 4.4, 7.2], 0.2), bar([x, 4.36, -7.4], [x, 4.36, 7.2], 0.16));
    if (i < 5) {
      for (const z of [-7.4, -4.9, -2.4]) frames.push(bar([x, 4.36, z], [x, 6, z], 0.12), bar([x, 6, z], [x + 3.76, 4.36, z], 0.12));
      frames.push(bar([x, 6, -7.4], [x, 6, -2.4], 0.12));
    }
  }
  frames.push(bar([-9.4, 4.36, 7.2], [9.4, 4.36, 7.2], 0.16));
  d.piece(m.card, frames, 0.16);
  d.glass(Array.from({ length: 5 }, (_, i) => new BoxGeometry(0.04, 1.6, 4.9).translate(-9.4 + i * 3.76, 5.18, -4.9)), 0.3);
  // Everything that runs here, in units of one kind, so that any of them can be replaced.
  const items: { p: V3 }[] = [];
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 6; x++) {
      for (const [k, z] of [-5.4, -3.7, 3.6].entries()) {
        const height = x === 3 && k === 2 ? 1 : [2, 1, 1][k] + Math.floor(sequence(9 + x * 31 + k * 7)() * 2);
        if (y < height) items.push({ p: [-6.6 + x * 2.35, 0.16 + y * 0.92, z] });
      }
    }
  }
  const unit = merged([box(2, 0.88, 1.2), box(0.06, 0.92, 1.24, -1, 0, 0), box(0.06, 0.92, 1.24, 1, 0, 0)]);
  d.swarm(m.ribbed, unit, items, 0.3);
  // The place kept for what arrives.
  d.piece(m.dark, [box(3, 0.4, 3, 0, 0.16, 0), box(2.3, 0.2, 2.3, 0, 0.56, 0)], 0.5);
  d.piece(m.card, [...person(-2.6, 1), ...person(2.8, -1.1), ...person(-7.7, 0.4), ...person(7.6, 1.4), ...person(6.7, 1)], 0.7);
  // A light passes over every unit. One is marked, lifted out, put right and checked on the bench, and set back.
  const SLOT = -6.6 + 3 * 2.35;
  const BENCH = 7.9;
  const [ROW, LOW, HIGH] = [3.6, 1.08, 2.25];
  d.piece(m.dark, [box(2.5, 0.92, 1.7, BENCH, 0.16, ROW)], 0.55);
  const crane = new Mesh(merged([bar([0, 0.16, 2.5], [0, 3.9, 2.5], 0.16), bar([0, 0.16, 6.4], [0, 3.9, 6.4], 0.16), bar([0, 3.9, 2.4], [0, 3.9, 6.5], 0.22), box(0.7, 0.3, 0.7, 0, 3.6, ROW)]), m.dark);
  const cable = new Mesh(new BoxGeometry(0.05, 1, 0.05).translate(0, -0.5, 0), m.dark);
  const moved = new Group();
  const found = new Mesh(unit, m.ribbed);
  const mark = new LineSegments(new EdgesGeometry(new BoxGeometry(2.16, 1.02, 1.36).translate(0, 0.45, 0)), m.signalLine);
  const tint = new Mesh(new BoxGeometry(2.14, 1, 1.34).translate(0, 0.45, 0), new MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.45, blending: AdditiveBlending, depthWrite: false }));
  moved.add(found, mark, tint);
  const pane = new Mesh(new BoxGeometry(0.05, 4, 14).translate(0, 2.2, 0), new MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false }));
  crane.castShadow = found.castShadow = found.receiveShadow = true;
  const works = d.add(new Group(), 0.75);
  works.add(crane, cable, moved, pane);
  const ease = (t: number, from: number, to: number) => { const k = Math.min(1, Math.max(0, (t - from) / (to - from))); return k * k * (3 - 2 * k); };
  d.move = time => {
    const t = (time + 1.5) % 16;
    pane.visible = t < 4;
    pane.position.x = -9 + 18 * ease(t, 0, 4);
    const marked = t > 2 && t < 11;
    mark.visible = tint.visible = marked;
    // Out to the bench, and back.
    const out = ease(t, 5.4, 7.6) - ease(t, 11.6, 13.4);
    const x = SLOT + (BENCH - SLOT) * out;
    const lift = ease(t, 4.6, 5.4) - ease(t, 7.6, 8.4) + ease(t, 10.8, 11.6) - ease(t, 13.4, 14.2);
    moved.position.set(x, LOW + (HIGH - LOW) * lift, ROW);
    crane.position.x = x + (-6 - SLOT) * (1 - ease(t, 2.6, 4.4) + ease(t, 14.4, 16));
    cable.position.set(crane.position.x, 3.6, ROW);
    const holding = t > 4.5 && t < 14.3;
    cable.scale.y = holding ? 3.6 - moved.position.y - 0.9 : 0.5;
  };
  return d;
}

export function theLine(m: Materials) {
  const d = new District(m, 20, 0);
  const LENGTH = 23;
  const table: BufferGeometry[] = [box(LENGTH, 0.14, 1.7, 0, 1.14, 0), bar([-11.5, 1.55, 0.8], [11.5, 1.55, 0.8], 0.07), bar([-11.5, 1.55, -0.8], [11.5, 1.55, -0.8], 0.07)];
  for (let i = 0; i < 9; i++) {
    const x = -11 + i * 2.75;
    table.push(bar([x, 0, 0.7], [x, 1.14, 0.7], 0.14), bar([x, 0, -0.7], [x, 1.14, -0.7], 0.14), bar([x, 0.35, -0.7], [x, 0.35, 0.7], 0.08));
  }
  d.piece(m.card, table, 0);
  d.piece(m.grey, Array.from({ length: 58 }, (_, i) => new CylinderGeometry(0.1, 0.1, 1.5, 10).rotateX(Math.PI / 2).translate(-11.3 + i * 0.4, 1.32, 0)), 0.1);
  // Two isolators: a card base with a glass chamber over the line.
  d.piece(m.card, [-7.4, 7.6].flatMap(x => [box(3.4, 1, 3.1, x, 0, 0), box(3.4, 0.7, 3.1, x, 3.3, 0), box(1.2, 0.5, 1.2, x, 4, 0)]), 0.18);
  d.glass([-7.4, 7.6].map(x => box(3.3, 1.5, 3, x, 1.8, 0)), 0.3);
  // The hall: portals, services overhead, and the control desk.
  const hall: BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const x = -12 + i * 6;
    hall.push(...lattice([x, 0, -7], [x, 8.4, -7], 0.45, 0.45, 9, 0.05), ...lattice([x, 8.4, -7.2], [x, 8.4, 5.8], 0.45, 0.45, 13, 0.05));
  }
  d.piece(m.card, hall, 0.12);
  d.piece(m.grey, [
    pipe([[-13, 7.4, -5.6], [12.5, 7.4, -5.6]], 0.18), pipe([[-13, 7.4, -5], [7.6, 7.4, -5], [7.6, 7.4, 0], [7.6, 4.4, 0]], 0.13),
    pipe([[-13, 7.7, -4.5], [-7.4, 7.7, -4.5], [-7.4, 7.7, 0], [-7.4, 4.4, 0]], 0.13),
  ], 0.35);
  d.piece(m.card, [box(3, 1, 0.8, 0.6, 0, -5.4), box(1.2, 0.75, 0.08, 0, 1.15, -5.5), box(1.2, 0.75, 0.08, 1.35, 1.15, -5.5)], 0.45);
  // Cameras over the line. Each finds the vial passing under it.
  const cameras = [-3.6, 0, 3.6];
  d.piece(m.card, cameras.flatMap(x => [bar([x, 0, -1.9], [x, 4.7, -1.9], 0.16), bar([x, 4.7, -1.95], [x, 4.7, 0], 0.13), bar([x, 3.8, -1.9], [x, 4.7, -1], 0.07)]), 0.5);
  d.piece(m.dark, cameras.flatMap(x => [box(0.42, 0.4, 0.72, x, 4.24, 0), rod(0.14, 0.18, x, 4.08, 0, 0.17)]), 0.55);
  const beam = new MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.13, blending: AdditiveBlending, depthWrite: false });
  for (const x of cameras) {
    const cone = new Mesh(new ConeGeometry(0.95, 2.7, 4, 1, true).rotateY(Math.PI / 4).translate(x, 2.74, 0), beam);
    d.add(cone, 0.75);
  }
  const vial = new LatheGeometry([[0, 0], [0.19, 0], [0.19, 0.46], [0.09, 0.58], [0.09, 0.66], [0.13, 0.67], [0.13, 0.76], [0, 0.76]].map(([x, y]) => new Vector2(x, y)), 20);
  const COUNT = 32;
  const vials = new InstancedMesh(vial, m.card, COUNT);
  vials.castShadow = true;
  vials.frustumCulled = false;
  d.add(vials, 0.6);
  const frames = cameras.map(() => {
    const f = new LineSegments(new EdgesGeometry(new BoxGeometry(0.56, 0.98, 0.56)), m.signalLine);
    d.add(f, 0.85);
    return f;
  });
  const at = new Matrix4();
  const step = LENGTH / COUNT;
  d.move = time => {
    const shift = (time * 0.5) % step;
    for (let i = 0; i < COUNT; i++) vials.setMatrixAt(i, at.makeTranslation(-LENGTH / 2 + i * step + shift, 1.42, 0));
    vials.instanceMatrix.needsUpdate = true;
    cameras.forEach((x, k) => {
      const i = Math.round((x + LENGTH / 2 - shift) / step);
      frames[k].position.set(-LENGTH / 2 + i * step + shift, 1.8, 0);
    });
  };
  d.piece(m.card, [...person(-4.6, 2.3), ...person(1.6, 2.2), ...person(2.2, 2.5), ...person(9.9, 2.4), ...person(0.5, -4.4), ...person(-9.8, -3)], 0.65);
  return d;
}

// Land by latitude, in steps of five degrees from 75 north: from and to, in degrees of longitude.
const LAND: number[][] = [
  [-95, -80, -60, -20, 95, 115], [-160, -75, -55, -22, 15, 30, 68, 180], [-165, -65, -52, -38, -22, -15, 12, 180],
  [-162, -140, -135, -95, -78, -65, 6, 18, 22, 165], [-130, -60, -7, -2, 9, 13, 21, 140, 156, 162], [-126, -57, -4, 1, 3, 142],
  [-123, -62, 0, 13, 16, 37, 42, 135, 142, 144], [-123, -75, -8, -1, 14, 22, 27, 48, 54, 125, 140, 141], [-120, -77, -5, 10, 33, 45, 47, 120, 127, 129, 134, 139],
  [-115, -82, -9, 48, 50, 120], [-111, -100, -81, -80, -14, 56, 62, 92, 94, 118], [-105, -90, -78, -75, -16, 40, 42, 57, 73, 86, 94, 108],
  [-100, -84, -16, 39, 43, 52, 74, 80, 98, 108, 120, 122], [-85, -62, -13, 50, 76, 79, 99, 106, 123, 125], [-76, -52, -8, 47, 80, 81, 101, 103, 115, 118],
  [-79, -50, 10, 43, 100, 103, 110, 117, 120, 122], [-80, -36, 13, 39, 104, 105, 120, 121, 134, 146], [-77, -37, 14, 40, 124, 125, 142, 148],
  [-75, -39, 13, 40, 45, 49, 126, 136, 142, 145], [-70, -41, 13, 35, 45, 48, 120, 147], [-70, -48, 15, 33, 44, 46, 114, 152],
  [-71, -51, 17, 31, 115, 152], [-72, -55, 19, 24, 117, 118, 137, 150], [-73, -63, 145, 147, 175, 176], [-74, -67, 168, 171], [-74, -69],
];

/** One design, repeated around the world. The places are evenly spread, not a list of sites. */
export function theWorld(m: Materials) {
  const d = new District(m, 79, 0);
  const R = 5.4;
  const Y = 7.4;
  d.piece(m.card, [rod(4.2, 0.3, 0, 0, 0, 4.2, 72), rod(3.4, 0.25, 0, 0.3, 0, 3.4, 72), rod(0.5, 1.4, 0, 0.55, 0, 0.3, 32)], 0);
  d.piece(m.card, [new TorusGeometry(R + 0.75, 0.13, 12, 120, Math.PI * 1.06).rotateZ(-Math.PI * 0.53 - 0.2).translate(0, Y, 0), rod(0.16, 0.9, 0, 1.4, 0)], 0.1);
  const globe = new Group();
  globe.position.y = Y;
  globe.rotation.z = -0.2;
  const spin = new Group();
  globe.add(spin);
  const holder = d.add(new Group(), 0.25);
  holder.add(globe);
  const on = (lat: number, lon: number, r: number) => {
    const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
    return new Vector3(Math.cos(a) * Math.sin(b) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(b) * r);
  };
  const ball = new Mesh(new SphereGeometry(R - 0.12, 72, 48), m.board);
  ball.castShadow = ball.receiveShadow = true;
  spin.add(ball);
  globe.add(new Mesh(merged([rod(0.07, 0.8, 0, R - 0.05, 0), rod(0.07, 0.8, 0, -R - 0.75, 0)]), m.card));
  const up = new Vector3(0, 1, 0);
  const stand = (p: Vector3, s = 1) => new Matrix4().compose(p, new Quaternion().setFromUnitVectors(up, p.clone().normalize()), new Vector3(s, s, s));
  const dots: Matrix4[] = [];
  LAND.forEach((runs, row) => {
    const lat = 75 - row * 5;
    const gap = 5 / Math.cos((lat * Math.PI) / 180);
    for (let lon = -180; lon < 180; lon += gap) {
      for (let i = 0; i < runs.length; i += 2) if (lon >= runs[i] - gap / 2 && lon <= runs[i + 1] + gap / 2) { dots.push(stand(on(lat, lon, R - 0.14))); break; }
    }
  });
  const land = new InstancedMesh(new CylinderGeometry(0.2, 0.2, 0.16, 6), m.card, dots.length);
  dots.forEach((x, i) => land.setMatrixAt(i, x));
  // The same small factory everywhere.
  const roof = new Shape([new Vector2(-0.45, 0), new Vector2(0.45, 0), new Vector2(0.45, 0.3), new Vector2(0.15, 0.55), new Vector2(0.15, 0.3), new Vector2(-0.15, 0.55), new Vector2(-0.15, 0.3), new Vector2(-0.45, 0.55)]);
  const plant = new ExtrudeGeometry(roof, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3);
  const home: [number, number] = [55, 11];
  const places: [number, number][] = [[42, -98], [-12, -56], [-24, 25], [24, 80], [38, 110], [-24, 134]];
  const plants = new InstancedMesh(plant, m.card, places.length);
  places.forEach(([lat, lon], i) => plants.setMatrixAt(i, stand(on(lat, lon, R + 0.02), 1.15)));
  const first = new Mesh(plant, m.signal);
  first.applyMatrix4(stand(on(...home, R + 0.02), 1.3));
  land.castShadow = plants.castShadow = true;
  land.receiveShadow = plants.receiveShadow = true;
  spin.add(land, plants, first);
  // Each release goes out to all of them.
  const from = on(...home, R + 0.3);
  const routes = places.map(p => {
    const to = on(...p, R + 0.3);
    const high = R + 0.7 + from.distanceTo(to) * 0.1;
    const middle = from.clone().add(to).normalize();
    return new CatmullRomCurve3([from, from.clone().lerp(middle.clone().multiplyScalar(R), 0.5).setLength((R + high) / 2 + 0.25), middle.clone().multiplyScalar(high), to.clone().lerp(middle.clone().multiplyScalar(R), 0.5).setLength((R + high) / 2 + 0.25), to]);
  });
  const lines = new Mesh(merged(routes.map(c => new TubeGeometry(c, 48, 0.022, 6))), m.signal);
  const parcels = new InstancedMesh(new BoxGeometry(0.24, 0.24, 0.24), m.signal, routes.length);
  land.frustumCulled = plants.frustumCulled = parcels.frustumCulled = false;
  spin.add(lines, parcels);
  const at = new Matrix4();
  const p = new Vector3();
  d.move = time => {
    spin.rotation.y = -0.35 + time * 0.07;
    routes.forEach((c, i) => {
      c.getPoint(Math.min(1, ((time * 0.2 + i * 0.03) % 1) * 1.25), p);
      parcels.setMatrixAt(i, at.makeTranslation(p.x, p.y, p.z));
    });
    parcels.instanceMatrix.needsUpdate = true;
  };
  d.piece(m.card, [...person(-4.9, 3.6), ...person(-5.5, 3.2), ...person(5.2, 3.4)], 0.6);
  return d;
}

/** Contour layers around one or more hilltops. */
function hills(tops: { x: number; z: number; rx: number; rz: number; layers: number; bumps: number }[], step: number) {
  const layers: BufferGeometry[][] = [];
  tops.forEach(({ x, z, rx, rz, layers: n, bumps }, t) => {
    for (let i = 0; i < n; i++) {
      const k = (1 - i / n) ** 0.8;
      (layers[i] ??= []).push(sheet(outline(rx * k, rz * k, bumps, 0.055 + 0.02 * (i / n), t * 1.7 + i * 0.09, x + i * 0.1, z - i * 0.06), step, i * step));
    }
  });
  return layers;
}

/** Public registers gathered in one place, and shared from there with everyone who needs them. */
export function theRegisters(m: Materials) {
  const d = new District(m, 113, -48);
  d.piece(m.grey, [rod(3.9, 0.2, 0, 0, 0, 3.9, 72)], 0);
  // The hub: one floor for each register, in glass, around a lit core.
  const floors = Array.from({ length: 6 }, (_, i) => rod(2.7, 0.16, 0, 0.2 + i * 0.86, 0, 2.7, 72));
  const posts = Array.from({ length: 12 }, (_, i) => rod(0.07, 4.4, Math.cos((i / 12) * Math.PI * 2) * 2.5, 0.2, Math.sin((i / 12) * Math.PI * 2) * 2.5, 0.07, 8));
  d.piece(m.card, [...floors, ...posts, rod(1.7, 0.3, 0, 4.68, 0, 1.7, 48)], 0.1);
  d.piece(m.signal, [rod(0.75, 4.3, 0, 0.3, 0, 0.75, 32)], 0.25);
  // The registers: a cabinet of drawers each, with what it holds on top.
  const cabinet = () => [
    box(2.9, 1.7, 2.3, 0, 0, 0), box(3.1, 0.12, 2.5, 0, 1.7, 0),
    ...[0, 1, 2].flatMap(x => [0, 1, 2].map(y => box(0.84, 0.44, 0.1, -0.93 + x * 0.93, 0.14 + y * 0.52, 1.18))),
  ];
  const T = 1.82;
  const pin = (x: number, z: number, h: number) => [new ConeGeometry(0.3, h, 20).rotateX(Math.PI).translate(x, T + h / 2, z), new SphereGeometry(0.36, 24, 16).translate(x, T + h + 0.12, z)];
  const gable = new Shape([new Vector2(-0.6, 0), new Vector2(0.6, 0), new Vector2(0.6, 0.8), new Vector2(0, 1.4), new Vector2(-0.6, 0.8)]);
  const house = (x: number, k: number) => new ExtrudeGeometry(gable, { depth: 1.3, bevelEnabled: false }).translate(0, 0, -0.65).scale(k, k, k).translate(x, T, 0);
  const holdings: BufferGeometry[][] = [
    [...person(-0.8, 0.2, T), ...person(0, -0.2, T), ...person(0.8, 0.2, T)],
    [box(0.9, 2.6, 0.9, -0.6, T, 0), box(0.8, 1.7, 0.8, 0.55, T, 0.1), ...[0.5, 1, 1.5, 2].map(y => box(0.98, 0.06, 0.98, -0.6, T + y, 0))],
    [house(-0.65, 0.95), house(0.75, 0.75)],
    [...pin(-0.7, 0.2, 0.9), ...pin(0.3, -0.3, 1.3), ...pin(0.95, 0.4, 0.7)],
    [0, 1, 2, 3, 4].map(i => sheet(outline(1.3 - i * 0.26, 0.98 - i * 0.2, 3, 0.07, i * 0.2), 0.16, T + i * 0.16)),
  ];
  const ports: V3[] = [];
  holdings.forEach((on, i) => {
    const a = ((10 + i * 40) * Math.PI) / 180;
    const [x, z] = [Math.cos(a) * 9.4, -Math.sin(a) * 7.6];
    const turn = Math.atan2(-x, -z) * 0.55;
    d.piece(m.card, [...cabinet(), ...on].map(g => g.rotateY(turn).translate(x, 0, z)), 0.2 + i * 0.06);
    ports.push([x, 0, z]);
  });
  // One pipe in from each.
  const into = ports.map(([x, , z], i): V3[] => [[x * 0.86, 0.35, z * 0.84], [x * 0.7, 0.35, z * 0.68], [x * 0.5, 0.63 + i * 0.86, z * 0.48], [x * 0.24, 0.63 + i * 0.86, z * 0.28]]);
  d.piece(m.grey, into.map(p => pipe(p, 0.13)), 0.5);
  // And out along the ground to those who use them.
  const r = sequence(1);
  const users: { p: V3; s: V3; turn: number }[] = [];
  const out: V3[][] = [];
  for (let i = 0; i < 5; i++) {
    const a = ((236 + i * 23) * Math.PI) / 180;
    const [x, z] = [Math.cos(a) * 8.6, -Math.sin(a) * 7.9];
    users.push({ p: [x, 0, z], s: [1.7, 0.9 + r() * 1.1, 1.7], turn: -a });
    out.push([[Math.cos(a) * 2.8, 0.1, -Math.sin(a) * 2.8], [x * 0.93, 0.1, z * 0.93]]);
  }
  d.piece(m.grey, out.map(([a, b]) => bar(a, b, 0.14)), 0.6);
  d.swarm(m.card, merged([box(0.86, 1, 0.86), box(0.94, 0.08, 0.94, 0, 0.94)]), users, 0.55, 0.4);
  const inward = into.map(p => new CatmullRomCurve3(p.map(v => new Vector3(...v)), false, 'catmullrom', 0.05));
  const outward = out.map(([a, b]) => new CatmullRomCurve3([new Vector3(...a), new Vector3(...b)]));
  const PER = 2;
  const data = new InstancedMesh(new BoxGeometry(0.42, 0.42, 0.42), m.signal, inward.length * PER + outward.length);
  data.frustumCulled = false;
  d.add(data, 0.85);
  // The audit goes over all of it, floor by floor.
  const check = d.add(new Group(), 0.85);
  check.add(
    new Mesh(new TorusGeometry(3.2, 0.06, 8, 96).rotateX(Math.PI / 2), m.signal),
    new Mesh(new CylinderGeometry(3.2, 3.2, 0.03, 72), new MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.2, blending: AdditiveBlending, depthWrite: false })),
  );
  const at = new Matrix4();
  const p = new Vector3();
  d.move = time => {
    let n = 0;
    inward.forEach((c, i) => {
      for (let k = 0; k < PER; k++) { c.getPoint((time * 0.16 + k / PER + i * 0.17) % 1, p); data.setMatrixAt(n++, at.makeTranslation(p.x, p.y, p.z)); }
    });
    outward.forEach((c, i) => { c.getPoint((time * 0.3 + i * 0.37) % 1, p); data.setMatrixAt(n++, at.makeTranslation(p.x, p.y + 0.12, p.z)); });
    data.instanceMatrix.needsUpdate = true;
    check.position.y = 2.6 + Math.sin(time * 0.5) * 2.1;
  };
  return d;
}

/** A ring segment, seen from above, between two angles in degrees. 90 is away from the reader. */
function arc(r0: number, r1: number, from: number, to: number, h: number, y: number) {
  const [a, b] = [(from * Math.PI) / 180, (to * Math.PI) / 180];
  const s = new Shape();
  s.absarc(0, 0, r1, a, b, false);
  s.absarc(0, 0, r0, b, a, true);
  return new ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 48 }).rotateX(-Math.PI / 2).translate(0, y, 0);
}

export function theCourt(m: Materials) {
  const d = new District(m, 86, -48);
  d.piece(m.grey, [rod(10.4, 0.14, 0, 0, 0, 10.4, 96)], 0);
  d.piece(m.card, [arc(3.9, 9.6, 14, 166, 0.3, 0.14), arc(4.4, 9.6, 16, 164, 0.3, 0.44)], 0.08);
  // The colonnade behind the bench.
  const columns: BufferGeometry[] = [];
  for (let i = 0; i < 13; i++) {
    const a = ((18 + i * 12) * Math.PI) / 180;
    const [x, z] = [Math.cos(a) * 8.9, -Math.sin(a) * 8.9];
    columns.push(rod(0.3, 5, x, 0.94, z, 0.25, 24), box(0.85, 0.2, 0.85, x, 0.74, z, a), box(0.8, 0.18, 0.8, x, 5.94, z, a));
  }
  d.piece(m.card, columns, 0.2);
  d.piece(m.card, [arc(8.4, 9.4, 14, 166, 0.55, 6.12), arc(8.25, 9.55, 13.5, 166.5, 0.16, 6.67)], 0.4);
  // One bench, and a chair for each of the five members of the panel. The lit one is the expert's.
  d.piece(m.wood, [arc(5, 5.7, 32, 148, 1.05, 0.74), arc(4.85, 5.95, 31, 149, 0.1, 1.79)], 0.45);
  const chair = (i: number) => {
    const a = ((46 + i * 22) * Math.PI) / 180;
    return merged([box(0.9, 0.14, 0.8, 0, 0.7, 0), box(0.95, 1.7, 0.14, 0, 0.7, -0.4), rod(0.07, 0.7, 0, 0, 0), box(0.7, 0.06, 0.7, 0, 0, 0)])
      .rotateY(a - Math.PI / 2).translate(Math.cos(a) * 6.8, 0.74, -Math.sin(a) * 6.8);
  };
  d.piece(m.card, [0, 2, 3, 4].map(chair), 0.6);
  d.piece(m.signal, [chair(1)], 0.75);
  // The two parties, with their tables and papers.
  const tables: BufferGeometry[] = [];
  const papers: BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    tables.push(box(3.2, 0.12, 1.2, s * 3, 1, 3.2, s * 0.25));
    for (const x of [-1.3, 1.3]) tables.push(box(0.12, 0.86, 1, s * 3 + x, 0.14, 3.2 - s * x * 0.25, s * 0.25));
    for (let i = 0; i < 4; i++) papers.push(box(0.42, 0.08 + ((i * 7) % 4) * 0.09, 0.56, s * 3 - 1 + i * 0.66, 1.12, 3.2, s * 0.25 + i * 0.1));
  }
  d.piece(m.wood, tables, 0.55);
  d.piece(m.card, [...papers, ...person(-3.6, 4.5, 0.14), ...person(-2.5, 4.7, 0.14), ...person(2.6, 4.7, 0.14), ...person(3.7, 4.5, 0.14)], 0.7);
  return d;
}

export function theInsurer(m: Materials) {
  const d = new District(m, 58, -48);
  const floors = (w: number, dp: number, n: number, x: number, z: number, nx: number) => {
    const body: BufferGeometry[] = [];
    const core: BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const y = i * 1.3;
      body.push(
        box(w + 0.3, 0.14, dp + 0.3, x, y, z),
        facade(w, 1.16, nx, 1, 0.1).translate(x, y + 0.14, z + dp / 2), facade(w, 1.16, nx, 1, 0.1).translate(x, y + 0.14, z - dp / 2),
        facade(dp, 1.16, Math.round(nx * (dp / w)), 1, 0.1).rotateY(Math.PI / 2).translate(x + w / 2, y + 0.14, z),
        facade(dp, 1.16, Math.round(nx * (dp / w)), 1, 0.1).rotateY(Math.PI / 2).translate(x - w / 2, y + 0.14, z),
      );
      core.push(box(w - 1, 1.16, dp - 1, x, y + 0.14, z));
    }
    body.push(box(w + 0.3, 0.14, dp + 0.3, x, n * 1.3, z));
    return { body, core };
  };
  // The old house, storey by storey, with room on its roof for what is being moved.
  const old = floors(7.6, 6, 5, -5, -1.4, 9);
  d.piece(m.card, old.body, 0);
  d.piece(m.dark, old.core, 0.05);
  d.piece(m.card, [box(2.2, 1.2, 2, -7.2, 6.64, -2.6), box(1, 0.5, 1, -7.2, 7.84, -2.6), ...Array.from({ length: 4 }, (_, i) => box(0.6, 0.34, 0.6, -4.8 + i * 0.95, 6.64, -3.6))], 0.25);
  const next = floors(5.4, 5, 2, 7.2, 0.6, 6);
  d.piece(m.card, next.body, 0.15);
  d.piece(m.dark, next.core, 0.2);
  // Tower crane.
  const mast: V3 = [0.9, 0, -4.4];
  d.piece(m.card, [box(2, 0.5, 2, mast[0], 0, mast[2]), ...lattice([mast[0], 0.5, mast[2]], [mast[0], 13.5, mast[2]], 0.8, 0.8, 14, 0.06)], 0.35);
  const top = new Group();
  top.position.set(mast[0], 0, mast[2]);
  const jib = new Mesh(merged([
    ...lattice([0, 13.7, 0], [12, 13.7, 0], 0.7, 0.45, 14, 0.05), ...lattice([0, 13.7, 0], [-4.6, 13.7, 0], 0.7, 0.6, 5, 0.05),
    box(1.6, 1.1, 1, -4, 12.5, 0), ...lattice([0, 13.6, 0], [0, 16, 0], 0.6, 0.15, 3, 0.05), bar([0, 16, 0], [9, 14, 0], 0.04), bar([0, 16, 0], [-4.4, 14, 0], 0.04), box(0.8, 0.9, 0.8, 0.75, 12.5, 0.6),
  ]), m.card);
  const module = floors(3.6, 3.6, 1, 0, 0, 4);
  const load = new Group();
  load.add(new Mesh(merged(module.body), m.card), new Mesh(merged(module.core), m.dark));
  load.add(new Mesh(merged([[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]].map(([x, z]) => bar([x, 1.44, z], [0, 3.6, 0], 0.035)).concat(bar([0, 3.6, 0], [0, 5.4, 0], 0.04))), m.grey));
  load.position.set(7.4, 8.2, 0);
  for (const o of [jib, ...load.children]) (o as Mesh).castShadow = (o as Mesh).receiveShadow = true;
  top.add(jib, load);
  d.add(top, 0.5);
  d.move = time => {
    // From the roof of the old house to the new one, and back.
    top.rotation.y = -0.75 - Math.cos(time * 0.13) * 1.05 + 1.05 - 0.4;
    load.rotation.y = Math.sin(time * 0.4) * 0.05;
    load.position.x = 7.4 + Math.sin(time * 0.13) * 0.5;
  };
  d.piece(m.card, [...person(-1.6, 3.4), ...person(-1, 3.7), ...person(4, 4.6), ...person(1.5, 1.4), ...person(9.8, 4.4)], 0.7);
  return d;
}

export function theBanks(m: Materials) {
  const d = new District(m, 31, -48);
  const r = sequence(50);
  // Houses in two rings around the register.
  const gable = new Shape([new Vector2(-0.55, 0), new Vector2(0.55, 0), new Vector2(0.55, 0.8), new Vector2(0, 1.42), new Vector2(-0.55, 0.8)]);
  const house = merged([
    new ExtrudeGeometry(gable, { depth: 1.5, bevelEnabled: false }).translate(0, 0, -0.75),
    box(0.2, 0.6, 0.2, 0.26, 1.02, 0.4),
  ]);
  const homes: { p: V3; turn: number; s: V3 }[] = [];
  ([[6.2, 4], [10.2, 9]] as const).forEach(([radius, count], ring) => {
    for (let i = 0; i < count; i++) {
      // The street towards the reader stays open.
      const a = 1.32 + ((i + 0.5) / count) * (Math.PI * 2 - 0.62) + ring * 0.02;
      homes.push({ p: [Math.cos(a) * radius, 0.08, Math.sin(a) * radius * 0.98], turn: -a + Math.PI / 2 + (r() - 0.5) * 0.12, s: [1.45 + r() * 0.2, 1.35 + r() * 0.5, 1.4 + r() * 0.25] });
    }
  });
  const rings = [4.2, 8.2, 12.2].map(k => new TorusGeometry(k, 0.05, 6, 120).rotateX(Math.PI / 2).translate(0, 0.08, 0));
  d.piece(m.grey, [rod(12.7, 0.08, 0, 0, 0, 12.7, 96)], 0);
  d.piece(m.card, rings, 0.05);
  // The register: steps, columns, pediment.
  const hall: BufferGeometry[] = [box(5, 0.2, 4.2, 0, 0.08, 0), box(4.6, 0.2, 3.8, 0, 0.28, 0), box(3.1, 2, 2.3, 0, 0.48, 0), box(4.3, 0.26, 3.5, 0, 2.48, 0)];
  for (let i = 0; i < 6; i++) for (const z of [-1.5, 1.5]) hall.push(rod(0.14, 2, -1.9 + i * 0.76, 0.48, z, 0.12, 18));
  hall.push(new ExtrudeGeometry(new Shape([new Vector2(-2.2, 0), new Vector2(2.2, 0), new Vector2(0, 0.95)]), { depth: 3.5, bevelEnabled: false }).translate(0, 2.74, -1.75));
  d.piece(m.card, hall.map(g => g.rotateY(0.9)), 0.1);
  d.swarm(m.card, house, homes, 0.15, 0.75);
  const trees = Array.from({ length: 9 }, (_, i) => {
    const a = 1.75 + i * 0.61;
    const k = 8.2;
    return { p: [Math.cos(a) * k, 0.08, Math.sin(a) * k] as V3, s: [1.4, 1.2 + r() * 0.6, 1.4] as V3 };
  });
  d.swarm(m.wood, merged([rod(0.03, 0.5, 0, 0, 0), new SphereGeometry(0.26, 14, 10).translate(0, 0.7, 0)]), trees, 0.3, 0.6);
  // Registrations on their way from house to register.
  const notes = new InstancedMesh(new BoxGeometry(0.34, 0.34, 0.34), m.signal, homes.length);
  notes.frustumCulled = false;
  d.add(notes, 0.9);
  const at = new Matrix4();
  d.move = time => homes.forEach(({ p }, i) => {
    const t = (time * 0.11 + i * 0.137) % 1;
    const k = 1 - t * 0.8;
    notes.setMatrixAt(i, at.makeTranslation(p[0] * k, 1.7 + Math.sin(t * Math.PI) * 1.9, p[2] * k));
    notes.instanceMatrix.needsUpdate = true;
  });
  return d;
}

export function theNetwork(m: Materials) {
  const d = new District(m, 3, -48);
  const layers = hills([{ x: 0, z: 0, rx: 7.6, rz: 6.6, layers: 9, bumps: 5 }], 0.26);
  layers.forEach((l, i) => d.piece(m.card, l, (i / layers.length) * 0.4));
  const masts = [{ x: 0.7, y: 2.3, z: -0.5, h: 10 }, { x: -7.4, y: 0, z: 5.2, h: 6.4 }, { x: 9.4, y: 0, z: -4.6, h: 7.4 }, { x: 8.2, y: 0, z: 6.6, h: 4.6 }];
  masts.forEach(({ x, y, z, h }, i) => {
    const g = [box(1.6, 0.2, 1.6, x, y, z), ...lattice([x, y + 0.2, z], [x, y + h, z], 1.05, 0.28, Math.round(h * 1.3), 0.05), rod(0.04, 1.6, x, y + h, z)];
    for (const k of [0, 1, 2]) {
      const a = (k / 3) * Math.PI * 2;
      g.push(box(0.2, 1.1, 0.1, 0, 0, 0.42).rotateY(a).translate(x, y + h - 1.4, z));
      g.push(new CylinderGeometry(0.34, 0.2, 0.16, 24).rotateX(Math.PI / 2).translate(0, 0, 0.5).rotateY(a + 0.6).translate(x, y + h - 2.4, z));
    }
    d.piece(m.card, g, 0.35 + i * 0.1);
  });
  // The gateway between them, where every message passes.
  d.piece(m.card, [box(3, 1.5, 2.2, 3, 0, 8.2), box(3.3, 0.14, 2.5, 3, 1.5, 8.2), box(0.5, 0.9, 0.06, 3, 0, 9.32)], 0.6);
  const rings = masts.flatMap(({ x, y, z, h }) => [0, 1, 2].map(k => {
    const ring = new Mesh(new TorusGeometry(1, 0.018, 6, 72).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: GLOW, transparent: true, depthWrite: false }));
    ring.position.set(x, y + h + 0.6, z);
    const holder = d.add(new Group(), 0.85);
    holder.add(ring);
    return { ring, k: k / 3, reach: h * 0.62 };
  }));
  d.move = time => rings.forEach(({ ring, k, reach }) => {
    const t = (time * 0.22 + k) % 1;
    ring.scale.setScalar(0.2 + t * reach);
    ring.material.opacity = (1 - t) ** 1.6;
  });
  return d;
}

export function thePlatform(m: Materials) {
  const d = new District(m, -24, -48);
  d.piece(m.water, [sheet(outline(12.6, 11.4, 4, 0.05, 1), 0.2, 0)], 0);
  // Jacket: four braced legs, wider at the foot.
  const legs: BufferGeometry[] = [];
  const feet: [number, number][] = [[-4.4, -3.6], [4.4, -3.6], [4.4, 3.6], [-4.4, 3.6]];
  const heads: [number, number][] = [[-3.4, -2.8], [3.4, -2.8], [3.4, 2.8], [-3.4, 2.8]];
  feet.forEach(([x, z], i) => {
    const [hx, hz] = heads[i];
    const j = (i + 1) % 4;
    const on = (k: number, t: number): V3 => [feet[k][0] + (heads[k][0] - feet[k][0]) * t, 0.2 + 4.6 * t, feet[k][1] + (heads[k][1] - feet[k][1]) * t];
    legs.push(bar([x, 0, z], [hx, 4.8, hz], 0.42));
    for (const t of [0.05, 0.5]) legs.push(bar(on(i, t), on(j, t), 0.16), bar(on(i, t), on(j, t + 0.45), 0.13), bar(on(j, t), on(i, t + 0.45), 0.13));
  });
  d.piece(m.card, legs, 0.1);
  const railing = (w: number, dp: number, y: number) => {
    const g: BufferGeometry[] = [];
    for (const s of [-1, 1]) {
      g.push(bar([-w / 2, y + 0.55, (s * dp) / 2], [w / 2, y + 0.55, (s * dp) / 2], 0.05), bar([(s * w) / 2, y + 0.55, -dp / 2], [(s * w) / 2, y + 0.55, dp / 2], 0.05));
      for (let i = 0; i <= 12; i++) g.push(bar([-w / 2 + (w * i) / 12, y, (s * dp) / 2], [-w / 2 + (w * i) / 12, y + 0.55, (s * dp) / 2], 0.04));
    }
    return g;
  };
  d.piece(m.card, [box(10.6, 0.3, 8.4, 0, 4.8, 0), ...railing(10.4, 8.2, 5.1)], 0.25);
  d.piece(m.card, [
    box(3, 1.5, 3, -3.2, 5.1, 1.9), facade(3, 1.4, 5, 2, 0.08).translate(-3.2, 5.12, 3.46), box(3, 1.3, 2.6, 0.4, 5.1, 2.1),
    rod(0.55, 3, 3.6, 5.1, 2.6, 0.55, 28), rod(0.55, 3, 4.6, 5.1, 1.5, 0.55, 28), rod(0.55, 2.4, 3.4, 5.1, 1.2, 0.55, 28),
    new CylinderGeometry(0.6, 0.6, 3, 28).rotateZ(Math.PI / 2).translate(-3.2, 5.8, -2.8),
  ], 0.35);
  d.piece(m.card, [box(6.6, 0.24, 5.4, -1, 6.7, 0.4), ...railing(6.4, 5.2, 6.94).map(g => g.translate(-1, 0, 0.4)), box(2.6, 1.3, 2.2, -2.6, 6.94, 1.5)], 0.45);
  d.piece(m.grey, [
    pipe([[3.6, 8.1, 2.6], [3.6, 8.7, 2.6], [1, 8.7, 2.6], [1, 7, 2.6]], 0.11), pipe([[4.6, 8.1, 1.5], [4.6, 9, 1.5], [0.6, 9, -1], [0.6, 7, -1]], 0.11),
    pipe([[-3.2, 5.6, -3.6], [2.4, 5.6, -3.6], [2.4, 0.2, -3.6]], 0.13),
  ], 0.55);
  // Derrick, flare, crane, and landing deck.
  d.piece(m.card, lattice([1.5, 6.94, -1.6], [1.5, 15.4, -1.6], 2.3, 0.6, 10, 0.07), 0.55);
  d.piece(m.card, lattice([4.9, 5.2, -3.2], [11, 10.4, -6], 0.7, 0.3, 9, 0.05), 0.65);
  d.piece(m.signal, [new SphereGeometry(0.24, 16, 12).translate(11.15, 10.55, -6.1)], 0.85);
  d.piece(m.card, [rod(0.28, 2.6, -4.6, 5.1, -0.8), ...lattice([-4.6, 7.6, -0.8], [-10, 10.4, 0.6], 0.5, 0.2, 9, 0.045), bar([-9.9, 10.3, 0.6], [-9.9, 6, 0.6], 0.03)], 0.7);
  d.piece(m.card, [rod(2.3, 0.16, -5.2, 8.6, 3.4, 2.3, 40), ...lattice([-3.6, 6.94, 2.4], [-4.8, 8.6, 3.2], 0.5, 1.4, 3, 0.05)], 0.6);
  d.piece(m.dark, [box(0.16, 0.03, 1.5, -5.75, 8.76, 3.4), box(0.16, 0.03, 1.5, -4.65, 8.76, 3.4), box(1.1, 0.03, 0.16, -5.2, 8.76, 3.4)], 0.7);
  // A supply boat keeps circling back.
  const hull = new Shape([new Vector2(-1.6, -0.5), new Vector2(1, -0.5), new Vector2(1.9, 0), new Vector2(1, 0.5), new Vector2(-1.6, 0.5)]);
  const boat = d.add(new Mesh(merged([sheet(hull, 0.42, 0.14), box(0.8, 0.6, 0.7, -0.9, 0.56, 0), box(0.5, 0.3, 0.5, -0.9, 1.16, 0), box(1.2, 0.2, 0.7, 0.2, 0.56, 0)]), m.card), 0.75);
  boat.castShadow = true;
  boat.position.set(6.8, 0.06, 7);
  d.move = time => { boat.position.y = 0.06 + Math.sin(time * 0.9) * 0.05; boat.rotation.set(Math.sin(time * 0.7) * 0.03, 0.35, 0); };
  d.piece(m.card, [...person(-0.6, 0.6, 6.94), ...person(1.6, 3.6, 5.1), ...person(-1.2, -3.4, 5.1)], 0.8);
  return d;
}

function board(m: Materials, x0: number, x1: number, z0: number, z1: number) {
  const g = new Group();
  g.name = 'board';
  const [w, dp, x, z] = [x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2];
  const top = new Mesh(new BoxGeometry(w, 0.3, dp).translate(x, -0.15, z), m.board);
  const under = new Mesh(new BoxGeometry(w, 1.8, dp).translate(x, -1.2, z), m.ply);
  top.receiveShadow = under.receiveShadow = under.castShadow = true;
  g.add(top, under);
  return g;
}

export function boards(m: Materials) {
  const g = new Group();
  const lay = (x0: number, x1: number, z0: number, z1: number) => g.add(board(m, x0, x1, z0, z1));
  lay(-40, 34.5, -21, 15);
  lay(45.5, 104, -21, 15);
  lay(-40, 132, -66, -30);
  return g;
}

// ── Three small studies for the page on how I work, each on its own board ───

function study(m: Materials, x: number) {
  const d = new District(m, x, 70);
  d.group.add(board(m, -13, 13, -10, 10));
  return d;
}

/** Everything is connected to everything, and the square is somewhere inside. */
export function theTangle(m: Materials) {
  const d = study(m, 0);
  const r = sequence(2027);
  const at: V3[] = [[-7.4, 1.6, -3], [-3.4, 3, -4.6], [2.4, 2.2, -5], [7.2, 3.4, -2.8], [7.6, 1.4, 3], [3, 1.8, 5], [-2.6, 1.3, 5.2], [-7.6, 2.6, 2.6]];
  d.piece(m.card, at.map(([x, h, z]) => box(2.3, h, 2.1, x, 0, z, (r() - 0.5) * 0.5)), 0);
  const lines: { grey: BufferGeometry[]; card: BufferGeometry[] } = { grey: [], card: [] };
  for (let i = 0; i < at.length; i++) {
    for (let j = i + 1; j < at.length; j++) {
      if (r() < 0.2) continue;
      const [a, b] = [at[i], at[j]];
      const o = () => (r() - 0.5) * 1.3;
      const [p, q] = [[a[0] + o(), a[2] + o()], [b[0] + o(), b[2] + o()]];
      const top = 3.6 + r() * 3.2;
      lines[r() < 0.5 ? 'grey' : 'card'].push(pipe([[p[0], a[1], p[1]], [p[0], top, p[1]], [(p[0] + q[0]) / 2 + o() * 2, top + o(), (p[1] + q[1]) / 2 + o() * 2], [q[0], top - 0.4, q[1]], [q[0], b[1], q[1]]], 0.07 + r() * 0.06));
    }
  }
  d.piece(m.grey, lines.grey, 0.4);
  d.piece(m.card, lines.card, 0.6);
  return d;
}

/** One road, two ways on. Only one of them is held up by something. */
export function theFork(m: Materials) {
  const d = study(m, 40);
  const H = 4;
  const deck = (a: [number, number], b: [number, number], w: number) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dx, dz);
    const turn = -Math.atan2(dz, dx);
    const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const side = (s: number) => box(l, 0.5, 0.08, 0, H, (s * w) / 2).rotateY(turn).translate(x, 0, z);
    return [box(l, 0.3, w, x, H - 0.3, z, turn), side(1), side(-1)];
  };
  const pier = (x: number, z: number) => [...lattice([x, 0, z], [x, H - 0.3, z], 1.5, 1.1, 4, 0.07), box(2, 0.2, 2, x, 0, z)];
  d.piece(m.card, [...pier(-11, 0), ...pier(-6, 0), ...pier(-1, 0)], 0);
  d.piece(m.card, [...deck([-13, 0], [0, 0], 2.4), rod(2, 0.3, 0.2, H - 0.3, 0, 2, 40)], 0.2);
  d.piece(m.card, [...pier(4, -2.9), ...pier(8, -5.8), ...pier(11.6, -8.4)], 0.35);
  d.piece(m.card, deck([0.4, -0.3], [12.8, -9.3], 2.2), 0.5);
  d.piece(m.card, deck([0.4, 0.3], [7, 4.6], 2.2), 0.6);
  d.piece(m.card, [...person(-4.6, 0.3, H), ...person(-3.8, -0.4, H)], 0.8);
  return d;
}

/** A team at the table, and the thing they are building behind them. */
export function theTeam(m: Materials) {
  const d = study(m, 80);
  d.piece(m.wood, [box(6, 0.16, 3, 0, 1, 1.6), ...[-2.6, 2.6].flatMap(x => [0.5, 2.7].map(z => box(0.16, 1, 0.16, x, 0, z)))], 0);
  d.piece(m.card, [box(2.6, 0.03, 1.8, -1.4, 1.16, 1.6, 0.08), box(2, 0.03, 1.5, 1.4, 1.16, 1.7, -0.12)], 0.2);
  const frame: BufferGeometry[] = [];
  for (let y = 0; y < 4; y++) {
    const n = 5 - y;
    for (let i = 0; i <= n; i++) {
      for (const z of [-7.4, -4]) {
        frame.push(bar([-7.5 + i * 3, y * 2, z], [-7.5 + i * 3, y * 2 + 2, z], 0.18));
        if (i < n) frame.push(bar([-7.5 + i * 3, y * 2 + 2, z], [-4.5 + i * 3, y * 2 + 2, z], 0.18));
      }
      frame.push(bar([-7.5 + i * 3, y * 2 + 2, -7.4], [-7.5 + i * 3, y * 2 + 2, -4], 0.14));
    }
  }
  d.piece(m.card, frame, 0.15);
  d.piece(m.card, [[-6, 0], [-3, 0], [0, 0], [3, 0], [-6, 2], [-3, 2], [-6, 4]].map(([x, y]) => box(2.8, 1.9, 3.2, x, y, -5.7)), 0.45);
  d.piece(m.card, [[-2.6, 3.9], [-1.1, 4], [0.5, 3.9], [2.2, 4], [-3.9, 1.3], [4, 1.9], [-1.8, -0.8], [1.6, -0.9]].flatMap(([x, z]) => person(x, z)), 0.65);
  return d;
}

// ── Work that has a picture in the work history, but no stop on the home page ───

/** The same services, standard for every plant. */
export function thePlants(m: Materials) {
  const d = study(m, 120);
  const plant = (x: number, z: number) => {
    const roof = new Shape([new Vector2(-2, 0), new Vector2(2, 0), new Vector2(2, 1.7), new Vector2(0.67, 2.6), new Vector2(0.67, 1.7), new Vector2(-0.67, 2.6), new Vector2(-0.67, 1.7), new Vector2(-2, 2.6)]);
    return [new ExtrudeGeometry(roof, { depth: 3, bevelEnabled: false }).translate(x, 0, z - 1.5), rod(0.28, 4, x - 1.4, 0, z - 2, 0.22, 24)];
  };
  const places: [number, number][] = [[-6.8, -3], [0, -5.6], [6.8, -3]];
  d.piece(m.card, places.flatMap(([x, z]) => plant(x, z)), 0);
  d.piece(m.dark, places.map(([x, z]) => box(1.5, 1.1, 0.06, x, 0, z + 1.52)), 0.1);
  d.piece(m.grey, [rod(2.4, 0.3, 0, 0, 3.4, 2.4, 64), ...places.map(([x, z]) => bar([x * 0.24, 0.1, 3.4 + (z - 3.4) * 0.24], [x, 0.1, z + 1.6], 0.16))], 0.2);
  d.piece(m.card, [box(1.5, 0.4, 1.5, 0, 0.3, 3.4)], 0.3);
  d.piece(m.signal, places.map(([x, z]) => box(0.6, 0.6, 0.6, x * 0.62, 0.2, 3.4 + (z + 1.6 - 3.4) * 0.62)), 0.5);
  d.piece(m.card, [...person(-3.6, 4.2), ...person(3.9, 3.8)], 0.6);
  return d;
}

/** Pension savings that grow, on services shared by many banks. */
export function thePension(m: Materials) {
  const d = study(m, 160);
  d.piece(m.grey, [box(17, 0.4, 3.4, 0, 0, 1.4)], 0);
  const coins: BufferGeometry[] = [];
  const r = sequence(100);
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 2 + i * 3; k++) coins.push(rod(1.05, 0.26, -7 + i * 2.8 + (r() - 0.5) * 0.12, 0.4 + k * 0.29, 1.4 + (r() - 0.5) * 0.12, 1.05, 40));
  }
  d.piece(m.card, coins, 0.15);
  d.piece(m.grey, [pipe([[-8, 0.5, -3.4], [8, 0.5, -3.4]], 0.22), ...[0, 1, 2, 3, 4, 5].map(i => bar([-7 + i * 2.8, 0.5, -3.4], [-7 + i * 2.8, 0.3, 0], 0.16))], 0.3);
  d.piece(m.card, [0, 1, 2, 3, 4, 5].map(i => box(1.5, 1.2, 1.5, -7 + i * 2.8, 0, -5.2)), 0.35);
  d.piece(m.card, [...person(-6.4, 5), ...person(-5.7, 5.2)], 0.6);
  return d;
}

/** A phone from around 2000, and its simulated twin. */
export function theSimulator(m: Materials) {
  const d = study(m, 200);
  const key = (row: number, col: number) => box(1, 0.5, 0.3, -1.25 + col * 1.25, 1.1 + row * 0.85, 0.75);
  const keys = [0, 1, 2, 3].flatMap(row => [0, 1, 2].map(col => key(row, col)));
  const body = () => [box(4.6, 9.4, 1.4, 0, 0.2, 0), rod(0.28, 2, 1.7, 9.5, 0, 0.22, 20)];
  const put = (g: BufferGeometry[], x: number, turn: number) => g.map(p => p.rotateY(turn).translate(x, 0, 0));
  d.piece(m.grey, [box(15, 0.2, 5, 0, 0, 0)], 0);
  d.piece(m.card, put([...body(), ...keys], -3.7, 0.18), 0.05);
  d.piece(m.dark, put([box(3.6, 3, 0.1, 0, 5.4, 0.72)], -3.7, 0.18), 0.2);
  d.piece(m.signal, put([box(2.4, 0.24, 0.06, -0.4, 7.4, 0.8), box(1.8, 0.24, 0.06, -0.7, 6.8, 0.8), box(2.8, 0.24, 0.06, -0.2, 6.2, 0.8)], -3.7, 0.18), 0.3);
  d.glass(put([...body(), box(3.6, 3, 0.1, 0, 5.4, 0.76), ...[0, 1, 2, 3].flatMap(row => [0, 1, 2].map(col => key(row, col)))], 3.7, -0.18), 0.35);
  d.piece(m.signal, put([box(2.4, 0.24, 0.06, -0.4, 7.4, 0.84), box(1.8, 0.24, 0.06, -0.7, 6.8, 0.84), box(2.8, 0.24, 0.06, -0.2, 6.2, 0.84)], 3.7, -0.18), 0.5);
  d.piece(m.card, [...person(-7.6, 3.6), ...person(0.2, 3.8)], 0.6);
  return d;
}

/** A bank inside a computer from the year 2000. */
export function theOnlineBank(m: Materials) {
  const d = study(m, 240);
  d.piece(m.card, [
    box(9.6, 1.7, 7, 0, 0, -1.6), rod(1.9, 0.5, 0, 1.7, -1.6, 1.5, 40),
    box(8.8, 0.7, 1.2, 0, 2.2, 1), box(8.8, 0.7, 1.2, 0, 8.3, 1), box(0.7, 6.8, 1.2, -4.05, 2.2, 1), box(0.7, 6.8, 1.2, 4.05, 2.2, 1),
    box(8.2, 6.2, 1.6, 0, 2.5, -0.3), box(6.4, 5, 2.6, 0, 3, -2.2),
  ], 0);
  d.piece(m.dark, [box(7.5, 5.5, 0.1, 0, 2.85, 0.6), box(3, 0.16, 0.06, 2.6, 0.9, 1.94)], 0.15);
  const bank: BufferGeometry[] = [box(5.6, 0.24, 0.5, 0, 3.3, 0.9), box(5.2, 0.24, 0.5, 0, 3.54, 0.88), box(5.2, 0.3, 0.5, 0, 5.8, 0.88)];
  for (let i = 0; i < 6; i++) bank.push(rod(0.2, 2.04, -2.2 + i * 0.88, 3.78, 0.9, 0.17, 20));
  bank.push(new ExtrudeGeometry(new Shape([new Vector2(-2.8, 0), new Vector2(2.8, 0), new Vector2(0, 1.2)]), { depth: 0.5, bevelEnabled: false }).translate(0, 6.1, 0.63));
  d.piece(m.signal, bank, 0.4);
  const keys: BufferGeometry[] = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 13; col++) keys.push(box(0.5, 0.18, 0.46, -3.6 + col * 0.6, 0.42, 3.9 + row * 0.56));
  d.piece(m.grey, [box(8.4, 0.42, 2.8, 0, 0, 4.74), box(0.9, 0.4, 1.3, 5.9, 0, 4.8)], 0.3);
  d.piece(m.card, keys, 0.45);
  d.piece(m.card, [...person(-7, 3), ...person(-6.3, 3.3)], 0.6);
  return d;
}
