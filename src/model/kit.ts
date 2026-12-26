// The model maker's kit: materials, small shapes, and the District that builds itself.
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, EdgesGeometry,
  ExtrudeGeometry, Group, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Path, Quaternion, RepeatWrapping, Shape, SphereGeometry,
  SRGBColorSpace, TubeGeometry, Vector2, Vector3, type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const GLOW = 0x8b89ff;
export type V3 = [number, number, number];
export const clamp = (t: number) => Math.min(1, Math.max(0, t));

/** A fixed sequence, so the model is the same on every visit. */
export function sequence(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// ── Materials ───────────────────────────────────────────────────────────────

function drawn(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export function materials() {
  const r = sequence(7);
  const grain = drawn(256, 256, g => {
    const image = g.createImageData(256, 256);
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 150 + r() * 105;
      image.data[i + 3] = 255;
    }
    g.putImageData(image, 0, 0);
  });
  grain.repeat.set(2, 2);
  const ribs = drawn(64, 8, g => {
    for (let x = 0; x < 64; x++) {
      g.fillStyle = x % 8 < 4 ? '#fff' : '#555';
      g.fillRect(x, 0, 1, 8);
    }
  });
  ribs.repeat.set(2, 1);
  // The laminated edge of birch plywood.
  const ply = drawn(8, 64, g => {
    ['#c8a87c', '#8d6b45', '#d4b58a', '#9a764e', '#cbab80', '#85643f', '#d2b388', '#94714a'].forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(0, i * 8, 8, 8);
    });
  });
  ply.colorSpace = SRGBColorSpace;
  return {
    card: new MeshStandardMaterial({ color: 0xf4f3f1, roughness: 0.9, bumpMap: grain, bumpScale: 0.35 }),
    grey: new MeshStandardMaterial({ color: 0xa9adba, roughness: 0.9, bumpMap: grain, bumpScale: 0.35 }),
    dark: new MeshStandardMaterial({ color: 0x3b4058, roughness: 0.75 }),
    ribbed: new MeshStandardMaterial({ color: 0xeeedec, roughness: 0.85, bumpMap: ribs, bumpScale: 2.2 }),
    wood: new MeshStandardMaterial({ color: 0xc9a67a, roughness: 0.8, bumpMap: grain, bumpScale: 0.3 }),
    ply: new MeshStandardMaterial({ map: ply, roughness: 0.85 }),
    board: new MeshStandardMaterial({ color: 0x1a2042, roughness: 0.95, bumpMap: grain, bumpScale: 0.25 }),
    water: new MeshPhysicalMaterial({ color: 0x161a5c, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12 }),
    acrylic: new MeshPhysicalMaterial({ color: 0xb9bcff, roughness: 0.08, transparent: true, opacity: 0.2, depthWrite: false, clearcoat: 1 }),
    edge: new LineBasicMaterial({ color: 0xc9c8ff, transparent: true, opacity: 0.55, depthWrite: false }),
    signal: new MeshBasicMaterial({ color: new Color(GLOW).multiplyScalar(1.25) }),
    signalLine: new LineBasicMaterial({ depthWrite: false, color: new Color(GLOW).multiplyScalar(1.3) }),
  };
}
export type Materials = ReturnType<typeof materials>;

// ── Shapes. All stand on y, the given height being their underside. ─────────

export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0, turn = 0): BufferGeometry {
  const small = Math.min(w, h, d);
  const g = small > 0.3 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(0.045, small / 6)) : new BoxGeometry(w, h, d);
  if (turn) g.rotateY(turn);
  return g.translate(x, y + h / 2, z);
}

export function rod(r: number, h: number, x = 0, y = 0, z = 0, top = r, sides = 16): BufferGeometry {
  return new CylinderGeometry(top, r, h, sides).translate(x, y + h / 2, z);
}

/** A thin square bar from a to b. */
export function bar(a: V3, b: V3, t = 0.08): BufferGeometry {
  const from = new Vector3(...a);
  const to = new Vector3(...b);
  const along = to.clone().sub(from);
  const g = new BoxGeometry(t, along.length(), t);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()));
  const mid = from.add(to).multiplyScalar(0.5);
  return g.translate(mid.x, mid.y, mid.z);
}

export function pipe(points: V3[], r = 0.1): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, 'catmullrom', 0.05), points.length * 14, r, 10);
}

/** A braced square mast from a to b, w0 wide at a and w1 at b, in n bays. */
export function lattice(a: V3, b: V3, w0: number, w1: number, n: number, t = 0.07): BufferGeometry[] {
  const from = new Vector3(...a);
  const along = new Vector3(...b).sub(from);
  const length = along.length();
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize());
  const corner = (i: number, k: number): V3 => {
    const w = (w0 + (w1 - w0) * (i / n)) / 2;
    const [sx, sz] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][k % 4];
    const p = new Vector3(sx * w, (length * i) / n, sz * w).applyQuaternion(turn).add(from);
    return [p.x, p.y, p.z];
  };
  const out: BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) out.push(bar(corner(0, k), corner(n, k), t * 1.5));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) {
      out.push(bar(corner(i + 1, k), corner(i + 1, k + 1), t));
      out.push((i + k) % 2 ? bar(corner(i, k), corner(i + 1, k + 1), t) : bar(corner(i, k + 1), corner(i + 1, k), t));
    }
  }
  return out;
}

