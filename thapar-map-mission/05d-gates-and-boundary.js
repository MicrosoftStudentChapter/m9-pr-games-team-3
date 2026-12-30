/* ---------- the edge of the campus: its walls, railings and three gates, set out from the view from above and from the street ---------- */
const EDGE = {
  // red brick with cream arches, south of the gate road and of the hostels
  arch: [
    [
      [1374, 634.5],
      [1330, 639.2],
      [1270, 648.2],
      [1210, 657.2],
      [1150, 665.4],
      [1090, 670.6],
      [1030, 678.6],
      [970, 688.4],
      [910, 697.2],
      [850, 704.4],
      [790, 712.4],
      [730, 719.6],
      [670, 727.4],
      [610, 735.4],
      [550, 742.6],
      [490, 750.6],
      [430, 757.8],
      [370, 765.6],
      [309, 770.4],
      [306.4, 768],
    ],
  ],
  // old red brick with a railing and razor wire, along Bhadson Road
  brick: [
    [
      [1302.2, 346],
      [1297.4, 395],
      [1296.4, 425],
      [1302.6, 450],
      [1315, 480],
      [1333, 518],
      [1349, 551],
      [1362.6, 581],
      [1369.6, 603],
    ],
  ],
  // iron railing on a low white wall, either side of the main gate
  iron: [
    [
      [1328, 90],
      [1323.6, 140],
      [1319.4, 190],
      [1313.6, 245],
      [1310.6, 280],
      [1308.6, 303.4],
    ],
    [
      [1303.9, 319],
      [1302.2, 346],
    ],
  ],
  // plastered wall with wire on top, along Ablowal Road
  plaster: [
    [
      [346, 338],
      [340.8, 259.5],
    ],
    [
      [340.2, 249.6],
      [337.6, 210],
      [338.4, 197],
      [360, 193.7],
      [420, 185.7],
      [480, 177.6],
      [540, 169.6],
      [600, 161.7],
      [660, 153.6],
      [720, 145.6],
      [780, 138],
      [840, 129.8],
      [900, 121.2],
      [960, 114.2],
      [1020, 105.5],
      [1100, 95.5],
      [1200, 85],
      [1327, 74],
      [1328, 90],
    ],
  ],
  // low red plaster wall, along the west road
  red: [
    [
      [287.4, 540.6],
      [284, 505],
      [280.6, 470],
      [277, 425],
      [273, 372],
      [270, 347],
      [346, 338],
    ],
    [
      [287.8, 553.4],
      [288, 570],
      [291, 600],
      [294.2, 630],
      [297, 664],
      [300.4, 692],
      [303, 725],
      [306.4, 768],
    ],
  ],
};
/* metres from the nearest campus wall */
const offWall = (x, z) => {
  let m = 1e9;
  for (const k in EDGE)
    for (const l of EDGE[k])
      for (let i = 1; i < l.length; i++) {
        const a = W2(l[i - 1]),
          b = W2(l[i]),
          dx = b.x - a.x,
          dz = b.z - a.z,
          t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
        m = Math.min(m, Math.hypot(a.x + dx * t - x, a.z + dz * t - z));
      }
  return m;
};
/* the wall pictures: [width in metres, painter] */
const WALLPIC = {
  arch: [3.4, (g, w, h) => brickArch(g, w, h, ['#96453b', '#833a32', '#a35347'], '#d6c8a2', 0.8, 0.12)],
  brick: [4.4, (g, w, h) => brickArch(g, w, h, ['#743a33', '#643029', '#824840'], '#8f826d', 0.42, 0.34)],
  plaster: [3.2, (g, w, h) => plasterPic(g, w, h, '#94877c', '#7a6c64', true)],
  red: [3.2, (g, w, h) => plasterPic(g, w, h, '#98564b', '#7a2f29', false)],
  white: [3, (g, w, h) => plasterPic(g, w, h, '#cfcabd', '#8f887a', false)],
  iron: [2.4, (g, w, h) => bars(g, w, h, 17, '#23262a', 0.16)],
  pale: [2.4, (g, w, h) => bars(g, w, h, 15, '#e9e5d8', 0.2)],
  green: [2, (g, w, h) => bars(g, w, h, 11, '#2f8a6c', 0.22)],
  slat: [2.5, slatPic],
  coil: [2.2, coilPic],
};
function stains(g, w, h, n, c) {
  g.save();
  g.filter = 'blur(5px)';
  for (let i = 0; i < n; i++) {
    const x = rnd() * w,
      low = rnd() < 0.4,
      l = h * (0.08 + rnd() * 0.3),
      r = w * (0.008 + rnd() * 0.035);
    g.globalAlpha = 0.35 + rnd() * 0.5;
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, low ? h : 0, low ? r * 3 : r, low ? l * 0.4 : l, 0, 0, 7);
    g.fill();
  }
  g.restore();
}
function brickArch(g, w, h, br, fill, top, dirt) {
  const bh = h / 22,
    bw = w / 13;
  g.fillStyle = '#6e5148';
  g.fillRect(0, 0, w, h);
  for (let r = 0; r < 22; r++)
    for (let c = -1; c < 14; c++) {
      g.fillStyle = br[Math.floor(rnd() * 3)];
      g.fillRect(c * bw + (r % 2 ? bw / 2 : 0) + 1, r * bh + 1, bw - 2, bh - 2);
    }
  // one arch to a panel, with a brick ring
  const m = w * 0.055,
    y0 = h * (1.02 - top),
    rise = h * 0.17,
    path = (e) => {
      g.beginPath();
      g.moveTo(m - e, h);
      g.lineTo(m - e, y0 + rise);
      g.quadraticCurveTo(w / 2, y0 - rise - e * 2, w - m + e, y0 + rise);
      g.lineTo(w - m + e, h);
      g.closePath();
    };
  path(w * 0.03);
  g.fillStyle = br[1];
  g.fill();
  path(0);
  g.save();
  g.clip();
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
  stains(g, w, h, 26, 'rgba(70,58,44,' + dirt + ')');
  g.restore();
  g.strokeStyle = 'rgba(40,14,10,.55)';
  g.lineWidth = 2;
  path(0);
  g.stroke();
  for (let i = 1; i < 26; i++) {
    const t = i / 26,
      x = lerp(m, w - m, t),
      y = y0 + rise - 4 * rise * t * (1 - t) * 0.98;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (t - 0.5) * 14, y - h * 0.06);
    g.stroke();
  }
  stains(g, w, h, 14, 'rgba(24,16,12,' + (0.2 + dirt) + ')');
}
function plasterPic(g, w, h, c, d, pier) {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(255,240,225,.05)' : 'rgba(40,24,20,.06)';
    const r = rnd() * w * 0.12;
    g.beginPath();
    g.ellipse(rnd() * w, rnd() * h, r, r * 0.6, rnd() * 3, 0, 7);
    g.fill();
  }
  if (pier) {
    g.fillStyle = 'rgba(40,26,24,.35)';
    g.fillRect(0, h * 0.3, w, h * 0.22);
    g.fillStyle = d;
    g.fillRect(w * 0.44, 0, w * 0.13, h);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(w * 0.57, 0, 3, h);
  } else {
    g.fillStyle = 'rgba(255,220,200,.13)';
    g.fillRect(0, 0, w, h * 0.16);
  }
  stains(g, w, h, 34, 'rgba(34,24,20,.4)');
  g.fillStyle = 'rgba(48,40,30,.4)';
  g.fillRect(0, h * 0.92, w, h);
}
function bars(g, w, h, n, c, rail) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = c;
  g.fillRect(0, h * rail, w, h * 0.035);
  g.fillRect(0, h * 0.88, w, h * 0.035);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n) * w,
      t = i % 8 === 0 ? 2.2 : 1;
    g.fillRect(x - w * 0.0052 * t, i % 8 === 0 ? 0 : h * 0.05, w * 0.0104 * t, h);
  }
}
/* the western gate: cream slats in a black frame, a square and a cross in the middle */
function slatPic(g, w, h) {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#d9c990';
  for (let i = 0; i < 15; i++) g.fillRect(((i + 0.5) / 15) * w - w * 0.025, h * 0.04, w * 0.05, h * 0.92);
  g.fillStyle = g.strokeStyle = '#1c1d20';
  for (const y of [0, 0.3, 0.68, 0.965]) g.fillRect(0, h * y, w, h * 0.035);
  for (const x of [0, 0.965]) g.fillRect(w * x, 0, w * 0.035, h);
  g.lineWidth = h * 0.026;
  const a = w * 0.32,
    b = h * 0.3,
    s = w * 0.36,
    t = h * 0.38;
  g.strokeRect(a, b, s, t);
  for (const k of [0, 1]) {
    g.beginPath();
    g.moveTo(a + s * k, b);
    g.lineTo(a + s * (1 - k), b + t);
    g.stroke();
  }
}
function coilPic(g, w, h) {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = '#8b8f94';
  g.lineWidth = h * 0.028;
  for (let i = -1; i < 9; i++) {
    g.beginPath();
    g.ellipse((i / 8) * w, h * 0.5, h * 0.52, h * 0.44, 0, 0, 7);
    g.stroke();
  }
}
/* the trees that line the edge: tall eucalyptus behind the brick wall, neem elsewhere, clipped ashokas at the main gate */
function edgeTrees(NEEM, EUC, PALM, ASH) {
  const side = (l, d, gap, f) => {
      for (let i = 1; i < l.length; i++) {
        const a = W2(l[i - 1]),
          b = W2(l[i]),
          L = Math.hypot(b.x - a.x, b.z - a.z);
        for (let s = gap / 2; s < L; s += gap * (0.7 + rnd() * 0.6)) {
          const o = d * (0.8 + rnd() * 0.5),
            k = s / L;
          f(lerp(a.x, b.x, k) - ((b.z - a.z) / L) * o, lerp(a.z, b.z, k) + ((b.x - a.x) / L) * o);
        }
      }
    },
    put3 = (L, s, pave) => (x, z) => {
      if (
        surf(x, z, 2) > -1.5 ||
        surf(x, z, 1) > -0.8 ||
        (!pave && surf(x, z, 3) > -0.6) ||
        surf(x, z, 4) > -0.8 ||
        nearSol(x, z, 1.4)
      )
        return;
      if (TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 2.6)) return;
      const q = { x, z, s: s * (0.85 + rnd() * 0.35), a: rnd() * 6.28, t: 0.95 + rnd() * 0.2 };
      L.push(q);
      TREES.push(q);
    };
  for (const d of [2.2, 6]) side(EDGE.brick[0], d, 6, put3(EUC, 1.15, d < 3));
  side(EDGE.iron[0], 5, 11, put3(NEEM, 1.15));
  side(EDGE.plaster[1], 3.6, 10, put3(NEEM, 1));
  side(EDGE.plaster[1], 6, 24, put3(EUC, 1.05));
  side(EDGE.red[0], -4, 9, put3(NEEM, 0.9));
  side(EDGE.arch[0], -4, 13, put3(EUC, 1.05));
  // across Bhadson Road: a line of trees, then houses and gardens
  const far = [
    [1360, 90],
    [1350, 140],
    [1346, 190],
    [1340, 245],
    [1334, 300],
    [1328, 350],
    [1323, 395],
    [1324, 440],
    [1340, 480],
    [1358, 518],
    [1376, 556],
  ];
  side(far, -2, 9, put3(NEEM, 1.05));
  for (let i = 0; i < 150; i++) {
    const x = 1326 + rnd() * 92,
      y = 425 + rnd() * 145;
    if (x - 1326 > (y - 440) * 0.47 + 8) put3(rnd() < 0.2 ? EUC : NEEM, 1.05)(X(x), Z(y));
  }
  // the small tree on the island before the western gate
  const i = W2([284.5, 546.9]);
  NEEM.push({ x: i.x, z: i.z, s: 0.34, a: 1, t: 1 });
  // rows of ashokas inside the main gate
  for (const [a, b] of [
    [
      [1300, 318],
      [1296, 345],
    ],
    [
      [1300.5, 303],
      [1304.5, 280],
    ],
  ]) {
    const p = W2(a),
      q = W2(b);
    for (let k = 0; k <= 9; k++) {
      const x = lerp(p.x, q.x, k / 9),
        z = lerp(p.z, q.z, k / 9);
      if (surf(x, z, 2) > -0.6) continue;
      const o = { ...ASH[0], x, z, s: 0.95 + rnd() * 0.15, a: rnd() * 6 };
      ASH.push(o);
      TREES.push(o);
    }
  }
}
function campusEdge() {
  const part = {},
    /* an upright sheet between two points in metres */
    pane = (t, a, b, y0, y1, u0 = 0, u1) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        e = u1 ?? u0 + L / WALLPIC[t][0],
        k = t + '|' + Math.floor(a[0] / 200) + '|' + Math.floor(a[1] / 200),
        q = (part[k] ??= { v: [], uv: [] });
      quad(q.v, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);
      quad2(q.uv, u0, e);
    },
    quad2 = (o, a, b) => o.push(a, 0, b, 0, b, 1, a, 0, b, 1, a, 1),
    solid = (x, z, r, h, d = 0.4) => {
      const c = Math.cos(r),
        s = Math.sin(r);
      SOL.push({
        p: W3(
          [
            [-h, -d],
            [h, -d],
            [h, d],
            [-h, d],
          ].map(([u, v]) => [(x + u * c + v * s) / 1.28 + 800, (z - u * s + v * c) / 1.28 + 480]),
        ),
        x,
        z,
        r: Math.hypot(h, d) + 0.3,
      });
    },
    H = { arch: 2.15, brick: 1.75, plaster: 1.9, red: 1.8, iron: 0.6 },
    CAP = { arch: '#cbc4b4', brick: '#aca69a', plaster: '#7d706a', red: '#b8655a', iron: '#cfcabd' },
    /* one run of wall: both faces, a coping, and what stands on top */
    run = (t, l) => {
      const h = H[t],
        f = t === 'iron' ? 'white' : t;
      let u = 0;
      for (let j = 1; j < l.length; j++) {
        const A = W2(l[j - 1]),
          B = W2(l[j]),
          L = Math.hypot(B.x - A.x, B.z - A.z),
          n = Math.ceil(L / 12),
          r = Math.atan2(-(B.z - A.z), B.x - A.x),
          nx = ((B.z - A.z) / L) * 0.15,
          nz = (-(B.x - A.x) / L) * 0.15,
          st = L / n;
        for (let i = 0; i < n; i++) {
          const a = [lerp(A.x, B.x, i / n), lerp(A.z, B.z, i / n)],
            b = [lerp(A.x, B.x, (i + 1) / n), lerp(A.z, B.z, (i + 1) / n)],
            m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
            w = WALLPIC[f][0];
          for (const s of [-1, 1]) {
            const p = [a[0] + nx * s, a[1] + nz * s],
              q = [b[0] + nx * s, b[1] + nz * s];
            if (s < 0) pane(f, p, q, 0, h, u, u + st / w);
            else pane(f, q, p, 0, h, u, u + st / w);
          }
          ibox(m[0], h + 0.05, m[1], st + 0.1, 0.1, 0.42, CAP[t], r);
          if (t === 'brick') {
            pane('iron', a, b, h + 0.1, h + 0.95);
            pane('coil', a, b, h + 0.85, h + 1.45);
          }
          if (t === 'iron') {
            pane('iron', a, b, h, h + 1.6);
            pane('coil', a, b, h + 1.5, h + 2.05);
          }
          if (t === 'plaster')
            for (let k = 0; k < 3; k++) {
              const o = (k + 0.5) / 3,
                x = lerp(a[0], b[0], o),
                z = lerp(a[1], b[1], o);
              ibox(x, h + 0.35, z, 0.06, 0.6, 0.06, '#3a3836', r);
            }
          if (t === 'plaster')
            for (const y of [0.3, 0.6]) ibox(m[0], h + y, m[1], st, 0.018, 0.018, '#6d6a66', r);
          if (t === 'red' && !(i % 2)) ibox(a[0], h / 2 + 0.06, a[1], 0.4, h + 0.3, 0.4, '#9a4036', r);
          solid(m[0], m[1], r, st / 2);
          u += st / w;
        }
      }
      const e = W2(l[l.length - 1]),
        s = W2(l[0]);
      for (const q of [e, s]) ibox(q.x, h / 2 + 0.1, q.z, 0.46, h + 0.24, 0.46, CAP[t], 0);
    },
    /* a place to build in: u points out of the campus, v along the gate */
    at = (p, th) => {
      const g = W2(p),
        c = Math.cos(th),
        s = Math.sin(th);
      const Q = (u, v) => [g.x + u * c - v * s, g.z + u * s + v * c];
      return {
        Q,
        ry: -th,
        face: Math.PI / 2 - th,
        B: (u, y, v, w, h, d, col, em) => bxAt(Q(u, v)[0], y, Q(u, v)[1], w, h, d, col, -th, em),
        C: (u, y, v, a, b, h, col, n, em) => cyAt(Q(u, v)[0], y, Q(u, v)[1], a, b, h, col, n, em),
        S: (u, v, hu, hv) => solid(...Q(u, v), -th, hu, hv),
        T: (t, u, y, v, w, h, bg, fg, plain) =>
          boardAt(t, Q(u, v)[0], y, Q(u, v)[1], w, h, Math.PI / 2 - th, bg, fg, plain),
        L: (u, y, v, i = 24) => SRC.push({ x: Q(u, v)[0], y, z: Q(u, v)[1], c: '#ffe2b4', i }),
        G: (t, u0, v0, u1, v1, y0, y1, n = 1) => {
          pane(t, Q(u0, v0), Q(u1, v1), y0, y1, 0, n);
          const a = Q(u0, v0),
            b = Q(u1, v1);
          solid(
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2,
            Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
            Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
            0.14,
          );
        },
        /* four-sided tiled roof */
        R: (u, y, v, w, d, h, col) => {
          const g = new T.CylinderGeometry(0.04, 0.7071, h, 4, 1);
          g.rotateY(Math.PI / 4);
          g.scale(w, 1, d);
          g.rotateY(-th);
          g.translate(Q(u, v)[0], y + h / 2, Q(u, v)[1]);
          put(g, col);
        },
      };
    },
    lampPost = (k, u, v, h = 4.2) => {
      k.C(u, h / 2, v, 0.05, 0.07, h, '#8b8f8c', 8);
      k.C(u, h + 0.12, v, 0.34, 0.1, 0.24, '#d8cfae', 8);
      k.C(u, h - 0.03, v, 0.12, 0.12, 0.12, '#fff0cc', 8, 1);
      k.L(u, h - 0.2, v, 26);
      const q = k.Q(u, v);
      POSTS.push({ x: q[0], z: q[1], r: 0.2 });
    };
  for (const t in EDGE) for (const l of EDGE[t]) run(t, l);

  // Main Gate on Bhadson Road, beside TSLAS: a flat-roofed guard room, two iron leaves and a black granite block
  {
    const k = at([1306, 311], 0.245),
      W = '#d3cdc0',
      D = '#2a2c30';
    // guard room, its canopy over a small walking gate
    k.B(-0.5, 1.45, 6.9, 3.4, 2.9, 0.22, W);
    k.B(-2.1, 1.45, 5.6, 0.22, 2.9, 2.6, W);
    k.B(-0.5, 1.45, 4.3, 0.55, 2.9, 0.55, W);
    k.B(1.05, 1.45, 6.6, 0.5, 2.9, 0.9, W);
    k.B(-0.3, 3.05, 5.5, 4.6, 0.26, 4.4, '#b9b3a7');
    k.B(-0.3, 3.2, 5.5, 4.4, 0.06, 4.2, '#8f897d');
    k.B(-1.2, 1.1, 5.7, 1.2, 1.1, 1.5, '#4d5a60');
    k.S(-0.5, 5.6, 1.9, 1.6);
    k.G('iron', 1.05, 4.5, 1.05, 6.2, 0.1, 1.9, 0.7);
    k.L(1.4, 2.7, 5.4, 26);
    // the leaf by the guard room is shut, the other stands open
    k.G('iron', 0.4, 4.05, 0.4, 0.6, 0.1, 2.3, 1.4);
    k.G('iron', 0.4, -3.9, -3.2, -4.3, 0.1, 2.3, 1.4);
    for (const v of [4.05, 0.62]) k.B(0.4, 1.2, v, 0.1, 2.4, 0.1, D);
    k.B(0.4, 1.2, -3.9, 0.14, 2.4, 0.14, D);
    // granite block on a pale plinth
    k.B(0.4, 0.4, -5.7, 3.2, 0.8, 3.2, '#cbbfa6');
    k.B(0.4, 2.0, -5.7, 1.9, 2.5, 1.9, '#17181b');
    k.B(0.4, 3.3, -5.7, 2.15, 0.12, 2.15, '#26282c');
    k.S(0.4, -5.7, 1.6, 1.6);
    k.T('THAPAR INSTITUTE', 1.37, 2.62, -5.7, 1.7, 0.3, '#17181b', '#cfae62', true);
    k.T('OF ENGINEERING', 1.37, 2.3, -5.7, 1.7, 0.28, '#17181b', '#cfae62', true);
    k.T('& TECHNOLOGY', 1.37, 1.98, -5.7, 1.7, 0.28, '#17181b', '#cfae62', true);
    // notice boards on the railing
    k.T('AVANTHA CENTRE FOR', 1.7, 1.85, -12.6, 4.2, 0.5, '#d6d8d8', '#36517e', true);
    k.T('INDUSTRIAL RESEARCH & DEVELOPMENT', 1.7, 1.37, -12.6, 4.2, 0.46, '#d6d8d8', '#36517e', true);
    k.T('SAI LABS', 1.72, 2.75, -13, 2, 0.6, '#eef2ee', '#1f7a4c');
    k.T('TSLAS', 1.4, 2.75, -8.6, 1.3, 0.42, '#f3efe6', '#b0452c');
    for (const v of [-10.5, -14.7]) k.C(1.62, 1.3, v, 0.05, 0.05, 2.6, '#6c7074', 8);
    for (const v of [9.8, -9.9, -16]) lampPost(k, 3.2, v);
    // the white speed-check board just inside
    k.B(-3.4, 0.8, 2.6, 0.06, 0.7, 1.9, '#e6e4dc');
    for (const v of [1.7, 3.5]) k.B(-3.4, 0.4, v, 0.06, 0.8, 0.06, '#c9c6bc');
  }

  // the old gate at Jail Chowk: two red booths with tiled roofs, white leaves, a barrier and the name wall
  {
    const k = at([1377, 629], 0.16),
      R = '#a52a2a',
      Y = '#d8c896',
      P = '#e9e5d8';
    for (const s of [-1, 1]) {
      const v = s * 5.7;
      k.B(0, 1.25, v, 2.5, 2.5, 2.3, R);
      k.B(1.27, 0.62, v, 0.06, 1.05, 1.5, Y);
      k.B(1.28, 1.72, v, 0.06, 1.05, 1.5, '#39474f');
      k.B(1.32, 1.9, v + 0.35, 0.03, 0.42, 0.4, '#e8e8e0');
      k.B(0, 1.72, v - s * 1.17, 1.4, 1, 0.06, '#39474f');
      k.R(0, 2.5, v, 3.5, 3.3, 0.85, '#b5433a');
      k.S(0, v, 1.3, 1.2);
      k.L(1.6, 2.3, v, 24);
      // open leaves on wheels, folded back along the road
      k.G('pale', -1.2, s * 4.35, -4.9, s * (s > 0 ? 4.1 : 2.4), 0.12, 2.3, 1.5);
      k.B(-1.2, 1.2, s * 4.4, 0.16, 2.4, 0.16, P);
    }
    // barrier, lifted
    {
      const q = k.Q(2.2, -4.3);
      k.B(2.2, 0.55, -4.3, 0.36, 1.1, 0.36, '#c4553a');
      for (let i = 0; i < 9; i++)
        bxAt(
          q[0] + 0.03 * i,
          1.2 + i * 0.6,
          q[1] + 0.02 * i,
          0.09,
          0.6,
          0.09,
          i % 2 ? '#d1c6b8' : '#c03a2c',
          k.ry,
        );
      POSTS.push({ x: q[0], z: q[1], r: 0.35 });
    }
    // walking gate and the pass office
    k.B(-0.4, 1.4, -9.7, 3.4, 2.8, 4, '#cdbd94');
    k.B(-0.2, 2.95, -9.7, 4.4, 0.55, 4.6, '#7a4a42');
    k.B(1.33, 1.6, -9.9, 0.06, 1.3, 2.2, '#2f3a42');
    k.B(1.7, 0.6, -9.9, 0.5, 1.2, 2.4, '#a9b4b4');
    k.B(1.55, 1.95, -8.2, 0.4, 0.45, 0.7, '#e6e6e0');
    k.S(-0.4, -9.7, 1.8, 2);
    k.L(2, 2.5, -9.9, 24);
    // name wall: black panel in a red frame with a raised middle, inside a planted bed
    const c = -18.6,
      n = 44;
    for (let i = 0; i < n; i++) {
      const o = ((i + 0.5) / n) * 2 - 1,
        h = 2.35 + (Math.abs(o) < 0.62 ? Math.sqrt(1 - (o / 0.62) ** 2) * 0.75 : 0);
      k.B(1, h / 2 + 0.3, c + o * 5.2, 0.5, h, 10.4 / n + 0.01, R);
      if (Math.abs(o) < 0.93)
        k.B(1.24, h / 2 + 0.42, c + o * 5.2, 0.06, h - 0.62, 10.4 / n + 0.01, '#15161a');
    }
    k.S(1, c, 0.5, 5.3);
    k.T('THAPAR TECHNOLOGY CAMPUS', 1.29, 2.1, c, 8.2, 0.62, '#15161a', '#e2ab3c', true);
    k.T('THAPAR INSTITUTE OF ENGINEERING & TECHNOLOGY', 1.29, 1.55, c, 8.6, 0.4, '#15161a', '#e2ab3c', true);
    k.T('THAPAR POLYTECHNIC COLLEGE', 1.29, 1.12, c, 5.6, 0.4, '#15161a', '#e2ab3c', true);
    k.L(3, 1.2, c, 30);
    // the bed: soil, low red kerb, white railing round the corner, hedge and shrubs
    k.B(3.2, 0.2, c, 4.6, 0.4, 12.4, '#5c4a36');
    k.B(5.55, 0.3, c, 0.3, 0.6, 12.8, R);
    for (const s of [-1, 1]) k.B(3.2, 0.3, c + s * 6.3, 4.8, 0.6, 0.3, R);
    k.G('pale', 5.55, c + 6.3, 5.55, c - 6.3, 0.6, 1.5, 6);
    for (const s of [-1, 1]) k.G('pale', 0.9, c + s * 6.3, 5.55, c + s * 6.3, 0.6, 1.5, 2);
    for (let i = 0; i < 34; i++) {
      const v = c - 5.6 + rnd() * 11.2,
        u = i < 20 ? 2 + rnd() * 0.5 : 3 + rnd() * 1.8,
        r = 0.18 + rnd() * 0.2,
        g = new T.IcosahedronGeometry(r, 1),
        q = k.Q(u, v);
      g.scale(1.3, 0.9, 1.3);
      g.translate(q[0], 0.36 + r * 0.45, q[1]);
      put(g, ['#3f6b2c', '#527f35', '#345a28'][i % 3]);
    }
    k.S(3.3, c, 2.6, 6.4);
    // zebra crossing, rumble strip and striped kerbs
    for (let i = 0; i < 9; i++) k.B(8.2, 0.03, -4.4 + i * 1.1, 2.6, 0.02, 0.55, '#dcdad0');
    for (let i = 0; i < 12; i++)
      k.B(5.2, 0.05, -4.2 + i * 0.77, 0.4, 0.06, 0.5, i % 2 ? '#26262a' : '#d9a92c');
    for (let i = 0; i < 12; i++)
      k.B(6.4 + i * 0.32, 0.1, 6 + i * 0.93, 0.3, 0.22, 0.95, i % 2 ? '#202226' : '#dedcd4');
    for (let i = 0; i < 14; i++) k.B(7.4, 0.1, -10.5 - i, 0.3, 0.22, 0.98, i % 2 ? '#202226' : '#dedcd4');
    for (const [u, v] of [
      [4, 9],
      [6.6, -11.6],
    ])
      lampPost(k, u, v, 4.6);
    // the railing north of the name wall, down to the brick wall
    const a = k.Q(1, c - 5.3),
      b = W2([1369.6, 603]);
    pane('iron', a, [b.x, b.z], 0, 2.2);
    solid(
      (a[0] + b.x) / 2,
      (a[1] + b.z) / 2,
      Math.atan2(-(b.z - a[1]), b.x - a[0]),
      Math.hypot(b.x - a[0], b.z - a[1]) / 2,
    );
    // wire fence in the trees south of the gate
    const w = [
      [1378, 637.5],
      [1383, 664],
      [1391, 706],
      [1402, 748],
    ];
    for (let i = 1; i < w.length; i++) {
      const p = W2(w[i - 1]),
        q = W2(w[i]);
      pane('iron', [p.x, p.z], [q.x, q.z], 0, 1.7);
      solid(
        (p.x + q.x) / 2,
        (p.z + q.z) / 2,
        Math.atan2(-(q.z - p.z), q.x - p.x),
        Math.hypot(q.x - p.x, q.z - p.z) / 2,
        0.2,
      );
    }
  }

  // Western Gate: no arch, a red guard hut between two double gates of cream slats
  {
    const k = at([287.6, 547], Math.PI + 0.02),
      R = '#a8483a',
      D = '#1d1e21';
    k.B(0, 1.25, 0, 2.3, 2.5, 2.3, R);
    k.B(1.17, 1.6, 0, 0.06, 0.95, 1.1, '#33414a');
    k.R(0, 2.5, 0, 3.4, 3.4, 1.15, '#a9563f');
    k.S(0, 0, 1.2, 1.2);
    k.L(1.8, 2.4, 0, 30);
    for (const s of [-1, 1]) {
      k.G('slat', 0, s * 1.2, 0, s * 2.35, 0.1, 2, 0.5);
      k.B(0, 1.2, s * 2.45, 0.24, 2.4, 0.24, D);
      k.B(0, 1.2, s * 7.8, 0.28, 2.5, 0.28, D);
      if (s > 0) {
        k.G('slat', 0, 2.55, 0, 5.1, 0.1, 2.2);
        k.G('slat', 0, 5.15, 0, 7.7, 0.1, 2.2);
      } else {
        k.G('slat', 0, -7.7, 0, -5.15, 0.1, 2.2);
        k.G('slat', 0, -2.55, -2.5, -2.7, 0.1, 2.2);
      }
    }
    k.B(0.2, 1.75, 2.45, 0.05, 0.5, 0.4, '#e6e4da');
    // kerbed island with a small tree in front, twin lamp behind
    k.C(4, 0.12, 0, 1.6, 1.7, 0.26, '#b9b2a4', 18);
    k.C(4, 0.27, 0, 1.4, 1.4, 0.06, '#5a4a34', 18);
    const q = k.Q(4, 0);
    POSTS.push({ x: q[0], z: q[1], r: 1.7 });
    k.C(-3, 3.6, 0, 0.07, 0.1, 7.2, '#8d9296', 8);
    for (const s of [-1, 1]) {
      k.B(-3, 7.2, s * 0.8, 0.08, 0.08, 1.6, '#8d9296');
      k.B(-3, 7.14, s * 1.6, 0.3, 0.08, 0.6, '#fff2d0', 1);
    }
    k.L(-3, 7, 0, 34);
  }

  // the shut steel gate on the lane behind Ablowal Road
  {
    const a = W2([340.8, 259.5]),
      b = W2([340.2, 249.6]),
      m = [(a.x + b.x) / 2, (a.z + b.z) / 2],
      L = Math.hypot(a.x - b.x, a.z - b.z),
      r = Math.atan2(-(b.z - a.z), b.x - a.x);
    bxAt(m[0], 1.15, m[1], L, 2.1, 0.08, '#4d6f86', r);
    for (let i = 0; i <= 8; i++)
      bxAt(lerp(a.x, b.x, i / 8), 1.15, lerp(a.z, b.z, i / 8), 0.08, 2.2, 0.16, '#33495a', r);
    solid(m[0], m[1], r, L / 2);
  }
  // green pedestrian railing on the far side of Nabha Road
  {
    const l = [
      [850, 787],
      [915, 779.6],
      [1021, 768],
      [1090, 758.4],
      [1130, 752],
      [1175, 748],
      [1215, 752],
      [1252, 763],
    ];
    for (let i = 1; i < l.length; i++) {
      const a = W2(l[i - 1]),
        b = W2(l[i]);
      pane('green', [a.x, a.z], [b.x, b.z], 0, 1.1);
    }
  }
  // blue sheets behind the red wall, by the building site
  {
    const l = [
      [293, 604],
      [296.4, 634],
      [299, 660],
    ];
    for (let i = 1; i < l.length; i++) {
      const a = W2(l[i - 1]),
        b = W2(l[i]),
        n = 7,
        r = Math.atan2(-(b.z - a.z), b.x - a.x),
        L = Math.hypot(b.x - a.x, b.z - a.z) / n;
      for (let j = 0; j < n; j++)
        ibox(
          lerp(a.x, b.x, (j + 0.5) / n) - 0.9,
          2.5,
          lerp(a.z, b.z, (j + 0.5) / n),
          L - 0.05,
          1.7,
          0.05,
          j % 3 ? '#2f7396' : '#286384',
          r,
        );
    }
  }
  // houses in the gardens across Bhadson Road
  for (const [x, y, w, d, h, c] of [
    [1358, 468, 15, 20, 4.2, '#8d4a40'],
    [1372, 499, 9, 9, 3.6, '#cdbfa2'],
    [1402, 527, 38, 15, 7, '#b9b4aa'],
    [1376, 426, 16, 7, 3.6, '#d8cfbd'],
    [1411, 460, 14, 16, 7, '#c9c0ae'],
    [1404, 495, 16, 12, 4, '#d3cbbb'],
  ]) {
    ibox(X(x), h / 2, Z(y), w, h, d, c, 0.1);
    ibox(X(x), h + 0.2, Z(y), w + 1, 0.4, d + 1, shade(c, 0.85), 0.1);
    for (let i = 0; i < Math.floor(d / 3.4); i++)
      for (let f = 1.7; f < h - 0.8; f += 3.2)
        ibox(
          X(x) - (w / 2) * Math.cos(0.1),
          f,
          Z(y) + (w / 2) * Math.sin(0.1) + (i + 0.5) * 3.4 - d / 2,
          0.14,
          1.4,
          1.3,
          '#39434c',
          0.1,
        );
    solid(X(x), Z(y), 0.1, w / 2, d / 2);
  }
  // juice and snack carts outside the railing on Bhadson Road
  for (const [x, y, c, t] of [
    [1323.6, 180, '#e2c526', 'FRESH JUICE'],
    [1322.4, 196, '#d9d2c0', 'EGGS & SOUP'],
    [1320.6, 212, '#cf5a35', 'BANANA SHAKE'],
  ]) {
    const k = at([x, y], 0.1);
    k.B(0, 0.85, 0, 1.1, 0.7, 2.2, '#b9b6a8');
    k.B(0, 1.24, 0, 1.2, 0.08, 2.3, '#8a7a5c');
    k.B(0.2, 2.3, 0, 2, 0.08, 3, c);
    for (const u of [-0.5, 0.5]) for (const v of [-1, 1]) k.B(u, 1.7, v, 0.05, 1.2, 0.05, '#6d5a40');
    for (const v of [-0.8, 0.8]) k.C(0, 0.3, v, 0.28, 0.28, 0.5, '#2a2a2a', 12);
    for (let i = 0; i < 10; i++)
      k.B(
        -0.35 + (i % 2) * 0.4,
        1.36,
        -0.9 + Math.floor(i / 2) * 0.42,
        0.3,
        0.18,
        0.32,
        ['#d8842c', '#b5302a', '#d6c23a', '#5d8a3a'][i % 4],
      );
    k.T(t, 0.62, 0.85, 0, 2, 0.5, '#f0e8c8', '#8c2f26');
    k.S(0, 0, 0.7, 1.2);
  }
  // draw it all
  const mats = {};
  for (const key in part) {
    const t = key.split('|')[0],
      see = ['iron', 'pale', 'green', 'slat', 'coil'].includes(t);
    mats[t] ??= (() => {
      const c = cvs(512, 256, (g) => WALLPIC[t][1](g, 512, 256));
      c.wrapS = T.RepeatWrapping;
      c.anisotropy = 8;
      return new T.MeshStandardMaterial({
        map: c,
        roughness: see ? 0.55 : 0.92,
        side: see ? T.DoubleSide : T.FrontSide,
        alphaTest: t === 'slat' ? 0.2 : see ? 0.32 : 0,
      });
    })();
    const m = new T.Mesh(mesh3(part[key].v, part[key].uv), mats[t]);
    m.castShadow = m.receiveShadow = true;
    sc.add(m);
  }
}
