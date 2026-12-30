import * as T from 'three';
import {
  mergeGeometries,
  mergeVertices,
  toCreasedNormals,
} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { BLD, M1, M2, MW } from './data-mapdata.js';
import { TX } from './data-tex.js';
import { HUM } from './data-humans.js';
import { TREE } from './data-trees.js';
import { WOODS } from './data-woods.js';
/* Campus outlines, roads, paths and water traced from OpenStreetMap (c) OpenStreetMap contributors, ODbL. 1 map unit = 1.28 m. */
const S = 1.28,
  X = (x) => (x - 800) * S,
  Z = (y) => (y - 480) * S;
const $ = (i) => document.getElementById(i),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('sneakmission.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('sneakmission.' + k, JSON.stringify(v));
      } catch {}
    },
  };
/* ---------- easy to change ---------- */
const ROUND = 60,
  RUN = 13.6,
  CREEP = 6.4,
  CHASE = 12.4,
  RIDE = 19.5,
  STONES = 3,
  CUT = [20, 28],
  CUTLEN = 7;
const START = [609, 566],
  COS = [549, 482],
  FIRE = [832, 580],
  STAGE = [676, 452];
const PATROL = [
  // guards walk these routes
  {
    n: 'warden',
    p: [
      [596, 508],
      [622, 505],
    ],
    v: 3.4,
  },
  {
    p: [
      [566, 512],
      [645, 502],
    ],
    v: 4,
  },
  {
    p: [
      [560, 492],
      [536, 494],
    ],
    v: 3,
  },
  {
    p: [
      [660, 498],
      [722, 491],
    ],
    v: 4.2,
  },
  {
    p: [
      [650, 470],
      [705, 476],
      [690, 480],
    ],
    v: 4,
  },
  {
    p: [
      [748, 512],
      [761, 548],
    ],
    v: 3.6,
  },
  {
    p: [
      [790, 540],
      [812, 596],
      [780, 600],
    ],
    v: 3.4,
  },
];
/* jobs for the night: Maggi always, then one from each pair */
const JOBS = [
  [{ k: 'maggi', at: COS, t: 'Get Maggi', w: 'COS', s: 1 }],
  [
    { k: 'wood', at: [642, 474], t: 'Collect firewood', w: 'Fete Area', s: 1.1 },
    { k: 'guitar', at: [667, 497], t: 'Pick up the guitar', w: 'Vyan Hall gate', s: 1 },
  ],
  [
    { k: 'cctv', at: [738, 545], t: 'Switch off the CCTV', w: 'Nirvana gate', s: 1.2 },
    { k: 'key', at: [764, 551], t: "Take the guard's whistle", w: 'park bench', s: 1 },
  ],
];
const HIDES = [
  ['drum', 604, 526],
  ['bin', 619, 498],
  ['auto', 575, 494],
  ['tent', 600, 480],
  ['car', 566, 499],
  ['bin', 657, 488],
  ['tent', 690, 470],
  ['auto', 700, 499],
  ['drum', 722, 480],
  ['bin', 727, 520],
  ['tent', 789, 548],
  ['drum', 813, 566],
];
const CYCLES = [
    [611, 540],
    [553, 489],
    [672, 494],
    [742, 515],
  ],
  DOGS = [
    [628, 496],
    [728, 512],
  ],
  WAY = [
    START,
    [609, 512],
    [575, 498],
    COS,
    [600, 492],
    [642, 476],
    [667, 497],
    [733, 508],
    [738, 545],
    [737, 553],
    [746, 553],
    [764, 551],
    [800, 562],
    [818, 577],
    FIRE,
  ];
const BUSH = [
  [590, 512],
  [628, 508],
  [584, 492],
  [612, 490],
  [640, 510],
  [650, 488],
  [678, 500],
  [700, 486],
  [716, 503],
  [722, 494],
  [752, 530],
  [758, 546],
  [775, 557],
  [790, 561],
  [626, 480],
  [660, 478],
  [725, 476],
  [752, 588],
  [530, 490],
  [797, 578],
];
let cfg = Object.assign(
    { hard: '1', snd: 'on', sens: '1', fx: 'auto', ev: 'off', tries: '2' },
    store.get('cfg', {}),
  ),
  wins = store.get('wins', []),
  tries = store.get('tries', 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, k) => a + (b - a) * k,
  rnd = (
    (s) => () =>
      (s = (s * 16807) % 2147483647) / 2147483647
  )(4242),
  angd = (a, b) => {
    let d = (a - b) % 6.28319;
    if (d > 3.14159) d -= 6.28319;
    if (d < -3.14159) d += 6.28319;
    return d;
  },
  W2 = (p) => ({ x: X(p[0]), z: Z(p[1]) });