/** A rounded, irregular outline, as cut from a sheet. */
export function outline(rx: number, rz: number, bumps: number, depth: number, phase = 0, x = 0, z = 0): Shape {
  const s = new Shape();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const k = 1 + depth * Math.sin(bumps * a + phase) + depth * 0.6 * Math.sin((bumps - 1) * a + phase * 2.3);
    const px = x + Math.cos(a) * rx * k;
    const py = -z + Math.sin(a) * rz * k;
    if (i) s.lineTo(px, py);
    else s.moveTo(px, py);
  }
  return s;
}

/** A sheet of the given outline lying at height y. */
export function sheet(shape: Shape, thickness: number, y: number): BufferGeometry {
  return new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0);
}

/** A wall of w × h with nx × ny window openings, standing at the origin and facing z. */
export function facade(w: number, h: number, nx: number, ny: number, t = 0.14): BufferGeometry {
  const s = new Shape([new Vector2(-w / 2, 0), new Vector2(w / 2, 0), new Vector2(w / 2, h), new Vector2(-w / 2, h)]);
  const cw = w / nx;
  const ch = h / ny;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const x0 = -w / 2 + cw * (i + 0.2);
      const x1 = -w / 2 + cw * (i + 0.8);
      const y0 = ch * (j + 0.24);
      const y1 = ch * (j + 0.82);
      s.holes.push(new Path([new Vector2(x0, y0), new Vector2(x0, y1), new Vector2(x1, y1), new Vector2(x1, y0)]));
    }
  }
  return new ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).translate(0, 0, -t / 2);
}

export function person(x = 0, z = 0, y = 0): BufferGeometry[] {
  return [
    rod(0.09, 0.72, x - 0.11, y, z, 0.1, 10),
    rod(0.09, 0.72, x + 0.11, y, z, 0.1, 10),
    new CapsuleGeometry(0.2, 0.42, 4, 14).scale(1.1, 1, 0.78).translate(x, y + 1.02, z),
    new SphereGeometry(0.15, 16, 12).translate(x, y + 1.6, z),
  ];
}

export function merged(parts: BufferGeometry[]): BufferGeometry {
  const same = parts.map(p => {
    const g = p.index ? p.toNonIndexed() : p;
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    g.clearGroups();
    return g;
  });
  return mergeGeometries(same)!;
}

// ── A district ──────────────────────────────────────────────────────────────

const settle = (t: number) => 1 - (1 - t) ** 4;
const RISE = 0.4;

interface Item { p: V3; s?: V3; turn?: number }

/** One engagement in the model. Its pieces rise from the board in the order they were added. */
export class District {
  readonly group = new Group();
  /** Runs on every frame while the district is standing. */
  move?: (time: number) => void;
  private readonly pieces: { object: Object3D; delay: number }[] = [];
  private readonly swarms: { mesh: InstancedMesh; items: Item[]; delay: number; span: number }[] = [];
  private shown = -1;

  constructor(readonly m: Materials, x: number, z: number) {
    this.group.position.set(x, 0, z);
  }

  add<T extends Object3D>(object: T, delay = 0): T {
    this.pieces.push({ object, delay: delay * (1 - RISE) });
    this.group.add(object);
    return object;
  }

  piece(material: Material, parts: BufferGeometry[], delay = 0) {
    const mesh = new Mesh(merged(parts), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return this.add(mesh, delay);
  }

  /** Acrylic, with the bright edge a cut sheet has. */
  glass(parts: BufferGeometry[], delay = 0) {
    const g = merged(parts);
    const mesh = new Mesh(g, this.m.acrylic);
    const edges = new LineSegments(new EdgesGeometry(g, 35), this.m.edge);
    this.add(mesh, delay);
    this.add(edges, delay);
  }

  /** Many of one shape, landing one after another. */
  swarm(material: Material, shape: BufferGeometry, items: Item[], delay = 0, span = 1 - delay) {
    const mesh = new InstancedMesh(shape, material, items.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    this.swarms.push({ mesh, items, delay: delay * (1 - RISE), span: span * (1 - RISE) });
    return mesh;
  }

  /** 0 is an empty board, 1 is finished. */
  build(t: number) {
    this.group.visible = t > 0;
    if (t === this.shown) return;
    this.shown = t;
    for (const { object, delay } of this.pieces) {
      const e = settle(clamp((t - delay) / RISE));
      object.visible = e > 0.001;
      object.scale.y = Math.max(0.001, e);
    }
    const [m, q, up, p, s] = [new Matrix4(), new Quaternion(), new Vector3(0, 1, 0), new Vector3(), new Vector3()];
    for (const { mesh, items, delay, span } of this.swarms) {
      items.forEach((item, i) => {
        const e = settle(clamp((t - delay - (span * i) / items.length) / RISE));
        const [x, y, z] = item.p;
        const [sx, sy, sz] = item.s ?? [1, 1, 1];
        const k = Math.max(0.0001, Math.min(1, e * 1.6));
        m.compose(p.set(x, y + (1 - e) * 5, z), q.setFromAxisAngle(up, item.turn ?? 0), s.set(sx * k, sy * k, sz * k));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
