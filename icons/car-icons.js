// Side-view car drawings, one per body type, painted in any colour.
//
//   import { carSvg, colourHex } from './car-icons.js';
//   el.innerHTML = carSvg('SUV', 'red');        // a red SUV
//   el.innerHTML = carSvg('Hatchback', '#c0c0c0');
//
// carSvg(bodyType, colour, { title }) returns an <svg> string. bodyType is one of the body types in
// data/body-types.json (any case); anything else draws a plain sedan. colour is a JPJ colour word
// from data/colours.json ("red", "silver", "light blue" -> blue), an English name, or a #hex. The
// car faces right. The paint has a thin outline so white and silver cars still show on white.
// colour 'currentColor' paints it with the CSS colour of the element it sits in (icons/svg/ uses it).
// MIT licence (see LICENSE).

export const COLOURS = {
    white: '#ffffff', grey: '#808080', gray: '#808080', silver: '#c0c0c0', red: '#c62828', black: '#111111',
    blue: '#1e40af', navy: '#1e2a5a', brown: '#7b4a2a', maroon: '#800000', green: '#2e7d32', orange: '#ef6c00',
    gold: '#d4af37', purple: '#6a1b9a', yellow: '#f9c80e', pink: '#e91e63', beige: '#e8dcc0', titanium: '#878681',
    bronze: '#9c6b30',
};

/** A colour word ("red", "Pearl White", "#fff") to a #hex, or null when it is not one we know. */
export function colourHex(colour) {
    const s = String(colour || '').trim().toLowerCase();
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) return s;
    const words = s.split(/[^a-z]+/).filter(Boolean);
    for (let i = words.length - 1; i >= 0; i--) if (COLOURS[words[i]]) return COLOURS[words[i]];
    return null;
}

// Each shape: the paint (body), the glass, the wheels [x, y, r], and where the lights sit.
// viewBox is 0 0 120 46; the ground is at y = 45.
const SHAPES = {
    sedan: {
        body: 'M8,34 L8,27 Q9,23 16,22 L34,20 L46,11 Q48,10 52,10 L76,10 Q80,10 83,12 L94,20 L108,22 Q114,23 114,28 L114,34 Q114,36 112,36 L100,36 A8,8 0 0 0 84,36 L36,36 A8,8 0 0 0 20,36 L10,36 Q8,36 8,34 Z',
        glass: ['M38,20 L47.5,12.5 L63,12.5 L63,20 Z', 'M66,20 L66,12.5 L78,12.5 Q81,12.5 83,14 L91,20 Z'],
        wheels: [[28, 37, 6.5], [92, 37, 6.5]], head: [111, 25], tail: [9.5, 26],
    },
    hatchback: {
        body: 'M14,34 L14,24 Q14,21 17,19 L24,12 Q26,10 30,10 L66,10 Q70,10 73,12 L84,20 L101,22 Q108,23 108,28 L108,34 Q108,36 106,36 L96,36 A8,8 0 0 0 80,36 L42,36 A8,8 0 0 0 26,36 L16,36 Q14,36 14,34 Z',
        glass: ['M19.5,19.5 L26.5,12.5 L47,12.5 L47,20 Z', 'M50,20 L50,12.5 L66,12.5 Q69,12.5 71,14 L79,20 Z'],
        wheels: [[34, 37, 6.5], [88, 37, 6.5]], head: [105, 25], tail: [15.5, 23],
    },
    suv: {
        body: 'M8,32 L8,14 Q8,8 14,7 L74,6 Q78,6 81,8 L90,17 L108,19 Q114,20 114,26 L114,32 Q114,34 112,34 L102,34 A10,10 0 0 0 82,34 L40,34 A10,10 0 0 0 20,34 L10,34 Q8,34 8,32 Z',
        glass: ['M13,17 L13,11 Q13,9.5 15,9.5 L42,9.5 L42,17 Z', 'M45,17 L45,9.5 L60,9.5 L60,17 Z', 'M63,17 L63,9.5 L74,9.5 Q77,9.5 79,11 L85.5,17 Z'],
        wheels: [[30, 37, 8], [92, 37, 8]], head: [111, 22.5], tail: [9.5, 19], rails: true,
    },
    mpv: {
        body: 'M8,35 L8,12 Q8,6 15,6 L72,6 Q77,6 80,9 L100,20 L108,22 Q114,23 114,28 L114,35 Q114,37 112,37 L100,37 A8.5,8.5 0 0 0 83,37 L37,37 A8.5,8.5 0 0 0 20,37 L10,37 Q8,37 8,35 Z',
        glass: ['M13,19 L13,10.5 Q13,9 15,9 L36,9 L36,19 Z', 'M39,19 L39,9 L58,9 L58,19 Z', 'M61,19 L61,9 L72,9 Q75,9 77,11 L92,19 Z'],
        wheels: [[28.5, 38, 7], [91.5, 38, 7]], head: [111, 26], tail: [9.5, 20],
    },
    pickup: {
        body: 'M6,34 L6,20 L46,20 L48,8 Q49,6 52,6 L76,6 Q80,6 82,8 L92,18 L108,20 Q114,21 114,27 L114,34 Q114,36 112,36 L100,36 A8.5,8.5 0 0 0 83,36 L36,36 A8.5,8.5 0 0 0 19,36 L8,36 Q6,36 6,34 Z',
        glass: ['M52,17 L52,9 L64,9 L64,17 Z', 'M67,17 L67,9 L77,9 Q79,9 81,11 L88,17 Z'],
        wheels: [[27.5, 37, 7], [91.5, 37, 7]], head: [111, 24], tail: [7.5, 24], bed: 'M8,23 L45,23',
    },
    van: {
        body: 'M6,35 L6,8 Q6,4 10,4 L86,4 Q91,4 93,8 L100,18 L109,20 Q114,21 114,27 L114,35 Q114,37 112,37 L101,37 A9,9 0 0 0 83,37 L35,37 A9,9 0 0 0 17,37 L8,37 Q6,37 6,35 Z',
        glass: ['M11,17 L11,8 L40,8 L40,17 Z', 'M43,17 L43,8 L70,8 L70,17 Z', 'M73,17 L73,8 L88,8 Q90,8 91,10 L96,17 Z'],
        wheels: [[26, 38, 7.5], [92, 38, 7.5]], head: [111, 24], tail: [7.5, 22],
    },
    coupe: {
        body: 'M8,33 L8,27 Q9,24 15,23 L30,21 Q40,12 56,11 L70,11 Q76,11 82,15 L92,21 L108,23 Q114,24 114,29 L114,33 Q114,35 112,35 L100,35 A8,8 0 0 0 84,35 L36,35 A8,8 0 0 0 20,35 L10,35 Q8,35 8,33 Z',
        glass: ['M36,21 Q44,14 56,13.5 L62,13.5 L62,21 Z', 'M65,21 L65,13.5 L70,13.5 Q75,13.5 79,16 L87,21 Z'],
        wheels: [[28, 36, 6.5], [92, 36, 6.5]], head: [111, 26], tail: [9.5, 27],
    },
    convertible: {
        body: 'M8,33 L8,26 Q9,23 15,22 L104,22 Q114,23 114,28 L114,33 Q114,35 112,35 L100,35 A8,8 0 0 0 84,35 L36,35 A8,8 0 0 0 20,35 L10,35 Q8,35 8,33 Z',
        glass: ['M74,22 L80.5,13 L82.5,13 L78,22 Z'],
        wheels: [[28, 36, 6.5], [92, 36, 6.5]], head: [111, 25], tail: [9.5, 25],
        extras: '<rect x="16" y="18.5" width="17" height="4" rx="2" fill="#2b2b2b"/><rect x="49" y="15.5" width="4" height="7" rx="1.5" fill="#2b2b2b"/><rect x="62" y="15.5" width="4" height="7" rx="1.5" fill="#2b2b2b"/>',
    },
    wagon: {
        body: 'M8,34 L8,15 Q8,11 13,10 L76,10 Q80,10 83,12 L94,20 L108,22 Q114,23 114,28 L114,34 Q114,36 112,36 L100,36 A8,8 0 0 0 84,36 L36,36 A8,8 0 0 0 20,36 L10,36 Q8,36 8,34 Z',
        glass: ['M13,20 L13,13.5 Q13,12.5 15,12.5 L40,12.5 L40,20 Z', 'M43,20 L43,12.5 L63,12.5 L63,20 Z', 'M66,20 L66,12.5 L78,12.5 Q81,12.5 83,14 L91,20 Z'],
        wheels: [[28, 37, 6.5], [92, 37, 6.5]], head: [111, 25], tail: [9.5, 20],
    },
};
export const BODY_TYPES = ['Sedan', 'Hatchback', 'SUV', 'MPV', 'Pickup', 'Van', 'Coupe', 'Convertible', 'Wagon'];

