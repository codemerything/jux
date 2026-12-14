// Jux phone, realtime. One self-contained function so it can be dropped into the site's React component later:
//   const phone = await createJuxPhone(containerElement, options); ... phone.dispose()
// World axes are Blender's (Z up, studio camera looking along +Y) so every number matches E:\jux-lab\phone\cad\phone_soft.py.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { buildStudioEnv, buildHdriEnv } from './studio-env.js';
import { createLedMatrix } from './led-matrix.js';

const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
const rad = THREE.MathUtils.degToRad;
const TONE = { blender: THREE.CustomToneMapping, agx: THREE.AgXToneMapping, aces: THREE.ACESFilmicToneMapping, neutral: THREE.NeutralToneMapping };
// 'blender' = AgX plus an approximation of Blender's "Medium High Contrast" look (an S-curve about mid grey and a little
// saturation), which is what the stills are graded with. Set once, before any material compiles.
const LOOK = { contrast: 0.42, saturation: 1.10 };
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    color = AgXToneMapping( color );
    vec3 d = pow( max( color, 0.0 ), vec3( 1.0 / 2.2 ) );
    d = mix( d, d * d * ( 3.0 - 2.0 * d ), ${LOOK.contrast.toFixed(3)} );
    float l = dot( d, vec3( 0.2126, 0.7152, 0.0722 ) ); d = mix( vec3( l ), d, ${LOOK.saturation.toFixed(3)} );
    return pow( max( d, 0.0 ), vec3( 2.2 ) );
  }`);
const PHONE_H = 0.153;

export const DEFAULTS = {
  base: import.meta.env.BASE_URL,
  exposure: 0.595,                                // Blender's view exposure of -0.75 stops
  toneMapping: 'blender',                         // blender (AgX + Blender's contrast look) | agx | aces | neutral
  background: '#e2dbd2',                          // the sweep, as it looks in the stills
  lensDome: 0.5,                                  // how domed the lens cover is shaded (0 = flat mirror)
  screenBrightness: 3.2,                          // front screen content, against the room's exposure
  nearField: 1.0,                                 // light falling off across the phone because the softbox is close (0 = flat, as a studio picture alone gives)
  keyShadow: 0.55,                                // how much of the room's light the key softbox's cast shadows take away (0 = no cast shadows)
  ao: 1.0,                                       // how strongly the baked contact shadows show
  // less all-round light and a stronger key than the first pass: flat light is what made every bevel read as a hard line
  env: { source: 'hdri', dimKey: 1.0, glassKey: 0.12, intensity: 1.0, room: 0.38, floor: 1.0, wall: 1.0, key: 10, stripRight: 9, kicker: 6, stripLeft: 4.0, fill: 0.7 },
  // Blender tints light on the way in AND on the way out of the frost; here it is tinted once, so these are Blender's colours squared
  frost: { roughness: 0.24, transmission: 0.86, thickness: 0.0022, ior: 1.58, fade: 0.6, scatter: 0.09, blur: 0.35, orange: [1.0, 0.20, 0.005], cream: [0.775, 0.74, 0.675] },
  internals: 0.5,                                 // the board sits inside the shell, so it gets about half the room's light
  plasticRoughness: 0.64,                         // wider, softer highlights than Blender's 0.46: stands in for its subsurface glow and surface grain
  plasticSheen: 0.45,                             // soft rim light on the plastic (a cheap stand-in for light scattering inside it)
  led: { pattern: 'clock', liveClock: false, intensity: 4.6 },   // the glow round each dot is painted into the texture: no bloom pass
  idle: true,
  pixelRatio: 2,
  // for dropping the phone into a page section instead of its own studio window
  transparent: false,                             // true = no backdrop: the page shows round the phone
  floorShadow: true,                              // the soft shadow on the sweep under the phone
  orbit: true,                                    // drag to orbit the camera, wheel to zoom (false = the page drives the phone with setYaw)
  zoom: 1,                                        // how close the camera sits (1 = the studio framing)
  view: 'hero',                                   // the pose it starts in
  onFrame: null,                                  // called before every frame is drawn
  screenRaw: false,                               // true = screen content keeps its own colours (no film response on the screen glass)
  screenRawGlare: 0.12,                           // with screenRaw: how much of the room still reflects in the screen (a bright room greys the blacks)
  // with screenRaw the glass is satin, not a mirror. Sam (2026-12-13): "there's still a one frame flicker on the screen when it
  // rotates like it's catching a reflected light". Measured with tools/glaretest.mjs: as a mirror (roughness 0.05 + clear coat)
  // the whole screen jumped by 17/255 between neighbouring angles when it passed the key softbox, 0.85 to 0.95 rad into the turn,
  // one or two frames of the flip. Satin spreads that reflection into a slow, even veil.
  screenRawRough: 0.45,
  // lighter running for a busy page or a phone; the defaults are the full-quality studio settings
  shadowSize: 2048,                               // cast shadow map, pixels a side
  shadowEvery: 1,                                 // redraw the cast shadows every Nth frame (above 1 the shadows trail a turning phone: seen as flicker on phones)
  modelSuffix: '',                                // '-lite' loads jux-phone-lite.glb: the armour at half the triangles, for phones (use aoSuffix '_lite' with it)
  aoSuffix: '',                                   // '_1k' loads the 1024 px shadow pictures (a third of the bytes): enough on a phone screen
  castShadows: true,                              // false = no cast shadow pass at all (also drops the light falloff across the phone)
  transmissionScale: 1,                           // resolution of the picture seen through the frost (1 = full)
  // true = the smoked glass over the dot matrix is a plain tinted pane instead of a see-through (transmission) material. The
  // dots are then drawn directly, at full sharpness, whatever transmissionScale is; the pane keeps its tint and its reflection.
  plainSmoke: false,
};

// Blender XYZ eulers (degrees) for the phone, the same poses the still renders use
export const VIEWS = { hero: [80, -15, 33], right: [80, 15, -33], front: [80, -15, 213], profile: [90, 0, 90],
  upright: [90, 0, 180], uprightBack: [90, 0, 0] };            // standing straight, screen or back to the camera: for a page section that turns it itself

function makeMaterials(p, led, internalsMap) {
  const frost = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: p.frost.roughness, transmission: p.frost.transmission, thickness: p.frost.thickness, ior: p.frost.ior,
    clearcoat: 0.15, clearcoatRoughness: 0.28,
  });
  // uTop / uSpan are filled in from the body mesh once it has loaded (its own units, whatever the file uses)
  const fade = { uFade: { value: p.frost.fade }, uOrange: { value: lin(...p.frost.orange) }, uCream: { value: lin(...p.frost.cream) }, uBottom: { value: 0 }, uSpan: { value: 1 }, uScatter: { value: p.frost.scatter }, uBlur: { value: p.frost.blur * 0.001 } };
  frost.onBeforeCompile = (sh) => {                       // orange at the bottom edge fading up into the cream; clarity untouched
    Object.assign(sh.uniforms, fade);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uBottom; uniform float uSpan;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = (uBottom - position.z) / uSpan;');   // the phone's long axis is -Z in the file
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;\nuniform float uFade; uniform vec3 uOrange; uniform vec3 uCream; uniform float uScatter; uniform float uBlur; vec3 juxTint;')
      .replace('#include <color_fragment>', '#include <color_fragment>\njuxTint = mix(uOrange, uCream, smoothstep(0.0, uFade, vUp));\ndiffuseColor.rgb *= juxTint;\n#ifdef USE_AOMAP\n diffuseColor.rgb *= mix( 1.0, texture2D( aoMap, vAoMapUv ).r, 0.75 );\n#endif')
      .replace('#include <transmission_fragment>', THREE.ShaderChunk.transmission_fragment.replace('n, v, material.roughness,', 'n, v, juxBlurRough,').replace('vec4 transmitted =', '// three blurs what is behind by a number of screen pixels, so a small phone on screen looks mushier than a big one.\n // Here the blur is a real size (the plate sits about 2 mm under the frost) turned into pixels for this distance.\n float juxPx = uBlur * projectionMatrix[ 1 ][ 1 ] * transmissionSamplerSize.y * 0.5 / max( vViewPosition.z, 1e-4 );\n float juxBlurRough = clamp( log2( max( juxPx, 1.0 ) ) / log2( transmissionSamplerSize.x ), 0.0, 1.0 );\n vec4 transmitted =') + '\n#ifdef USE_TRANSMISSION\n totalDiffuse += uScatter * sqrt( juxTint ) * ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) / max( material.diffuseColor, vec3( 0.02 ) ) * mix( 1.0, 0.0, smoothstep( 0.0, uFade * 1.3, vUp ) );\n#endif');
  };
  frost.userData.fade = fade; frost.customProgramCacheKey = () => 'jux-frost';
  const plastic = (c, roughness, sheen = 0) => new THREE.MeshPhysicalMaterial({ color: lin(...c), roughness, specularIntensity: 0.7, sheen, sheenRoughness: 0.55, sheenColor: lin(...c).multiplyScalar(1.6) });
  const metal = (c, roughness) => new THREE.MeshStandardMaterial({ color: lin(...c), roughness, metalness: 1 });
  return {
    frost_shell: frost,
    putty_plastic: plastic([0.42, 0.40, 0.36], p.plasticRoughness, p.plasticSheen),
    safety_orange: plastic([0.745, 0.08, 0.011], 0.55, 0.3),
    charcoal_bezel: plastic([0.012, 0.012, 0.013], 0.3),
    black_matte: plastic([0.01, 0.01, 0.01], 0.6),
    webbing: plastic([0.42, 0.028, 0.002], 0.75),
    beadblast_alu: metal([0.47, 0.475, 0.48], 0.5),
    knurl_alu: metal([0.62, 0.64, 0.66], 0.31),
    screw_steel: metal([0.48, 0.49, 0.51], 0.32),
    screen_glass: new THREE.MeshPhysicalMaterial({ color: lin(0.003, 0.003, 0.004), roughness: 0.05, clearcoat: 1 }),
    // glass reflects the softboxes like a mirror; at full strength a softbox turns the whole pane white, so its reflections are held back
    smoked_glass: new THREE.MeshPhysicalMaterial({ color: lin(0.30, 0.29, 0.28), roughness: 0.06, transmission: 1, thickness: 0.0005, ior: 1.52, specularIntensity: 0.3 }),
    // the lens cover: a nearly clear pane that only adds its reflections on top of the lens stack (three's transmission would
    // hide the stack's own shine); a faint coating tint
    lens_glass_clear: new THREE.MeshPhysicalMaterial({ color: lin(0.02, 0.03, 0.03), roughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, ior: 1.6, clearcoat: 1, clearcoatRoughness: 0.03,
      iridescence: 0.6, iridescenceIOR: 1.38, iridescenceThicknessRange: [380, 380] }),
    lens_inner: new THREE.MeshPhysicalMaterial({ color: lin(0.004, 0.006, 0.006), roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 1, iridescenceIOR: 1.38, iridescenceThicknessRange: [600, 600] }),
    flash: new THREE.MeshStandardMaterial({ color: lin(0.80, 0.62, 0.22), roughness: 0.35, emissive: lin(1.0, 0.75, 0.3), emissiveIntensity: 0.25 }),
    flash_lens: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.12, transmission: 1, thickness: 0.0006, ior: 1.5 }),
    led_substrate: new THREE.MeshStandardMaterial({ color: lin(0.012, 0.011, 0.010), roughness: 0.5, emissive: 0xffffff, emissiveMap: led.texture, emissiveIntensity: p.led.intensity }),
    internals_art: new THREE.MeshStandardMaterial({ color: new THREE.Color().setScalar(p.internals), map: internalsMap, bumpMap: internalsMap, bumpScale: 1.2, roughness: 0.42 }),
  };
}

export async function createJuxPhone(container, options = {}) {
  const { onFrame = null, breathe = null, ...plain } = options;  // functions cannot go through structuredClone
  // Called between the heavy start-up steps (each one blocks the page): the page can hold the next one back while a visitor is scrolling
  const rest = async () => { if (breathe) await breathe(); };
  const p = structuredClone({ ...DEFAULTS, ...plain, onFrame: null, env: { ...DEFAULTS.env, ...options.env }, frost: { ...DEFAULTS.frost, ...options.frost }, led: { ...DEFAULTS.led, ...options.led } });
  p.onFrame = onFrame;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Every file is asked for at once, before anything else is set up: on a phone the downloads and the model's decoding are most
  // of the wait, and one after another they cost several seconds more. `timings` (ms from the start) is in stats for the readout.
  const T0 = performance.now(), timings = {};
  const mark = (k) => { timings[k] = Math.round(performance.now() - T0); };
  const texLoader = new THREE.TextureLoader();
  const draco = new DRACOLoader().setDecoderPath(p.base + 'draco/');
  const quiet = (pr) => { pr.catch(() => {}); return pr; };                  // a failure is reported where the file is awaited, not as a stray rejection
  const pHdr = quiet(p.env.source === 'hdri' ? new HDRLoader().loadAsync(p.base + 'textures/studio.hdr') : Promise.resolve(null));
  const pInternals = quiet(texLoader.loadAsync(p.base + 'textures/internals.jpg'));
  const pGltf = quiet(new GLTFLoader().setDRACOLoader(draco).loadAsync(p.base + 'models/jux-phone' + p.modelSuffix + '.glb'));
  const pAo = fetch(p.base + 'models/jux-phone' + p.modelSuffix + '.json').then((r) => r.json()).catch(() => ({})).then(async (groups) => {
    const tex = {};
    await Promise.all(Object.keys(groups).map(async (g) => { try { tex[g] = await texLoader.loadAsync(p.base + 'textures/' + g + p.aoSuffix + '.jpg'); } catch { /* no picture: that group simply has no baked shadows */ } }));
    return { groups, tex };
  });

  await rest();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !!p.transparent, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;     // reading shader logs back blocks the page while the graphics card links them
  renderer.toneMapping = TONE[p.toneMapping];                  // the stills are graded with AgX
  renderer.toneMappingExposure = p.exposure;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const setBackground = () => { scene.background = p.transparent ? null : new THREE.Color(p.background); };
  setBackground();
  // light: the real Blender studio as an HDR picture ('hdri'), or the hand-built panels ('panels')
  const hdr = await pHdr; mark('studio');
  const makeEnv = () => (hdr ? buildHdriEnv(renderer, hdr, { dimKey: p.env.dimKey }) : buildStudioEnv(renderer, p.env));
  await rest();
  let envRT = makeEnv();
  scene.environment = envRT.texture;
  scene.environmentIntensity = p.env.intensity;

  const camera = new THREE.PerspectiveCamera(2 * THREE.MathUtils.radToDeg(Math.atan(12 / 58)), 1, 0.05, 20);   // 58 mm on a 24 mm tall sensor
  camera.up.set(0, 0, 1);
  const HOME = new THREE.Vector3(0.05, -0.64, 0.05).divideScalar(Math.max(0.2, p.zoom));
  camera.position.copy(HOME); camera.lookAt(0, 0, 0);
  const controls = p.orbit ? new OrbitControls(camera, renderer.domElement) : null;
  if (controls) { controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = 0.08; controls.minDistance = 0.28; controls.maxDistance = 1.1; controls.rotateSpeed = 0.7; }

  // soft shadow on the sweep under the floating phone
  const sc = document.createElement('canvas'); sc.width = sc.height = 256;
  const sg = sc.getContext('2d'); const g = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.5, 'rgba(0,0,0,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = g; sg.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.20), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, opacity: 0.42, depthWrite: false, color: lin(0.25, 0.18, 0.12) }));
  shadow.position.set(0.02, 0.06, -0.139);
  if (p.floorShadow) scene.add(shadow);

  const led = createLedMatrix();
  const clockText = () => { if (!p.led.liveClock) return '0941'; const d = new Date(); return String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0'); };
  let ledDrawn = '';
  const drawLed = () => { const key = p.led.pattern + clockText(); if (key !== ledDrawn) { led.draw(p.led.pattern, clockText()); ledDrawn = key; } };
  drawLed();

  const internalsMap = await pInternals;
  internalsMap.colorSpace = THREE.SRGBColorSpace; internalsMap.anisotropy = 8; internalsMap.flipY = false;   // glTF UVs run top down
  const mats = makeMaterials(p, led, internalsMap);
  // The see-through smoked glass multiplies the light of the dots behind it by its 0.30 grey before the film response. The plain
  // pane cannot do that (blending happens after the film response and would turn the dots grey), so the tint is applied at the
  // source instead: the dots are lit at 0.30 of their strength, and the pane only adds the glass's reflection on top.
  const SMOKE_PASS = 0.30, ledGain = p.plainSmoke ? SMOKE_PASS : 1;
  if (p.plainSmoke) {
    mats.smoked_glass.dispose();
    mats.smoked_glass = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.06, specularIntensity: 0.3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    mats.led_substrate.emissiveIntensity = p.led.intensity * ledGain;
  }
  // the glass over the lens and the dot matrix mirrors the studio; give it a dimmer copy of the room so a softbox can't white it out
  // With the real studio picture that copy is the same room with only its hottest pixels (the key softbox) held right back, so
  // glossy things still sit in the room but never mirror the softbox as a white sheet when they turn to face it.
  // led_substrate: the black board behind the dot matrix. Left to the room it picks up a grey sheen from the key softbox at some
  // turns, so the panel's face stops matching its black surround; it keeps only a trace of the room.
  const GLASS_ENV = { lens_glass_clear: 0.32, lens_inner: 1.2, smoked_glass: 0.7, screen_glass: 0.8, frost_shell: 1.0, led_substrate: 0.15 };
  await rest();
  let envGlass = hdr ? buildHdriEnv(renderer, hdr, { dimKey: p.env.glassKey }) : null;
  const dimGlass = () => { for (const [k, v] of Object.entries(GLASS_ENV)) { mats[k].envMap = (k === 'lens_glass_clear' ? envRT : envGlass || envRT).texture; mats[k].envMapIntensity = (envGlass ? v : v * 0.4) * p.env.intensity * (k === 'screen_glass' && !mats[k].toneMapped ? p.exposure * p.screenRawGlare : 1); } };
  dimGlass();

  const gltf = await pGltf; mark('model');
  draco.dispose();
  // Cast shadows. All the light comes from the studio picture, which cannot cast shadows, so the key softbox gets a shadow
  // map of its own (a light with no brightness) and every material takes that share of the room's light away where it is
  // blocked. Parts then shade each other: the camera turret onto its deck, the plates onto the frost and the board inside.
  renderer.shadowMap.enabled = !!p.castShadows; renderer.shadowMap.type = THREE.VSMShadowMap;
  if (p.shadowEvery > 1) renderer.shadowMap.autoUpdate = false;
  renderer.transmissionResolutionScale = p.transmissionScale;
  const keyLight = new THREE.DirectionalLight(0xffffff, 0);
  keyLight.position.set(-0.50, -0.30, 0.50); keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(p.shadowSize, p.shadowSize); keyLight.shadow.radius = 9 * p.shadowSize / 2048; keyLight.shadow.blurSamples = 20;
  keyLight.shadow.bias = -0.0002; keyLight.shadow.normalBias = 0.0004;
  Object.assign(keyLight.shadow.camera, { left: -0.105, right: 0.105, top: 0.105, bottom: -0.105, near: 0.4, far: 1.2 });
  scene.add(keyLight); scene.add(keyLight.target);
  const uKeyShare = { value: p.keyShadow }, uKeyPos = { value: keyLight.position.clone() }, uNear = { value: p.nearField };
  function keyShadowed(m) {
    const prev = m.onBeforeCompile, base = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => {
      prev?.call(m, sh, r);
      sh.uniforms.uKeyShare = uKeyShare; sh.uniforms.uKeyPos = uKeyPos; sh.uniforms.uNear = uNear;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vJuxW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvJuxW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uKeyShare; uniform vec3 uKeyPos; uniform float uNear; varying vec3 vJuxW;')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        { DirectionalLightShadow ks = directionalLightShadows[ 0 ];
          float kv = receiveShadow ? getShadow( directionalShadowMap[ 0 ], ks.shadowMapSize, ks.shadowIntensity, ks.shadowBias, ks.shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;
          kv = ( kv >= 0.0 && kv <= 1.0 ) ? kv : 1.0;     // a soft-shadow lookup that went out of range (possible on phone graphics chips) must not blank the surface
          // the key only owns a share of the light on a surface that faces it; where it merely grazes (the back, in the
          // hero pose) its shadow is long but takes almost nothing away, exactly as a big soft source behaves
          float facing = clamp( dot( geometryNormal, directionalLights[ 0 ].direction ) * 1.7, 0.0, 1.0 );
          float take = uKeyShare * facing;
          reflectedLight.indirectDiffuse *= mix( 1.0, kv, take );
          reflectedLight.indirectSpecular *= mix( 1.0, kv, take * 0.5 );
          // The studio picture lights every point as if the softbox were infinitely far away, so flat faces come out one flat
          // tone. It is really 0.77 m from a 0.15 m phone: the near end gets noticeably more light than the far end.
          float d0 = length( uKeyPos ); float d1 = length( uKeyPos - vJuxW );
          float fall = ( d0 * d0 ) / ( d1 * d1 );
          reflectedLight.indirectDiffuse *= mix( 1.0, fall, uNear * ( 0.35 + 0.65 * facing ) ); }
        #endif`);
    };
    m.customProgramCacheKey = () => 'jux-key|' + base + '|' + m.type;
    return m;
  }
  for (const [k, m] of Object.entries(mats)) if (!['led_substrate', 'flash_lens', 'lens_glass_clear', 'smoked_glass'].includes(k)) keyShadowed(m);
  let triangles = 0; const missing = new Set();
  // Baked ambient occlusion pictures (export_web.py): which part uses which picture is listed in jux-phone.json. As an aoMap
  // the shadow takes away the room's light AND its reflections in seams, vents and screw wells, and leaves colours alone.
  const aoMats = {}, aoTex = {};
  const { groups: aoGroups, tex: aoLoaded } = await pAo; mark('shadows');
  const aoOf = {};
  for (const [g, names] of Object.entries(aoGroups)) {
    const t = aoLoaded[g]; if (!t) continue;
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; aoTex[g] = t; for (const n of names) aoOf[n] = g;
  }
  function withAO(name, g) {
    const key = name + '|' + g;
    if (aoMats[key]) return aoMats[key];
    if (name === 'frost_shell') { mats.frost_shell.aoMap = aoTex[g]; mats.frost_shell.aoMapIntensity = p.ao; return (aoMats[key] = mats.frost_shell); }
    const m = mats[name].clone(); m.aoMap = aoTex[g]; m.aoMapIntensity = p.ao;
    keyShadowed(m);
    return (aoMats[key] = m);
  }
  // The lens cover is a flat disc, and a flat mirror under a studio picture reflects ONE direction: it shows either the whole
  // softbox or none of it. Blender gets a soft sweep because its softbox is near. Shading the disc as a shallow dome (normals
  // only, the shape is untouched) spreads the reflection over a range of directions, which brings the sweep back.
  const dome = { uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uDome: { value: p.lensDome } };
  mats.lens_glass_clear.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, dome);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uC; uniform float uR; uniform float uDome;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize( objectNormal + uDome * ( position - uC ) / uR );');
  };
  mats.lens_glass_clear.customProgramCacheKey = () => 'jux-lens-dome';
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    let m = mats[o.material.name];
    if (m && aoOf[o.name] && o.geometry.attributes.uv) m = withAO(o.material.name, aoOf[o.name]);
    if (m) { o.material.dispose?.(); o.material = m; } else missing.add(o.material.name);
    o.receiveShadow = true; o.castShadow = !/frost|glass|flash_lens|led_substrate|wheel|internals/.test(o.name);   // light passes through the frost and the glass; the wheel's disc is hidden inside the body
    if (o.material === mats.lens_glass_clear) { o.geometry.computeBoundingSphere(); dome.uC.value.copy(o.geometry.boundingSphere.center); dome.uR.value = o.geometry.boundingSphere.radius; }
    if (o.material === mats.frost_shell) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; mats.frost_shell.userData.fade.uBottom.value = b.max.z; mats.frost_shell.userData.fade.uSpan.value = b.max.z - b.min.z; }
    triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    if (o.name.startsWith('screen_front')) {                 // UVs for the front screen: 0..1 across the visible 69 x 148 mm opening, as you look at it
      const g = o.geometry; g.computeBoundingBox(); const b = g.boundingBox, pos = g.attributes.position;
      const unit = (b.max.x - b.min.x) / 70.8, cx = (b.max.x + b.min.x) / 2, cz = (b.max.z + b.min.z) / 2, uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) { uv[2 * i] = 0.5 - (pos.getX(i) - cx) / (69 * unit); uv[2 * i + 1] = 0.5 + (pos.getZ(i) - cz) / (148 * unit); }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
  });
  if (missing.size) console.warn('Jux phone: no web material for', [...missing]);

  const zup = new THREE.Group(); zup.rotation.x = Math.PI / 2; zup.add(gltf.scene);    // glTF is Y up; this puts it back in Blender's axes
  const phone = new THREE.Group(); phone.rotation.order = 'ZYX'; phone.add(zup);        // 'ZYX' here = Blender's XYZ euler
  const yawG = new THREE.Group(); yawG.add(phone);                                      // a turn about the vertical, on top of the pose (setYaw)
  const floatG = new THREE.Group(); floatG.add(yawG); scene.add(floatG);
  const qFrom = new THREE.Quaternion(), qTo = new THREE.Quaternion(); let turn = 1, turnStart = 0;
  const poseQ = (name) => { const [x, y, z] = VIEWS[name]; return new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'ZYX')); };
  phone.quaternion.copy(poseQ(VIEWS[p.view] ? p.view : 'hero')); qTo.copy(phone.quaternion);
  let camFrom = null;
  function setView(name, instant = false) {
    if (!VIEWS[name]) return;
    qFrom.copy(phone.quaternion); qTo.copy(poseQ(name)); turn = 0; turnStart = instant ? -1e9 : performance.now();
    camFrom = camera.position.clone();
  }

  let sized = '', redraw = null;
  function resize() {
    const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
    const pr = Math.min(window.devicePixelRatio || 1, p.pixelRatio);
    if (sized === `${w}x${h}@${pr}`) return;                 // same size: giving the canvas a size throws its picture away and costs a new buffer
    sized = `${w}x${h}@${pr}`;
    renderer.setDrawingBufferSize(w, h, pr);
    camera.aspect = w / h;
    // keep the whole phone in frame on narrow screens: widen the view rather than crop the sides
    const base = 2 * Math.atan(12 / 58); const need = 2 * Math.atan(Math.tan(base / 2) * Math.max(1, 0.62 / camera.aspect));
    camera.fov = THREE.MathUtils.radToDeg(need); camera.updateProjectionMatrix();
    redraw?.();                                                // the new size emptied the canvas: fill it again before it is shown
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  let visible = true, raf = 0, disposed = false, compiled = false, frameN = 0;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }, { rootMargin: '200px 0px' }); io.observe(container);
  const onVis = () => { if (!document.hidden) loop(); };
  document.addEventListener('visibilitychange', onVis);
  const ease = (t) => t * t * (3 - 2 * t);
  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    p.onFrame?.(t);
    if (turn < 1) {
      turn = Math.min(1, (performance.now() - turnStart) / 900);
      phone.quaternion.slerpQuaternions(qFrom, qTo, ease(turn));
      if (camFrom) camera.position.lerpVectors(camFrom, HOME, ease(turn));
    }
    if (p.idle && !reduceMotion) { floatG.position.z = Math.sin(t * 0.9) * 0.0016; floatG.rotation.z = Math.sin(t * 0.45) * rad(2.2); floatG.rotation.x = Math.sin(t * 0.6 + 1) * rad(0.8); }
    else { floatG.position.z = 0; floatG.rotation.set(0, 0, 0); }
    if (p.led.liveClock) drawLed();
    if (screenLive && screenTex) screenTex.needsUpdate = true;
    controls?.update();
    if (p.shadowEvery > 1 && frameN++ % p.shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function loop() {
    if (!compiled) return;
    cancelAnimationFrame(raf);
    const tick = () => { if (disposed || !visible || document.hidden) return; frame(); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  // The page moved the phone's box into view: start drawing now instead of waiting for the browser to notice (it stops again by itself if it is off screen)
  const wake = () => { visible = true; loop(); };
  // link the shaders in the background where the browser can, so the first frame does not freeze the page
  resize();
  mark('built');
  if (typeof renderer.compileAsync === 'function') {
    await rest();
    await renderer.compileAsync(scene, camera).catch(() => {});
    // The see-through pass draws the solid parts into a buffer of its own, without the film response, and that is a second set of
    // shaders. Left out, they were all linked on the spot by the first frame below: the longest freeze of the whole start-up.
    const buffer = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    const tone = renderer.toneMapping;
    await rest();
    renderer.setRenderTarget(buffer); renderer.toneMapping = THREE.NoToneMapping;
    const linking = renderer.compileAsync(scene, camera).catch(() => {});
    renderer.setRenderTarget(null); renderer.toneMapping = tone;
    await linking; buffer.dispose();
  }
  // One frame straight away, with everything showing, even if the phone is not on screen yet: it sends every mesh and picture
  // to the graphics card and sets up the see-through buffer. Otherwise that work lands on the first frame the visitor sees, and
  // again the first time the back turns into view (a stall in the middle of the turn).
  await new Promise((r) => setTimeout(r, 0));
  await rest();
  if (!disposed) renderer.render(scene, camera);
  mark('ready');
  compiled = true; redraw = () => { if (!disposed) renderer.render(scene, camera); }; loop();

  // re-apply the tunable numbers (the sandbox's panel calls this)
  function update() {
    renderer.toneMapping = TONE[p.toneMapping]; renderer.toneMappingExposure = p.exposure; setBackground();
    scene.environmentIntensity = p.env.intensity; dimGlass();
    mats.frost_shell.roughness = p.frost.roughness; mats.frost_shell.transmission = p.frost.transmission; mats.frost_shell.thickness = p.frost.thickness; mats.frost_shell.ior = p.frost.ior;
    mats.frost_shell.userData.fade.uScatter.value = p.frost.scatter; mats.frost_shell.userData.fade.uBlur.value = p.frost.blur * 0.001; mats.frost_shell.userData.fade.uFade.value = p.frost.fade; mats.frost_shell.userData.fade.uOrange.value.copy(lin(...p.frost.orange));
    for (const m of [mats.putty_plastic, ...Object.entries(aoMats).filter(([k]) => k.startsWith('putty_plastic')).map(([, v]) => v)]) { m.roughness = p.plasticRoughness; m.sheen = p.plasticSheen; }
    for (const m of Object.values(aoMats)) m.aoMapIntensity = p.ao;
    uKeyShare.value = p.keyShadow; uNear.value = p.nearField; dome.uDome.value = p.lensDome;
    mats.led_substrate.emissiveIntensity = p.led.intensity * ledGain; drawLed();
    mats.internals_art.color.setScalar(p.internals);
  }
  // Front screen content: any canvas, video or image. live = it changes every frame.
  let screenTex = null, screenLive = false;
  function setScreen(source, { live = true, aspect = 0 } = {}) {
    screenTex?.dispose();
    screenTex = source instanceof HTMLVideoElement ? new THREE.VideoTexture(source) : new THREE.CanvasTexture(source);
    screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.flipY = false; screenTex.anisotropy = 8;
    // a video texture otherwise stays empty (black) until the video presents its next frame: take the frame it already has
    if (source instanceof HTMLVideoElement && source.readyState >= 2) screenTex.needsUpdate = true;
    if (aspect > 0) {                                        // fill the 69 x 148 screen and crop the overflow, like CSS object-fit: cover
      const rx = Math.min(1, (69 / 148) / aspect), ry = Math.min(1, aspect / (69 / 148));
      screenTex.repeat.set(rx, ry); screenTex.offset.set((1 - rx) / 2, (1 - ry) / 2);
    }
    screenLive = live && !(source instanceof HTMLVideoElement);
    const m = mats.screen_glass, had = !!m.emissiveMap, mapped = m.toneMapped, wasVideo = !!m.emissiveMap?.isVideoTexture;
    m.emissiveMap = screenTex; m.emissive.set(0xffffff);
    // raw: the picture's own colours, as CSS would show them. The film response is skipped for this one material, so its
    // reflections are scaled by the exposure here instead.
    m.toneMapped = !p.screenRaw; m.emissiveIntensity = p.screenRaw ? 1 : p.screenBrightness; dimGlass();
    const coat = p.screenRaw ? 0 : 1, wasCoat = m.clearcoat;
    m.clearcoat = coat; m.roughness = p.screenRaw ? p.screenRawRough : 0.05;
    // a new shader only when the kind of source changes (a video is decoded differently from a picture), not on every swap
    if (!had || mapped !== m.toneMapped || wasCoat !== coat || wasVideo !== !!screenTex.isVideoTexture) m.needsUpdate = true;
  }
  const touchScreen = () => { if (screenTex) screenTex.needsUpdate = true; };            // the screen's canvas was redrawn (for live: false)
  const setYaw = (a) => { yawG.rotation.z = a; };
  // The see-through parts (frosted shell, the glass over the dot matrix, the flash lens) make the renderer draw the whole scene
  // twice, once to look through them. All three are on the back. When the page knows the back is turned away it can switch them
  // off and save that pass: half the triangles each frame, and nothing visible changes from the screen side
  // (tools/frosttest.mjs, tools/passtest.mjs). Hiding the frost alone saves nothing: the other two still trigger the pass.
  let seeThrough = null;
  function setSeeThroughVisible(on) {
    if (!seeThrough) { seeThrough = []; scene.traverse((o) => { if (o.isMesh && o.material.transmission > 0) seeThrough.push(o); }); }
    for (const o of seeThrough) o.visible = on;
  }
  function rebuildEnv() { const old = envRT, oldG = envGlass; envRT = makeEnv(); if (hdr) envGlass = buildHdriEnv(renderer, hdr, { dimKey: p.env.glassKey }); scene.environment = envRT.texture; dimGlass(); old.dispose(); oldG?.dispose(); }

  function dispose() {
    disposed = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis);
    controls?.dispose(); envRT.dispose(); envGlass?.dispose();
    scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    Object.values(mats).forEach((m) => m.dispose()); Object.values(aoMats).forEach((m) => m.dispose()); Object.values(aoTex).forEach((t) => t.dispose()); hdr?.dispose(); screenTex?.dispose(); led.texture.dispose(); internalsMap.dispose();
    renderer.dispose(); renderer.domElement.remove();
  }
  return { params: p, update, wake, rebuildEnv, setView, setScreen, touchScreen, setYaw, setSeeThroughVisible, dispose, renderer, scene, camera, phone, materials: mats, stats: { triangles: Math.round(triangles), timings } };
}
