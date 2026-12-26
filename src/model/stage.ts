// Camera, light, and the journey. Each .beat on the home page is one stop, in the order below;
// the glowing square leads, the camera follows, and each district builds itself on arrival.
import {
  AdditiveBlending, BoxGeometry, CatmullRomCurve3, Color, DataTexture, DataUtils, DepthTexture, DirectionalLight, Fog, HalfFloatType, HemisphereLight, InstancedMesh, LinearFilter,
  Matrix4, Mesh, MeshBasicMaterial, CustomToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, PointLight, RGBAFormat, Scene, ShaderChunk, Sprite,
  SpriteMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Material,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  boards, monument, theBanks, theCourt, theCrossing, theFactory, theFork, theInsurer, theLine, theNetwork, theOnlineBank,
  thePension, thePlants, thePlatform, theRegisters, theSimulator, theTangle, theTeam, theWorld,
} from './districts';
import { clamp, GLOW, materials, type District, type Materials, type V3 } from './kit';

const NIGHT = 0x0d0e14;
const REST_AFTER = 15_000; // milliseconds

// Leaves dark tones alone, so the model's night is the page's night, and rolls bright ones off softly.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  /vec3 CustomToneMapping\([^}]*\}/,
  `vec3 CustomToneMapping( vec3 color ) {
    vec3 c = color * toneMappingExposure;
    vec3 over = max( c - 0.55, 0.0 );
    return min( c, 0.55 ) + 0.45 * over / ( over + 0.45 );
  }`,
);

interface Stop { build?: (m: Materials) => District; cam: V3; look: V3; square: V3; far: number }
const stops: Stop[] = [
  { build: monument, cam: [5.6, 3.6, 19.5], look: [0.4, 3.3, 0], square: [0, 3.12, 0], far: 62 },
  { build: theLine, cam: [32, 6.6, 15.5], look: [20.4, 2.4, -0.4], square: [23, 6.6, -2.6], far: 66 },
  { build: theCrossing, cam: [52, 9.4, 21.5], look: [40.6, 1.6, 0], square: [40, 7, 0], far: 70 },
  { build: theFactory, cam: [71.5, 16, 24], look: [56.6, 1.6, 0], square: [56, 1.95, 0], far: 74 },
  { build: theWorld, cam: [93, 12.5, 29], look: [79.6, 7.6, 0], square: [79, 15.4, 0], far: 74 },
  { build: theRegisters, cam: [125, 15, -23], look: [113.6, 1.2, -48], square: [113, 7.6, -48], far: 80 },
  { build: theCourt, cam: [97.5, 11.5, -20], look: [86.4, 2.8, -49.6], square: [86, 10.6, -52], far: 80 },
  { build: theInsurer, cam: [75, 14, -15], look: [59.4, 6.6, -48], square: [59, 10.6, -44], far: 80 },
  { build: theBanks, cam: [49, 21, -16], look: [31.6, 0.4, -48], square: [31, 6.4, -48], far: 96 },
  { build: theNetwork, cam: [20, 11.5, -14], look: [3.4, 5.9, -48], square: [6, 4.4, -39.8], far: 78 },
  { build: thePlatform, cam: [-9, 12, -23], look: [-23.4, 6, -48], square: [-29.2, 11.6, -44.6], far: 78 },
  { cam: [190, 122, 112], look: [73, -8, -24], square: [40, 9, 0], far: 620 },
];

// Other pages show one view, named by data-view.
const views: Record<string, Stop> = {
  mark: stops[0], line: stops[1], crossing: stops[2], factory: stops[3], world: stops[4], registers: stops[5], court: stops[6],
  insurer: stops[7], banks: stops[8], network: stops[9], platform: stops[10], overview: stops[11],
  tangle: { build: theTangle, cam: [9, 11, 91], look: [0.4, 2.2, 70], square: [0, 1.6, 70.2], far: 56 },
  fork: { build: theFork, cam: [33, 14, 91], look: [40.6, 2.6, 69.4], square: [40.2, 5.3, 70], far: 58 },
  team: { build: theTeam, cam: [89, 8, 90], look: [80, 2.4, 69.4], square: [80, 2.5, 71.6], far: 56 },
  // Only in the work history.
  plants: { build: thePlants, cam: [129, 12, 91], look: [120, 1.6, 69], square: [120, 1.6, 73.4], far: 62 },
  pension: { build: thePension, cam: [170, 11, 91], look: [160, 2.6, 70], square: [154, 6.4, 71.4], far: 62 },
  simulator: { build: theSimulator, cam: [206, 9, 93], look: [200, 5, 70], square: [200, 12.6, 69], far: 62 },
  onlinebank: { build: theOnlineBank, cam: [249, 10, 92], look: [240, 4, 70], square: [247.4, 7.4, 69], far: 62 },
};
const smooth = (t: number) => t * t * (3 - 2 * t);

