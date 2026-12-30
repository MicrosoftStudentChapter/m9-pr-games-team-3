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
/* every job a mission can use: k = its object in the world, s = seconds to hold E */
const JOB = {
    parcel: { at: [667, 497], t: 'Take the delivery', w: 'front of Vyan Hall', s: 1 },
    maggi: { at: COS, t: 'Get Maggi', w: 'COS', s: 1 },
    coffee: { at: COS, t: 'Get cold coffee', w: 'COS', s: 0.9 },
    shots: { at: [642, 474], t: 'Collect the skyshots', w: 'Fete Area', s: 0.9 },
    guitar: { at: [667, 497], t: 'Pick up the guitar', w: 'Vyan Hall gate', s: 0.8 },
    match: { at: [690, 492], t: 'Find the matchbox', w: 'main road', s: 0.8 },
    dog: { at: [727, 509], t: 'Give the dog a biscuit', w: 'Nirvana corner', s: 0.8 },
    cctv: { at: [738, 545], t: 'Switch off the CCTV', w: 'Nirvana gate', s: 1 },
    notice: { at: [752, 555], t: 'Stick up the Makeathon poster', w: 'Nirvana gate', s: 1 },
    key: { at: [764, 551], t: "Take the guard's whistle", w: 'park bench', s: 0.8 },
    flag: { at: [784, 556], t: 'Pick up the MLSC flag', w: 'Nirvana path', s: 0.8 },
    sky: { at: FIRE, t: 'Burst the skyshot', w: 'Nirvana', s: 0.7 },
  },
  JOBS = Object.entries(JOB)
    .filter(([k]) => k !== 'sky')
    .map(([k, j]) => Object.assign(j, { k })),
  FINALE = Object.assign(JOB.sky, { k: 'sky' });
/* The missions a player can pick. par: a time that earns full speed points; from: where it starts, look: a point the player faces,
   jobs: one is picked from each row, guards: new walks for some guards (by their number in PATROL).
   Every mission ends with the skyshot. */
const MISSIONS = [
  {
    id: 'sky',
    par: 40,
    n: 'Skywalk Delivery',
    d: 'A parcel is waiting outside Vyan Hall. Come down from the Skywalk, grab a cycle and get it before the guards do.',
    w: 'Skywalk',
    from: [1000, 437],
    look: [960, 447],
    jobs: [['parcel'], ['match', 'dog'], ['cctv', 'notice', 'key', 'flag']],
    guards: {},
  },
  {
    id: 'hostel',
    par: 41,
    n: 'Hostel Breakout',
    d: 'Slip out of Tejas Hall, get food from COS, collect the skyshots and stay out of the torchlight.',
    w: 'Tejas Hall',
    from: START,
    look: [609, 540],
    jobs: [['maggi', 'coffee'], ['shots'], ['guitar', 'match', 'dog'], ['cctv', 'notice', 'key', 'flag']],
    guards: {},
  },
  {
    id: 'crew',
    par: 17,
    n: 'Stage Crew',
    d: 'Short run, many stops. Pack up the Makeathon stage and carry everything to Nirvana, right past the guards.',
    w: 'Makeathon stage',
    from: [672, 470],
    look: [650, 474],
    jobs: [['shots'], ['guitar', 'match'], ['dog'], ['cctv', 'notice'], ['key'], ['flag']],
    guards: {},
  },
];
let MS = MISSIONS[0],
  NJ = 3;
/* Score out of 1000, the same for every mission, so players of different missions can be ranked together:
   500 for tasks, 300 for speed (only if you finish), 200 for not being seen.
   150 of the task points come only with the skyshot, so whoever finishes is always above whoever does not. */
const points = (o) => {
  const m = msOf(o.m ?? 'hostel'),
    n = m.jobs.length + 1,
    k = (o.w ?? o.res === 'win') ? 1 : (0.7 * o.d) / n,
    fast = k === 1 ? clamp((ROUND - o.t) / (ROUND - m.par), 0, 1) : 0,
    quiet = clamp(1 - 0.25 * (o.sp ?? 0) - 0.04 * (o.ht ?? 0), 0, 1) * k;
  return {
    task: 500 * k,
    fast: 300 * fast,
    quiet: 200 * quiet,
    all: +(500 * k + 300 * fast + 200 * quiet).toFixed(1),
  };
};
const msOf = (id) => MISSIONS.find((m) => m.id === id) ?? MISSIONS[1];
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
    [917, 461],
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
    { hard: '1.25', snd: 'on', sens: '1', fx: 'auto', ev: 'off', tries: '2' },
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
