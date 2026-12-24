import dotPicture from '../../assets/ai-dots.webp';

// The dot swarm on the AI Consulting & Training card. Sam (2026-12-23): "should we just have the major ai platform logos animated
// creatively… so they know like what we train them to use". One swarm of dots builds a tool's logo, breaks apart and builds the next.
// It is drawn live, not a video. The logos are one small picture, 76 x 76 per tool, where each pixel is a dot: its colour is the
// dot's colour and its opacity the dot's size. To change the tools: make a new picture (E:\jux-renders\jux-seo\ai-logos\sprite.py)
// and list the names here in the same order.
const NAMES = ['CLAUDE', 'CHATGPT', 'GEMINI', 'MIDJOURNEY'];

const WIDTH = 1120;
const HEIGHT = 728;
const CELLS = 76;
const PITCH = 6.7; // distance between two dots
const CX = WIDTH / 2;
const CY = 304;
const TURN = 2.1; // seconds per tool
const FLIGHT = 1.15; // of which moving
const TOTAL = TURN * NAMES.length;

const clamp = (v) => Math.min(1, Math.max(0, v));
const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2);

let swarm = null; // made once, on first use

const makeSwarm = async () => {
    const picture = new Image();
    picture.src = dotPicture;
    await Promise.all([picture.decode(), document.fonts?.load('92px VT323').catch(() => {})]);

    const canvas = document.createElement('canvas');
    canvas.width = CELLS * NAMES.length;
    canvas.height = CELLS;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(picture, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, CELLS);

    const logos = NAMES.map((_, logo) => {
        const dots = [];
        for (let j = 0; j < CELLS; j++) {
            for (let i = 0; i < CELLS; i++) {
                const at = (j * canvas.width + logo * CELLS + i) * 4;
                if (data[at + 3] < 100) continue;
                dots.push({
                    x: CX + (i - CELLS / 2 + 0.5) * PITCH,
                    y: CY + (j - CELLS / 2 + 0.5) * PITCH,
                    size: data[at + 3] / 255,
                    r: data[at], g: data[at + 1], b: data[at + 2],
                });
            }
        }
        return dots;
    });

    // Which dot goes where: each change pairs the dots in an order that suits its move, so the swarm flows instead of crossing itself
    const count = Math.max(...logos.map((dots) => dots.length));
    const orders = [
        (p) => Math.atan2(p.y - CY, p.x - CX), // spin
        (p) => Math.hypot(p.x - CX, p.y - CY), // burst
        (p) => p.x + p.y * 0.15, // wind
        (p) => p.x + (p.y % 50) * 0.2, // fall
    ];
    return logos.map((from, index) => {
        const order = orders[index % 4];
        const a = [...from].sort((p, q) => order(p) - order(q));
        const b = [...logos[(index + 1) % logos.length]].sort((p, q) => order(p) - order(q));
        return Array.from({ length: count }, (_, i) => {
            const p = a[Math.floor((i * a.length) / count)];
            const far = Math.hypot(p.x - CX, p.y - CY) / 300;
            const chance = Math.random();
            return {
                p,
                q: b[Math.floor((i * b.length) / count)],
                chance,
                drift: Math.random() - 0.5,
                angle: Math.random() * Math.PI * 2,
                late: 0.3 * clamp([far, 1 - far, 1 - (p.x - CX + 240) / 480, chance][index % 4]),
            };
        });
    });
};

// Where a dot is, u of the way through its flight. Writes to `out` (no new object per dot per frame)
const place = (dot, move, u, out) => {
    const { p, q, chance } = dot;
    const k = easeInOut(u);
    const up = Math.sin(Math.PI * u);
    let x = p.x + (q.x - p.x) * k;
    let y = p.y + (q.y - p.y) * k;

    if (u > 0 && u < 1) {
        if (move === 0) {
            const turn = Math.PI * 2 * k;
            const reach = 1 + up * (0.25 + chance * 0.75);
            const dx = (x - CX) * reach;
            const dy = (y - CY) * reach;
            x = CX + dx * Math.cos(turn) - dy * Math.sin(turn);
            y = CY + (dx * Math.sin(turn) + dy * Math.cos(turn)) * (1 - 0.35 * up);
        } else if (move === 1) {
            const reach = up * up * (90 + chance * 430);
            x += Math.cos(dot.angle) * reach * 1.25;
            y += Math.sin(dot.angle) * reach * 0.8;
        } else if (move === 2) {
            x += up * (120 + chance * 420);
            y += Math.sin(u * 9 + p.y * 0.012) * 70 * up + dot.drift * 90 * up;
        } else {
            const drop = (HEIGHT + 30) * (0.75 + chance * 0.5);
            if (u < 0.5) {
                x = p.x;
                y = p.y + drop * (u * 2) ** 2;
            } else {
                x = q.x;
                y = q.y - drop * (2 - u * 2) ** 2;
            }
        }
    }
    out.x = x;
    out.y = y;
    out.k = k;
    out.up = up;
};

