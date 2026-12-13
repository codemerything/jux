// The Blender studio rebuilt as an environment map: the same softboxes in the same places, plus the warm sweep's bounce.
// Coordinates are Blender's (Z up, camera looking along +Y), which is also the world the phone sits in here.
import * as THREE from 'three';

const lin = (r, g, b, k = 1) => new THREE.Color().setRGB(r * k, g * k, b * k, THREE.LinearSRGBColorSpace);

export function buildStudioEnv(renderer, p) {
  const s = new THREE.Scene();
  const add = (geo, color, pos, look = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m); return m;
  };
  // the room: dim warm air, a warm floor under the phone and the sweep's wall behind it
  s.add(new THREE.Mesh(new THREE.SphereGeometry(6, 32, 16), new THREE.MeshBasicMaterial({ color: lin(0.78, 0.70, 0.60, p.room), side: THREE.BackSide })));
  add(new THREE.PlaneGeometry(4, 4), lin(0.60, 0.53, 0.43, p.floor), [0, 0, -0.14], [0, 0, 1]);
  add(new THREE.PlaneGeometry(4, 2.4), lin(0.60, 0.53, 0.43, p.wall), [0, 1.0, 0.9], [0, 0, 0.3]);
  // softboxes (Blender: key 34 W 0.30 x 0.40, strip right 14 W 0.14 x 1.4 cool, kicker 8 W, strip left 3 W, fill 0.8 W)
  // the key is far bigger and dimmer here than in Blender (same total light): a small hot softbox mirrors in the glass and the
  // frost as a white veil whenever the back turns to face it, and on the web people can turn it there
  add(new THREE.PlaneGeometry(0.85, 0.95), lin(1.0, 0.97, 0.93, p.key), [-0.50, -0.30, 0.50]);
  add(new THREE.PlaneGeometry(0.14, 1.40), lin(0.95, 0.97, 1.0, p.stripRight), [0.55, 0.10, 0.10]);
  add(new THREE.PlaneGeometry(0.25, 0.80), lin(1.0, 0.97, 0.93, p.kicker), [-0.30, 0.25, 0.55]);
  add(new THREE.PlaneGeometry(0.14, 0.55), lin(1.0, 0.97, 0.93, p.stripLeft), [-0.46, -0.10, 0.12]);
  add(new THREE.PlaneGeometry(0.80, 0.80), lin(1.0, 0.97, 0.93, p.fill), [0.60, -0.70, -0.05]);
  // the two black flags that keep the left and lower right dark
  add(new THREE.PlaneGeometry(0.6, 0.6), lin(0, 0, 0), [-0.35, -0.35, 0.0]);
  add(new THREE.PlaneGeometry(0.6, 0.6), lin(0, 0, 0), [0.30, -0.30, -0.10]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0.012, 0.05, 20);
  pmrem.dispose();
  s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt;
}

// The same thing from a real 360 degree HDR picture of the Blender studio (export/render_studio_hdri.py). The picture was taken
// looking along +Y with Z up, so it is laid onto the inside of a sphere with exactly that mapping, in this world's (Blender's) axes.
export function buildHdriEnv(renderer, hdr, { dimKey = 1 } = {}) {
  const s = new THREE.Scene();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { map: { value: hdr }, uDim: { value: dimKey } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vDir; uniform sampler2D map; uniform float uDim;
      void main(){ vec3 d = normalize(vDir);
        vec2 uv = vec2(0.5 + atan(d.x, d.y) / 6.28318530718, 0.5 + asin(clamp(d.z, -1.0, 1.0)) / 3.14159265359);
        vec3 c = texture2D(map, uv).rgb;
        // optional: hold back only the very hottest pixels (the small key softbox), which mirror in glass as a white veil
        float hot = max(c.r, max(c.g, c.b)); c *= mix(1.0, uDim, smoothstep(4.0, 12.0, hot));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(5, 64, 32), m));
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(s, 0, 0.1, 20);
  pmrem.dispose(); m.dispose();
  return rt;
}
