import './CardFronts.css';

// The moving drawings on the front of the AI Consulting & Training and Creative Direction cards. Each one acts out what the card
// says (Sam, 2026-12-23: the old line graph and orbit "seem wrong", the other two cards "make sense and are unique").
// Drawn in a 640 x 360 box, the shape of .visual-container. All motion is in CardFronts.css; without it (reduced motion) both show
// their finished picture. Every moving part sits in a <g> placed at its own centre or base, so it turns and grows from there.

const at = (seconds) => ({ '--at': `${seconds}s` });

const Sales = ({ start }) => (
    <>
        {[120, 152, 138, 92].map((width, i) => (
            <rect key={width} className="tp-line" style={at(start + i * 0.14)} y={i * 25} width={width} height="11" rx="2" fill="#fff" fillOpacity="0.6" />
        ))}
        <rect className="tp-line" style={at(start + 0.6)} y="112" width="78" height="28" rx="5" fill="var(--accent-red)" />
    </>
);

const Design = ({ start }) => (
    <>
        <rect width="152" height="140" rx="3" fill="#1c1c1c" />
        <circle className="tp-sun" style={at(start + 0.3)} cx="110" cy="38" r="17" fill="var(--accent-red)" />
        <g transform="translate(0 140)">
            <path className="tp-grow" style={at(start)} d="M4 0 L52 -92 L100 0 Z" fill="#fff" fillOpacity="0.85" />
            <path className="tp-grow" style={at(start + 0.15)} d="M60 0 L104 -62 L148 0 Z" fill="#fff" fillOpacity="0.4" />
        </g>
    </>
);

const Ops = ({ start }) => (
    <g transform="translate(0 140)">
        {[42, 66, 58, 98, 138].map((height, i) => (
            <rect key={height} className="tp-grow" style={at(start + i * 0.12)} x={i * 32.5} y={-height} width="22" height={height} rx="2" fill={i === 4 ? 'var(--accent-red)' : '#fff'} fillOpacity={i === 4 ? 1 : 0.6} />
        ))}
    </g>
);

const TEAM = [
    { role: 'SALES', x: 32, Work: Sales },
    { role: 'DESIGN', x: 230, Work: Design },
    { role: 'OPS', x: 428, Work: Ops },
];

/** One prompt is typed and sent; three teammates each get their own work out of it. */
export function TeamPrompt() {
    return (
        <svg className="card-front" viewBox="0 0 640 360" aria-hidden="true">
            {TEAM.map(({ role, x, Work }, i) => {
                const start = i * 0.3;
                return (
                    <g key={role}>
                        <g transform={`translate(${x + 90} 262)`}>
                            <rect className="tp-beam" style={at(start)} x="-1.5" y="-26" width="3" height="26" fill="var(--accent-red)" />
                        </g>
                        <g transform={`translate(${x} 36)`}>
                            <rect width="180" height="200" rx="8" fill="#0b0b0b" stroke="#fff" strokeOpacity="0.16" strokeWidth="1.5" />
                            <text className="card-front-type" x="14" y="33" fontSize="32" fill="#fff" fillOpacity="0.4">{role}</text>
                            <g className="tp-lit" style={at(start)}>
                                <rect x="-3" y="-3" width="186" height="206" rx="11" fill="none" stroke="var(--accent-red)" strokeOpacity="0.16" strokeWidth="6" />
                                <rect width="180" height="200" rx="8" fill="none" stroke="var(--accent-red)" strokeWidth="1.5" />
                                <text className="card-front-type" x="14" y="33" fontSize="32" fill="#fff">{role}</text>
                            </g>
                            <g transform="translate(156 23)">
                                <path className="tp-tick" style={at(start + 0.8)} d="M-9 0 L-3 6 L8 -7" fill="none" stroke="var(--accent-red)" strokeWidth="4" />
                            </g>
                            <g transform="translate(14 47)"><Work start={start} /></g>
                        </g>
                    </g>
                );
            })}

            <rect x="32" y="262" width="576" height="62" rx="8" fill="#0e0e0e" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.5" />
            <text className="card-front-type" x="50" y="305" fontSize="40" fill="var(--accent-red)">&gt;</text>
            <text className="card-front-type" x="78" y="305" fontSize="40" fill="#fff" textLength="258">PLAN THE LAUNCH</text>
            {/* A piece of the bar slides off the words a letter at a time, with the cursor on its edge */}
            <g className="tp-cover">
                <rect x="77" y="265" width="262" height="56" fill="#0e0e0e" />
                <rect className="tp-cursor" x="80" y="278" width="14" height="30" fill="var(--accent-red)" />
            </g>
            <g transform="translate(577 293)">
                <g className="tp-send">
                    <rect x="-22" y="-20" width="44" height="40" rx="6" fill="#262626" />
                    <rect className="tp-sent" x="-22" y="-20" width="44" height="40" rx="6" fill="var(--accent-red)" />
                    <path d="M0 11 V-10 M-9 -1 L0 -10 L9 -1" fill="none" stroke="#fff" strokeWidth="3.5" />
                </g>
            </g>
        </svg>
    );
}