const now = { x: 0, y: 0, k: 0, up: 0 };
const before = { x: 0, y: 0, k: 0, up: 0 };

const drawName = (ctx, name, letters) => {
    ctx.font = '92px VT323, monospace';
    ctx.fillStyle = '#ffffff';
    const widths = [...name].map((letter) => ctx.measureText(letter).width + 9);
    let x = CX - (widths.reduce((sum, w) => sum + w, 0) - 9) / 2;
    [...name].forEach((letter, i) => {
        if (i < letters) ctx.fillText(letter, x, 672);
        x += widths[i];
    });
};

const draw = (ctx, changes, seconds) => {
    const t = seconds % TOTAL;
    const index = Math.min(NAMES.length - 1, Math.floor(t / TURN));
    const hold = TURN - FLIGHT;
    const flight = (t - index * TURN - hold) / FLIGHT;
    const move = index % 4;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Dots of one colour are drawn together: a few dozen shapes per frame instead of thousands
    const dots = new Map();
    const tails = new Map();
    for (const dot of changes[index]) {
        const u = clamp((flight - dot.late) / 0.7);
        place(dot, move, u, now);
        const { p, q } = dot;
        const { k, up } = now;
        const colour = (((p.r + (q.r - p.r) * k) >> 3) << 10) | (((p.g + (q.g - p.g) * k) >> 3) << 5) | ((p.b + (q.b - p.b) * k) >> 3);
        const size = p.size + (q.size - p.size) * k;

        const inFlight = u > 0 && u < 1;
        let path = dots.get(colour);
        if (!path) dots.set(colour, path = new Path2D());
        const radius = PITCH * 0.45 * size * (inFlight ? 1 - 0.12 * up : 1 + 0.13 * Math.sin(now.x * 0.018 + now.y * 0.012 - (t * Math.PI * 8) / TOTAL));
        path.moveTo(now.x + radius, now.y);
        path.arc(now.x, now.y, radius, 0, Math.PI * 2);

        if (inFlight) {
            // A thin, faint tail along the way it came
            place(dot, move, Math.max(0, u - 0.03), before);
            if (Math.abs(now.y - before.y) > 200) continue; // it left at the bottom and came back in at the top
            let tail = tails.get(colour);
            if (!tail) tails.set(colour, tail = new Path2D());
            tail.moveTo(before.x, before.y);
            tail.lineTo(now.x, now.y);
        }
    }
    const rgb = (c) => `rgb(${((c >> 10) & 31) * 8.226} ${((c >> 5) & 31) * 8.226} ${(c & 31) * 8.226})`;
    ctx.lineCap = 'round';
    ctx.lineWidth = PITCH * 0.34;
    ctx.globalAlpha = 0.38;
    tails.forEach((path, colour) => {
        ctx.strokeStyle = rgb(colour);
        ctx.stroke(path);
    });
    ctx.globalAlpha = 1;
    dots.forEach((path, colour) => {
        ctx.fillStyle = rgb(colour);
        ctx.fill(path);
    });

    // The name leaves and arrives a letter at a time
    if (flight < 0.5) {
        const name = NAMES[index];
        drawName(ctx, name, name.length - Math.floor(clamp(flight / 0.28) * name.length));
    } else {
        const name = NAMES[(index + 1) % NAMES.length];
        drawName(ctx, name, Math.floor(clamp((flight - 0.62) / 0.3) * name.length + 0.001));
    }
};

/**
 * Plays the swarm on a canvas (its CSS size is up to the page). Returns { pause, play, stop }.
 * The canvas gets the class "is-playing" with its first picture, so a still can stand in until then.
 */
export function playAiDots(canvas) {
    let frameId = null;
    let stopped = false;
    let wanted = true;
    let changes = null;
    let clock = 0;
    let last = 0;
    const ctx = canvas.getContext('2d', { alpha: false });

    const fit = () => {
        const width = Math.round(Math.min(WIDTH * 1.5, Math.max(320, canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1))));
        if (canvas.width === width) return;
        canvas.width = width;
        canvas.height = Math.round((width * HEIGHT) / WIDTH);
    };

    const frame = (time) => {
        clock += Math.min(0.1, (time - (last || time)) / 1000);
        last = time;
        const scale = canvas.width / WIDTH;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        draw(ctx, changes, clock);
        canvas.classList.add('is-playing');
        frameId = window.requestAnimationFrame(frame);
    };

    const sync = () => {
        const run = wanted && !stopped && changes;
        if (run && frameId === null) {
            last = 0;
            fit();
            frameId = window.requestAnimationFrame(frame);
        } else if (!run && frameId !== null) {
            window.cancelAnimationFrame(frameId);
            frameId = null;
        }
    };

    window.addEventListener('resize', fit);
    swarm ??= makeSwarm();
    swarm.then((made) => {
        changes = made;
        sync();
    }).catch(() => { swarm = null; }); // the still stays

    return {
        pause: () => { wanted = false; sync(); },
        play: () => { wanted = true; sync(); },
        stop: () => { stopped = true; sync(); window.removeEventListener('resize', fit); },
    };
}