const vertex = 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

// A lens focused on the subject, as in a photograph of a small thing.
const focus = {
  uniforms: { tDiffuse: { value: null }, reach: { value: new Vector2() }, middle: { value: 0.5 } },
  vertexShader: vertex,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 reach; uniform float middle; varying vec2 at;
    void main() {
      float soft = smoothstep(0.2, 0.62, abs(at.y - middle));
      vec4 sum = texture2D(tDiffuse, at) * 0.16;
      for (int i = 1; i <= 6; i++) {
        float w = 0.14 * (1.0 - float(i) / 7.5) * 0.916;
        sum += (texture2D(tDiffuse, at + reach * float(i) * soft) + texture2D(tDiffuse, at - reach * float(i) * soft)) * w;
      }
      float total = 0.16;
      for (int i = 1; i <= 6; i++) total += 2.0 * 0.14 * (1.0 - float(i) / 7.5) * 0.916;
      // A grain too fine to see, so dark gradients do not band.
      float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      gl_FragColor = sum / total + grain * 0.0012;
    }`,
};

// Contact shadows: how much of the sky above each point is blocked by what stands near it. The first
// pass leaves the answer in alpha, the second smooths it over 4 × 4 pixels and darkens the picture.
const occlusion = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, unproject: { value: new Matrix4() }, size: { value: new Vector2() }, zoom: { value: 1 } },
  vertexShader: vertex,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform mat4 unproject; uniform vec2 size; uniform float zoom; varying vec2 at;
    vec3 place(vec2 p) {
      vec4 v = unproject * vec4(vec3(p, texture2D(tDepth, p).x) * 2.0 - 1.0, 1.0);
      return v.xyz / v.w;
    }
    void main() {
      vec4 color = texture2D(tDiffuse, at);
      vec3 p = place(at);
      vec2 px = 1.0 / size;
      vec3 r = place(at + vec2(px.x, 0.0)) - p, l = p - place(at - vec2(px.x, 0.0));
      vec3 u = place(at + vec2(0.0, px.y)) - p, d = p - place(at - vec2(0.0, px.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
      vec2 cell = mod(gl_FragCoord.xy, 4.0);
      float turn = (floor(cell.x) * 4.0 + floor(cell.y)) / 16.0 * 6.2832;
      float shade = 0.0;
      for (int ring = 0; ring < 2; ring++) {
        float radius = ring == 0 ? 0.5 : 1.7;
        float wide = min(radius * zoom / -p.z, 0.12);
        for (int i = 0; i < 6; i++) {
          float f = (float(i) + 0.5) / 6.0;
          float a = float(i) * 2.4 + turn;
          vec3 v = place(at + vec2(cos(a) * size.y / size.x, sin(a)) * wide * sqrt(f)) - p;
          float far = length(v);
          shade += max(0.0, dot(n, v) / (far + 0.001) - 0.12) * smoothstep(radius * 2.0, radius * 0.4, far);
        }
      }
      gl_FragColor = vec4(color.rgb, clamp(1.0 - shade / 12.0 * 2.3, 0.0, 1.0));
    }`,
};
const darken = {
  uniforms: { tDiffuse: { value: null }, size: { value: new Vector2() } },
  vertexShader: vertex,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 size; varying vec2 at;
    void main() {
      float open = 0.0;
      for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) open += texture2D(tDiffuse, at + (vec2(x, y) - 1.5) / size).a;
      open /= 16.0;
      // Shadowed corners keep a little of the blue.
      gl_FragColor = vec4(texture2D(tDiffuse, at).rgb * mix(vec3(0.05, 0.06, 0.16), vec3(1.0), open), 1.0);
    }`,
};

/** In half floats: eight bits would show rings in a glow this faint. */
function haloTexture() {
  const n = 128;
  const data = new Uint16Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) - n / 2 + 0.5, Math.floor(i / n) - n / 2 + 0.5) / (n / 2);
    const k = 0.62 * Math.max(0, 1 - r) ** 2.6;
    [0.16 * k, 0.153 * k, k, 1].forEach((v, c) => { data[i * 4 + c] = DataUtils.toHalfFloat(v); });
  }
  const texture = new DataTexture(data, n, n, RGBAFormat, HalfFloatType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Starts the model in `root` and returns the function that stops it. With data-view the root shows that
 * one view; without it, the whole journey, led by the .beat elements.
 */
export function mountModel(root: HTMLElement): () => void {
  const canvas = root.querySelector('canvas')!;
  const beats = [...root.querySelectorAll<HTMLElement>('.beat')];
  const rail = [...root.querySelectorAll<HTMLAnchorElement>('.rail a')];
  const pins = [...root.querySelectorAll<HTMLElement>('.pins a')].map(el => ({ el, stop: stops[Number(el.dataset.stop)] }));
  const name = root.dataset.view;
  if (name && !views[name]) throw new Error(`the model has no view called ${name}`);
  if (!name && beats.length !== stops.length) throw new Error(`the page has ${beats.length} beats, the model ${stops.length} stops`);
  // A single view opens from a little further back and to the side.
  const view = name ? views[name] : undefined;
  const route = view
    ? [{ ...view, build: undefined, cam: view.cam.map((v, i) => view.look[i] + (v - view.look[i]) * [0.75, 1.5, 1.3][i]) as V3 }, view]
    : stops;
  const last = route.length - 1;
  // For pictures on cards (scripts/gen-stills.mjs): the subject in the middle with nothing cut off, and no room for text.
  const framed = Number(root.dataset.framed ?? 0);
  let back = 1;

  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' });
  renderer.toneMapping = CustomToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.background = new Color(NIGHT);
  const fog = (scene.fog = new Fog(NIGHT, 20, 60));
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;
  pmrem.dispose();

  const m = materials();
  const standing = (name === 'overview' ? stops.map(s => ({ s, stop: 1 })) : route.map((s, stop) => ({ s, stop })))
    .flatMap(({ s, stop }) => (s.build ? [{ d: s.build(m), stop }] : []));
  scene.add(boards(m), ...standing.map(({ d }) => d.group));

  scene.add(new HemisphereLight(0x9fa8ea, 0x1a1c30, 0.75));
  const key = new DirectionalLight(0xfff1df, 4.3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 2.5;
  key.shadow.autoUpdate = false;
  scene.add(key, key.target);

  // Drawn after its halo, so the halo never washes over it.
  const face = (color: number) => new MeshBasicMaterial({ color, toneMapped: false, fog: false, transparent: true });
  const [side, top, front] = [face(0x7370f5), face(0xb3b1ff), face(GLOW)];
  const square = new Mesh(new BoxGeometry(1.5, 1.5, 1.5), [side, side, top, side, front, front]);
  square.renderOrder = 2;
  const halo = new Sprite(new SpriteMaterial({ map: haloTexture(), blending: AdditiveBlending, depthWrite: false, fog: false }));
  halo.scale.setScalar(9);
  halo.renderOrder = 1;
  square.add(new PointLight(0x5f5bff, 80, 22, 1.8), halo);
  scene.add(square);

  const camera = new PerspectiveCamera(34, 1, 1, 700);
  const path = (k: 'cam' | 'look' | 'square') => new CatmullRomCurve3(route.map(s => new Vector3(...s[k])), false, 'centripetal');
  const paths = { cam: path('cam'), look: path('look'), square: path('square') };

  // Contact shadows and lens focus, for machines that can carry them.
  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
  target.depthTexture = new DepthTexture(1, 1);
  const composer = new EffectComposer(renderer, target);
  const contact = new ShaderPass(occlusion);
  const plain = contact.render.bind(contact);
  contact.render = (...args: Parameters<typeof plain>) => {
    contact.uniforms.tDepth.value = args[2].depthTexture;
    contact.uniforms.unproject.value.copy(camera.projectionMatrixInverse);
    contact.uniforms.zoom.value = camera.projectionMatrix.elements[5] / 2;
    plain(...args);
  };
  const smoothing = new ShaderPass(darken);
  const across = new ShaderPass(focus);
  const down = new ShaderPass(focus);
  for (const pass of [new RenderPass(scene, camera), contact, smoothing, across, down, new OutputPass()]) composer.addPass(pass);

  let wide = true;
  let fine = true; // contact shadows and focus
  let sharp = 1.5; // highest pixel ratio
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
    wide = w > 1200;
    const ratio = Math.min(devicePixelRatio, wide ? sharp : 1.5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio);
    composer.setSize(w, h);
    for (const pass of [contact, smoothing]) pass.uniforms.size.value.set(w * ratio, h * ratio);
    across.uniforms.reach.value.set(1.5 / w, 0);
    down.uniforms.reach.value.set(0, 1.5 / h);
    camera.aspect = w / h;
    camera.fov = wide ? 34 : 50;
    // The text has the left side on wide screens and the lower part on narrow ones.
    camera.setViewOffset(w, h, wide ? -w * 0.2 : 0, wide ? 0 : h * 0.29, w, h);
  };

  // Which beat is being read, as a fraction: 1.5 is halfway from 1 to 2. Text is read at the middle
  // of a wide window and at the bottom of a narrow one.
  const position = () => {
    if (view) return 1;
    const line = wide ? innerHeight / 2 : innerHeight;
    const marks = beats.map(b => { const r = b.getBoundingClientRect(); return wide ? r.top + r.height / 2 : r.bottom; });
    if (marks[0] >= line) return 0;
    for (let i = 0; i < last; i++) {
      if (marks[i + 1] >= line) return i + (line - marks[i]) / (marks[i + 1] - marks[i]);
    }
    return last;
  };
  // Rest at each stop, travel between them. The square sets off first and the camera follows.
  const eased = (at: number, start: number, end: number) => {
    const i = Math.floor(at);
    return i + smooth(clamp((at - i - start) / (end - start)));
  };

  const pointer = new Vector2();
  const sway = new Vector2();
  const onPointer = (e: PointerEvent) => { pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); wake(); };

  /** Centres everything standing in the picture and returns how much of it that fills. */
  const frame3x2 = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    camera.clearViewOffset();
    camera.updateMatrixWorld();
    const [low, high] = [new Vector2(9, 9), new Vector2(-9, -9)];
    const corner = new Vector3();
    for (const { d } of standing) {
      d.group.updateMatrixWorld();
      d.group.traverse(o => {
        if (!(o instanceof Mesh) || !o.visible || o.parent?.name === 'board' || (o.material as Material).transparent) return;
        const instanced = o instanceof InstancedMesh;
        if (instanced) o.computeBoundingBox();
        else o.geometry.computeBoundingBox();
        const { min, max } = (instanced ? o.boundingBox : o.geometry.boundingBox)!;
        for (let i = 0; i < 8; i++) {
          corner.set(i & 1 ? min.x : max.x, i & 2 ? min.y : max.y, i & 4 ? min.z : max.z).applyMatrix4(o.matrixWorld).project(camera);
          low.min(corner as unknown as Vector2);
          high.max(corner as unknown as Vector2);
        }
      });
    }
    camera.setViewOffset(w, h, ((low.x + high.x) / 4) * w, (-(low.y + high.y) / 4) * h, w, h);
    return Math.max((high.x - low.x) / 2, (high.y - low.y) / 2);
  };

  let at = view ? 0 : position();
  let visible = true;
  let frame = 0;
  let previous = performance.now();
  const began = previous;
  let time = 0;
  let drawn = 0;
  let touched = began;
  // The model runs for a while after the reader last did something, then comes to rest and draws nothing.
  const wake = () => {
    touched = performance.now();
    if (visible && !frame) { previous = touched; frame = requestAnimationFrame(draw); }
  };
  const look = new Vector3();
  const spot = new Vector3();
  let current = -1;

  // If frames come slowly, give up the finest effects first and then some sharpness.
  let slow = 0;
  let counted = 0;
  const pace = (ms: number) => {
    if (ms > 90) return; // a pause, not a slow frame
    slow += ms;
    if (++counted < 45) return;
    if (slow / counted > 24) {
      if (fine) fine = false;
      else if (sharp > 1) { sharp = 1; resize(); }
    }
    slow = counted = 0;
  };

  const draw = (now: number) => {
    frame = visible ? requestAnimationFrame(draw) : 0;
    // 60 pictures a second while travelling, 30 while standing at a stop.
    const travelling = at !== position() || sway.distanceTo(pointer) > 0.01;
    if (now - previous < (travelling ? 1000 / 60 : 1000 / 30) - 3 && now !== began) return;
    if (travelling) pace(now - previous);
    const awake = 1 - clamp((now - touched - REST_AFTER) / 2500);
    if (!awake && !travelling) { cancelAnimationFrame(frame); frame = 0; }
    const dt = Math.min(0.1, Math.max(0, now - previous) / 1000); // the first frame can be stamped before the start
    previous = now;
    time += dt * smooth(awake);
    key.shadow.needsUpdate = drawn++ % 2 === 0;
    const target = position();
    at += (target - at) * (1 - Math.exp(-dt * (view ? 1.8 : 6)));
    if (Math.abs(target - at) < 0.0005) at = target;
    sway.lerp(pointer, Math.min(1, dt * 2.5));

    const c = eased(at, 0.12, 0.88);
    paths.cam.getPoint(clamp(c / last), camera.position);
    paths.look.getPoint(clamp(c / last), look);
    // Step back when there is less width for the model.
    camera.position.lerp(look, wide ? Math.min(0, 1 - (1.6 / camera.aspect) ** 1.4) : -0.4);
    if (framed) camera.position.lerp(look, 1 - back);
    const distance = camera.position.distanceTo(look);
    camera.position.x += sway.x * distance * 0.09;
    camera.position.y -= sway.y * distance * 0.05;
    camera.lookAt(look);
    // Below zero, a fixed distance, for a subject that may run out of the picture.
    if (framed > 0 && at > 0.95) back = Math.min(3, Math.max(0.6, back * (1 + (frame3x2() / framed - 1) * 0.2)));
    else if (framed) { back = -framed; camera.clearViewOffset(); }
    // The finished model stands lower on a narrow screen, to leave room for its labels.
    if (!wide && !view) camera.setViewOffset(canvas.clientWidth, canvas.clientHeight, 0, canvas.clientHeight * (0.29 - 0.12 * Math.max(0, c - last + 1)), canvas.clientWidth, canvas.clientHeight);

    paths.square.getPoint(clamp(eased(at, 0.04, 0.76) / last), square.position);
    square.position.y += Math.sin(time * 1.1) * 0.08;
    square.scale.setScalar(name === 'overview' ? 2.4 : view ? 1 : 1 + Math.max(0, c - last + 1) * 1.4);

    const i = Math.min(last - 1, Math.floor(c));
    fog.far = (route[i].far + (route[i + 1].far - route[i].far) * (c - i)) * Math.max(1, back) + (wide ? 0 : distance * 0.4);
    fog.near = fog.far * 0.42;

    standing.forEach(({ d, stop: k }) => {
      d.build(k ? clamp((at - k + 0.8) / 0.85) : 1);
      // What the night hides need not be drawn.
      if (d.group.visible) d.group.visible = Math.hypot(d.group.position.x - camera.position.x, d.group.position.z - camera.position.z) < fog.far + 16;
      if (d.group.visible && (Math.abs(at - k) < 1.6 || name === 'overview' || at > last - 1)) d.move?.(time);
    });

    // The sun follows the camera's subject, so shadows stay sharp wherever the reader is.
    const reach = Math.max(18, distance * 0.6);
    const s = key.shadow.camera;
    if (Math.abs(s.right - reach) > 0.5) {
      s.left = s.bottom = -reach; s.right = s.top = reach; s.near = 1; s.far = 60 + reach * 3;
      key.shadow.normalBias = reach * 0.003;
      s.updateProjectionMatrix();
    }
    const k = Math.max(1, reach / 28);
    key.target.position.copy(look);
    key.position.set(look.x - 24 * k, look.y + 32 * k, look.z + 17 * k);

    if (fine && wide) composer.render();
    else renderer.render(scene, camera);

    // Labels over the finished model, and the place on the rail.
    const labels = clamp((at - last + 0.25) * 5);
    root.style.setProperty('--labels', labels.toFixed(2));
    root.classList.toggle('labelled', labels > 0.5);
    if (labels > 0) {
      const { clientWidth: w, clientHeight: h } = canvas;
      for (const { el, stop } of pins) {
        spot.set(stop.look[0], stop.look[2] < -20 ? 13 : 10, stop.look[2]).project(camera);
        // Kept inside the window, where a narrow one would cut them off.
        const half = el.offsetWidth / 2 + 6;
        const x = Math.min(w - half, Math.max(half, ((spot.x + 1) / 2) * w));
        el.style.transform = `translate(${x}px, ${((1 - spot.y) / 2) * h}px) translate(-50%, -100%)`;
      }
    }
    const near = Math.round(at);
    if (near !== current) {
      current = near;
      root.classList.toggle('start', near === 0);
      let active: HTMLAnchorElement | undefined;
      for (const a of rail) if (near < last && Number(a.dataset.stop) <= near) active = a;
      for (const a of rail) a.classList.toggle('now', a === active);
    }
  };

  const watcher = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
  });
  resize();
  draw(began);
  root.classList.add('live');
  watcher.observe(root);
  const onResize = () => { resize(); wake(); };
  addEventListener('resize', onResize);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', onPointer, { passive: true });

  return () => {
    visible = false;
    cancelAnimationFrame(frame);
    watcher.disconnect();
    removeEventListener('resize', onResize);
    removeEventListener('scroll', wake);
    removeEventListener('pointermove', onPointer);
    scene.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); });
    composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // browsers allow only a few at a time
  };
}