const escAttr = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** An <svg> string of a car of this body type in this colour. */
export function carSvg(bodyType, colour, { title } = {}) {
    const type = String(bodyType || '').toLowerCase();
    const s = SHAPES[type] || SHAPES.sedan;
    const paint = colour === 'currentColor' ? colour : colourHex(colour) || '#9ca3af';
    const label = title ?? [String(colour || '').trim(), SHAPES[type] ? bodyType : 'car'].filter(Boolean).join(' ');
    const parts = [
        `<ellipse cx="60" cy="44.5" rx="54" ry="1.6" fill="#000" opacity=".14"/>`,
        `<path d="${s.body}" fill="${paint}" stroke="#000" stroke-opacity=".38" stroke-width=".9" stroke-linejoin="round"/>`,
        s.rails ? `<rect x="18" y="4.6" width="52" height="1.6" rx=".8" fill="#2b2b2b"/>` : '',
        s.bed ? `<path d="${s.bed}" stroke="#000" stroke-opacity=".35" stroke-width="1.2"/>` : '',
        ...s.glass.map((d) => `<path d="${d}" fill="#1f2a37" fill-opacity=".82"/>`),
        s.extras || '',
        `<ellipse cx="${s.head[0]}" cy="${s.head[1]}" rx="2.2" ry="1.4" fill="#fff5cc" stroke="#000" stroke-opacity=".25" stroke-width=".5"/>`,
        `<rect x="${s.tail[0] - 1}" y="${s.tail[1] - 1.6}" width="2.2" height="3.2" rx=".8" fill="#c81e1e"/>`,
        ...s.wheels.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1f2328"/><circle cx="${x}" cy="${y}" r="${(r * 0.5).toFixed(2)}" fill="#a3a9b3"/><circle cx="${x}" cy="${y}" r="${(r * 0.16).toFixed(2)}" fill="#4b5058"/>`),
    ];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 46" role="img" aria-label="${escAttr(label)}"><title>${escAttr(label)}</title>${parts.join('')}</svg>`;
}
