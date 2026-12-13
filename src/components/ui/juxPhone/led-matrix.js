// The 16 x 16 dot matrix on the back of the phone, drawn to a canvas and used as an emissive texture.
// Each dot has a brightness 0..1 (row 0 is the top row). Patterns: clock (the approved one), pulse, meter, jux.
import * as THREE from 'three';

const N = 16;
const DIGITS = {
  0: ['01110', '10001', '10001', '10001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00010', '00100', '01000', '11111'], 3: ['11110', '00001', '01110', '00001', '00001', '11110'],
  4: ['10010', '10010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '11110'],
  6: ['01110', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '00100', '00100'],
  8: ['01110', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '01110'],
};
const JUX = { J: ['0011', '0001', '0001', '0001', '1001', '0110'], U: ['1001', '1001', '1001', '1001', '1001', '0110'], X: ['1001', '1001', '0110', '0110', '1001', '1001'] };

function grid() { return Array.from({ length: N }, () => new Float32Array(N)); }

export function patternDots(pattern, time = '0941') {
  const on = grid();
  if (pattern === 'clock') {
    [[time.slice(0, 2), 1], [time.slice(2, 4), 9]].forEach(([line, r0]) => {
      [...line].forEach((ch, k) => DIGITS[ch].forEach((row, r) => [...row].forEach((v, c) => { if (v === '1') on[r0 + r][2 + 7 * k + c] = 1; })));
    });
  } else if (pattern === 'pulse') {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const d = Math.hypot(r - 7.5, c - 7.5);
      if (d < 1.0) on[r][c] = 1; else if (Math.abs(d - 3.6) < 0.55) on[r][c] = 0.55; else if (Math.abs(d - 6.6) < 0.55) on[r][c] = 0.14;
    }
  } else if (pattern === 'meter') {
    const hs = [2, 4, 7, 10, 8, 5, 9, 11, 10, 7, 4, 6, 3, 2];
    hs.forEach((h, k) => { for (let q = 0; q < h; q++) on[14 - q][1 + k] = q === h - 1 ? 1 : 0.1; });
    [3, 7, 8, 11].forEach((k) => { on[14 - hs[k] - 2][1 + k] = 0.45; });
  } else {
    let x0 = 1;
    for (const ch of 'JUX') { JUX[ch].forEach((row, r) => [...row].forEach((v, c) => { if (v === '1') on[3 + r][x0 + c] = 1; })); x0 += 5; }
    for (let c = 1; c < 15; c++) on[11][c] = c % 3 !== 2 ? 1 : 0;
    on[13][1] = 1;
  }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (r + c > 2 * N - 5) on[r][c] = 0;   // cells under the panel's cut corner
  return on;
}

export function createLedMatrix({ size = 512 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.flipY = false;                                               // glTF UVs run top down
  const cell = size / N;

  function draw(pattern, time) {
    const on = patternDots(pattern, time);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgb(9, 8, 7)';                                    // unlit dots are just visible
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { ctx.beginPath(); ctx.arc((c + 0.5) * cell, (r + 0.5) * cell, cell * 0.30, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalCompositeOperation = 'lighter';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const b = on[r][c]; if (!b) continue;
      const x = (c + 0.5) * cell, y = (r + 0.5) * cell;
      const halo = ctx.createRadialGradient(x, y, cell * 0.2, x, y, cell * 1.25);     // warm spill round each lit dot
      halo.addColorStop(0, `rgba(255, 196, 140, ${0.11 * b})`); halo.addColorStop(1, 'rgba(255, 196, 140, 0)');
      ctx.fillStyle = halo; ctx.fillRect(x - cell * 1.7, y - cell * 1.7, cell * 3.4, cell * 3.4);
      const core = ctx.createRadialGradient(x, y, 0, x, y, cell * 0.30);
      core.addColorStop(0, `rgba(255, 244, 224, ${b})`); core.addColorStop(0.8, `rgba(255, 244, 224, ${b})`); core.addColorStop(1, 'rgba(255, 244, 224, 0)');
      ctx.fillStyle = core; ctx.beginPath(); ctx.arc(x, y, cell * 0.30, 0, Math.PI * 2); ctx.fill();
    }
    texture.needsUpdate = true;
  }
  return { texture, draw };
}