const BOTTLE = 'M-13 -80 h26 v28 c0 12 19 18 19 40 v72 q0 10 -10 10 h-44 q-10 0 -10 -10 v-72 c0 -22 19 -28 19 -40 z';

// Where each piece ends up (x, y), how far off and how turned it starts, how it looks in the pile and in the finished look
const KEPT = [
    {
        id: 'photo', x: 200, y: 163, from: ['-38px', '60px', '-9deg'],
        before: <><rect x="-100" y="-65" width="200" height="130" fill="#24483a" /><circle cx="44" cy="-26" r="17" fill="#d9e36a" /><path d="M-100 65 L-34 -22 L32 65 Z" fill="#86bd95" /><path d="M-8 65 L48 4 L100 65 Z" fill="#4f8a68" /></>,
        after: <><rect x="-100" y="-65" width="200" height="130" fill="#2b140b" /><circle cx="44" cy="-26" r="17" fill="#ff6b35" /><path d="M-100 65 L-34 -22 L32 65 Z" fill="#f6ede4" /><path d="M-8 65 L48 4 L100 65 Z" fill="#b8481f" /></>,
    },
    {
        id: 'colors', x: 200, y: 275, from: ['278px', '16px', '7deg'],
        before: ['#3b82f6', '#ec6fa6', '#a3d635', '#8b5cf6'].map((color, i) => <rect key={color} x={-100 + i * 50} y="-37" width="50.5" height="74" fill={color} />),
        after: ['#ff6b35', '#f6ede4', '#b8481f', '#2b140b'].map((color, i) => <rect key={color} x={-100 + i * 50} y="-37" width="50.5" height="74" fill={color} />),
    },
    {
        id: 'pattern', x: 485, y: 261, from: ['-225px', '30px', '18deg'],
        before: <><rect x="-55" y="-51" width="110" height="102" fill="#472a66" />{[-28, 0, 28].flatMap((x) => [-26, 0, 26].map((y) => <circle key={`${x} ${y}`} cx={x} cy={y} r="7" fill="#c79bff" />))}</>,
        after: <><rect x="-55" y="-51" width="110" height="102" fill="#2b140b" /><path d="M-55 51 A55 51 0 0 1 0 0 V51 Z M0 0 A55 51 0 0 1 55 -51 V0 Z" fill="#ff6b35" /><path d="M-55 0 A55 51 0 0 1 0 -51 V0 Z M0 51 A55 51 0 0 1 55 0 V51 Z" fill="#f6ede4" /></>,
    },
    {
        id: 'product', x: 365, y: 205, from: ['-20px', '-30px', '13deg'],
        before: <><rect x="-55" y="-107" width="110" height="214" fill="#15405f" /><path d={BOTTLE} fill="#7cc4ee" /><rect x="-32" y="4" width="64" height="34" fill="#fff" /></>,
        after: <><rect x="-55" y="-107" width="110" height="214" fill="#ff6b35" /><path d={BOTTLE} fill="#f6ede4" /><rect x="-32" y="4" width="64" height="34" fill="#2b140b" /></>,
    },
    {
        id: 'type', x: 485, y: 149, from: ['36px', '-26px', '-11deg'],
        before: <><rect x="-55" y="-51" width="110" height="102" fill="#e9d9b8" /><text y="23" textAnchor="middle" fontSize="70" fontStyle="italic" fontFamily="Georgia, serif" fill="#c2357a">Hi</text></>,
        after: <><rect x="-55" y="-51" width="110" height="102" fill="#f6ede4" /><text y="25" textAnchor="middle" fontSize="70" fontWeight="700" fontFamily="'Space Grotesk', sans-serif" fill="#2b140b">Hi</text></>,
    },
];

const DROPPED = [
    { id: 'scribble', x: 262, y: 122, turn: '9deg', w: 104, h: 84, look: <><rect x="-52" y="-42" width="104" height="84" fill="#1d5552" /><path d="M-36 14 C-24 -34 -14 34 -2 -6 S16 -30 20 8 S34 20 38 -14" fill="none" stroke="#8fe0d6" strokeWidth="6" /></> },
    { id: 'note', x: 452, y: 218, turn: '-8deg', w: 92, h: 92, look: <><rect x="-46" y="-46" width="92" height="92" fill="#f2d64b" /><text className="card-front-type" y="25" textAnchor="middle" fontSize="84" fill="#5a4a00">?</text></> },
    { id: 'burst', x: 436, y: 104, turn: '14deg', w: 100, h: 80, look: <><rect x="-50" y="-40" width="100" height="80" fill="#5b1f2a" /><path d="M0 -32 L8 -11 L30 -14 L14 3 L24 24 L2 14 L-18 28 L-13 5 L-32 -6 L-10 -11 Z" fill="#ff8fa3" /></> },
];

/** A pile of clashing ideas: the wrong ones are crossed out and dropped, the rest line up and turn into one look. */
export function OneLook() {
    return (
        <svg className="card-front" viewBox="0 0 640 360" aria-hidden="true">
            <g transform="translate(320 180) scale(1.18) translate(-320 -205)">
            {KEPT.map(({ id, x, y, from, before, after }, i) => (
                <g key={id} transform={`translate(${x} ${y})`}>
                    <g className="ol-kept" style={{ '--x': from[0], '--y': from[1], '--r': from[2], ...at(i * 0.16) }}>
                        {before}
                        <g className="ol-after" style={at(i * 0.16)}>{after}</g>
                    </g>
                </g>
            ))}
            {DROPPED.map(({ id, x, y, turn, w, h, look }, i) => (
                <g key={id} transform={`translate(${x} ${y})`}>
                    <g className="ol-dropped" style={{ '--r': turn, ...at(i * 0.45) }}>
                        {look}
                        <path className="ol-cross" style={at(i * 0.45)} d={`M${-w / 2 + 10} ${-h / 2 + 10} L${w / 2 - 10} ${h / 2 - 10} M${w / 2 - 10} ${-h / 2 + 10} L${-w / 2 + 10} ${h / 2 - 10}`} fill="none" stroke="#fff" strokeWidth="7" />
                    </g>
                </g>
            ))}
            <g transform="translate(320 205)">
                <path className="ol-frame" d="M-234 -95 V-121 H-208 M208 -121 H234 V-95 M234 95 V121 H208 M-208 121 H-234 V95" fill="none" stroke="var(--accent-amber)" strokeWidth="3" />
            </g>
            </g>
        </svg>
    );
}
