/* ---------- campus details checked against the view from above: woods, roofs, pool, lawns, the town outside ---------- */
/* every tree outside Nirvana Park, where it really stands */
function woods(NEEM, EUC, ok) {
  for (let i = 0; i < WOODS.length; i += 2) {
    const x = X(WOODS[i]),
      z = Z(WOODS[i + 1]);
    if (!ok(x, z)) continue;
    const q = { x, z, s: 0.95 + rnd() * 0.55, a: rnd() * 6.28, t: 0.9 + rnd() * 0.3 };
    (rnd() < 0.13 ? EUC : NEEM).push(q);
    TREES.push(q);
  }
}
/* the same tree with a quarter of the leaves, each twice as big, for trees far away */
function farCrown(g) {
  const p = g.attributes.position,
    pick = (n, k) => {
      const a = g.attributes[n],
        o = [];
      for (let q = 0; q + 3 < a.count; q += 16)
        for (let j = 0; j < 4; j++) for (let c = 0; c < k; c++) o.push(a.getComponent(q + j, c));
      return o;
    },
    P = pick('position', 3),
    ix = [];
  for (let q = 0; q < P.length / 12; q++) {
    for (let c = 0; c < 3; c++) {
      const m = (P[q * 12 + c] + P[q * 12 + 3 + c] + P[q * 12 + 6 + c] + P[q * 12 + 9 + c]) / 4;
      for (let j = 0; j < 4; j++) P[q * 12 + j * 3 + c] = m + (P[q * 12 + j * 3 + c] - m) * 1.9;
    }
    ix.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3);
  }
  const f = new T.BufferGeometry();
  f.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  f.setAttribute('normal', new T.Float32BufferAttribute(pick('normal', 3), 3));
  f.setAttribute('uv', new T.Float32BufferAttribute(pick('uv', 2), 2));
  f.setAttribute('color', new T.Float32BufferAttribute(pick('color', 3), 3));
  f.setIndex(ix);
  return f;
}
/* a pitched roof: centre in map units, size in metres */
function gable(x, y, w, d, ry, y0, h, c) {
  const v = [],
    a = w / 2,
    b = d / 2;
  quad(v, [-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0]);
  quad(v, [a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, h, 0]);
  v.push(-a, 0, -b, -a, 0, b, -a, h, 0, a, 0, b, a, 0, -b, a, h, 0);
  const g = mesh3(v);
  g.rotateY(ry);
  g.translate(X(x), y0, Z(y));
  put(g, c);
}
function campusDetails() {
  const by = (i) => PB.find((b) => b.i === i);
  // Vyan Hall: orange tiles on the four wings, a flat slab in the middle
  const vy = by(30);
  for (const [x, y, w, d, r] of [
    [677, 529.4, 37, 14, 0.09],
    [703.5, 518.5, 33, 14, 0.74],
    [679.5, 586.4, 32, 14, 0.09],
    [712.5, 586.6, 33, 13, -0.46],
  ])
    gable(x, y, w, d, r, vy.h + 0.9, 3.4, '#e2603c');
  // C Block: one long tiled roof
  gable(1182, 501.6, 152, 14.5, 0.134, by(43).h + 0.7, 3.8, '#dc5f40');
  gable(1223, 500.5, 40, 22, 0.134, by(43).h + 0.6, 4.4, '#dc5f40');
  // rows of solar panels on the flat roofs
  for (const [i, gap] of [
    [33, 2.7],
    [32, 3],
    [42, 3],
    [37, 3.2],
    [77, 3],
    [108, 3.4],
    [118, 3.4],
    [39, 3.4],
    [1, 3.8],
    [3, 3.8],
    [46, 3.6],
    [57, 3.6],
    [121, 3.6],
    [29, 4],
  ]) {
    const b = by(i);
    if (!b) continue;
    const o = obb(b.p),
      K = Math.cos(o.ry),
      Q = Math.sin(o.ry),
      long = o.w > o.d;
    for (let u = -o.w / 2 + 2; u < o.w / 2 - 1; u += long ? 4.4 : gap)
      for (let v = -o.d / 2 + 2; v < o.d / 2 - 1; v += long ? gap : 4.4) {
        const x = o.x + u * K + v * Q,
          z = o.z - u * Q + v * K,
          R = 2.3;
        if (
          [0, 1.57, 3.14, 4.71].some(
            (a) => !inside(b.p, x + Math.cos(a + o.ry) * R, z + Math.sin(a + o.ry) * R),
          )
        )
          continue;
        if (
          b.hs.some((h) =>
            [0, 1.57, 3.14, 4.71].some((a) => inside(h, x + Math.cos(a) * R, z + Math.sin(a) * R)),
          )
        )
          continue;
        (ibox(x, b.h + 1, z, long ? 4 : 1.9, 0.07, long ? 1.9 : 4, '#1d2f52', o.ry, long ? -0.32 : 0),
          (b.sol = (b.sol || 0) + 1));
      }
  }
  // hostel towers: white water tanks in the corners and the low hall between the two wings
  for (const i of [0, 2, 4, 5, 10, 14]) {
    const b = by(i),
      xs = b.p.map((q) => q[0]),
      zs = b.p.map((q) => q[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      z0 = Math.min(...zs),
      z1 = Math.max(...zs);
    for (const [cx, cz] of [
      [x0 + 8, z0 + 12],
      [x1 - 8, z0 + 12],
      [x0 + 8, z1 - 14],
    ])
      for (let k = 0; k < 6; k++) {
        const x = cx + (k % 2) * 2.7 - 1.3,
          z = cz + Math.floor(k / 2) * 2.7;
        if (inside(b.p, x + 1.3, z) && inside(b.p, x - 1.3, z))
          cyAt(x, b.h + 1.7, z, 1.15, 1.15, 2.3, '#f1f1ee', 14);
      }
    const x = (x0 + x1) / 2 + 1,
      z = z1 - 9;
    if (!inside(b.p, x, z)) {
      bxAt(x, 2.2, z, 14, 4.4, 14, '#d9d2c2', 0.08);
      bxAt(x, 4.5, z, 15, 0.3, 15, '#e6e0d2', 0.08);
      bxAt(x, 1.5, z + 7.05, 8, 2.6, 0.12, '#2a3a46', 0.08);
      SOL.push({
        p: W3(
          [
            [-7, -7],
            [7, -7],
            [7, 7],
            [-7, 7],
          ].map(([u, v]) => [(x + u) / S + 800, (z + v) / S + 480]),
        ),
        x,
        z,
        r: 10,
      });
    }
  }
  const mat = (color, o = {}) =>
      new T.MeshStandardMaterial({
        color,
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        ...o,
      }),
    slab = (pts, m, y) => {
      const g = new T.ShapeGeometry(new T.Shape(pts.map(([a, b]) => new T.Vector2(X(a), -Z(b)))));
      g.rotateX(-Math.PI / 2);
      const q = new T.Mesh(g, m);
      q.position.y = y;
      q.receiveShadow = true;
      sc.add(q);
    };
  // swimming pool
  {
    const r = [
        [785.5, 412.5],
        [805.5, 409.5],
        [807.3, 421.5],
        [787.3, 424.5],
      ],
      w = mat('#2f9ed8', { roughness: 0.08, envMapIntensity: 1.2 });
    slab(
      [
        [783.6, 410.8],
        [806.9, 407.4],
        [809.3, 423],
        [786, 426.5],
      ],
      mat('#e8e4d8'),
      0.05,
    );
    slab(r, w, 0.09);
    for (let i = 1; i < 6; i++) {
      const k = i / 6;
      const a = [lerp(r[0][0], r[3][0], k), lerp(r[0][1], r[3][1], k)],
        b = [lerp(r[1][0], r[2][0], k), lerp(r[1][1], r[2][1], k)],
        L = Math.hypot(X(b[0]) - X(a[0]), Z(b[1]) - Z(a[1]));
      bxAt(
        X((a[0] + b[0]) / 2),
        0.12,
        Z((a[1] + b[1]) / 2),
        L,
        0.05,
        0.12,
        i % 2 ? '#e8e8e4' : '#d8483a',
        0.149,
      );
    }
    for (let i = 0; i < 4; i++) {
      const a = r[i],
        b = r[(i + 1) % 4],
        A = W2(a),
        B = W2(b),
        L = Math.hypot(B.x - A.x, B.z - A.z),
        ry = Math.atan2(-(B.z - A.z), B.x - A.x);
      bxAt((A.x + B.x) / 2, 0.14, (A.z + B.z) / 2, L + 0.6, 0.2, 0.6, '#f2f0ea', ry);
    }
    const o = r.map(W2);
    SOL.push({ p: W3(r), x: (o[0].x + o[2].x) / 2, z: (o[0].z + o[2].z) / 2, r: 17 });
  }
  // SBOP Lawns: the big sandy ground with cars at the top and chairs at the far end
  slab(
    [
      [1094, 593],
      [1101, 588],
      [1125, 587],
      [1127.5, 613],
      [1131, 648],
      [1099, 654],
      [1096.5, 630],
    ],
    mat('#c3a57c', { map: tex('plas', 1) }),
    0.03,
  );
  {
    const ch = [];
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 16; j++)
        if (rnd() < 0.8)
          ch.push({
            x: X(1100 + j * 1.75 + i * 0.12),
            z: Z(636 + i * 1.55 - j * 0.23),
            a: 0.13 + Math.PI + (rnd() - 0.5) * 0.4,
          });
    spread(
      tinted([
        [B3(0.5, 0.06, 0.5, 0, 0.45, 0), '#fff'],
        [B3(0.5, 0.5, 0.06, 0, 0.75, -0.24), '#fff'],
        [B3(0.42, 0.42, 0.42, 0, 0.21, 0), '#999'],
      ]),
      new T.MeshStandardMaterial({ vertexColors: true }),
      ch,
      false,
      () => '#e8e4dc',
    );
  }
  // the pale square round the cricket pitch
  slab(
    [
      [615, 283.5],
      [625.5, 283],
      [626.3, 311.5],
      [615.8, 312],
    ],
    mat('#9c9270'),
    0.02,
  );
  // the town across Ablowal Road
  {
    const RD = [
        [285, 196],
        [350, 184],
        [450, 170],
        [600, 156],
        [690, 146],
        [800, 128],
        [900, 116],
        [1000, 105],
        [1100, 94],
        [1200, 84],
      ],
      edge = (x) => {
        for (let i = 1; i < RD.length; i++)
          if (x <= RD[i][0])
            return lerp(RD[i - 1][1], RD[i][1], (x - RD[i - 1][0]) / (RD[i][0] - RD[i - 1][0]));
        return 80;
      },
      cl = ['#cfc6b4', '#b9b2a6', '#d8cfc0', '#a89c8c', '#c4a890', '#dcd8d0', '#9fa8a8'];
    for (let x = 286; x < 1200; x += 10.5)
      for (let k = 0; k < 11; k++) {
        const px = x + (rnd() - 0.5) * 3,
          y = edge(px) - 13 - k * 10.5 + (rnd() - 0.5) * 3,
          wx = X(px),
          wz = Z(y);
        if (y < 62 || rnd() < 0.08 || surf(wx, wz, 2) > -4.6) continue;
        const w = 8.6 + rnd() * 3,
          d = 8.6 + rnd() * 3,
          h = 3.4 * (1 + Math.floor(rnd() * 3)) + rnd(),
          c = cl[Math.floor(rnd() * cl.length)];
        ibox(wx, h / 2, wz, w, h, d, c, 0.13);
        ibox(wx, h + 0.35, wz, w + 0.3, 0.7, d + 0.3, shade(c, 0.86), 0.13);
        if (rnd() < 0.6)
          ibox(wx + w * 0.2, h + 1.7, wz - d * 0.2, w * 0.36, 2.6, d * 0.36, shade(c, 0.94), 0.13);
        if (k < 2)
          for (let f = 0; f < Math.floor(h / 3.4); f++)
            for (const m of [-1, 1])
              ibox(
                wx + m * w * 0.25 + Math.sin(0.13) * d * 0.5,
                f * 3.4 + 1.9,
                wz + d * 0.5,
                w * 0.2,
                1.3,
                0.12,
                '#39434c',
                0.13,
              );
      }
  }
}

/* The footpath from the main road in front of Hostel J (Tejas Hall) to COS, set out from a photo and from above:
   grey interlocking tiles, a red line down the middle, clipped shrubs on both sides and bollards at the end.
   Also the tiled strip that divides the main road. */
function cosWalk() {
  const strip = (a, b, w, pic, m, y = 0.045) => {
      const A = W2(a),
        B = W2(b),
        L = Math.hypot(B.x - A.x, B.z - A.z),
        g = new T.PlaneGeometry(w, L).rotateX(-Math.PI / 2);
      g.rotateY(Math.atan2(B.x - A.x, B.z - A.z));
      g.translate((A.x + B.x) / 2, y, (A.z + B.z) / 2);
      const t = cvs(512, 512, pic);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(1, L / m);
      t.anisotropy = 8;
      const q = new T.Mesh(
        g,
        new T.MeshStandardMaterial({ map: t, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
      );
      q.receiveShadow = true;
      sc.add(q);
    },
    /* zigzag tiles; n across, red says which columns are red */
    tiles = (n, red, dots) => (g, W, H) => {
      const w = W / n,
        h = H / 16;
      g.fillStyle = '#6f6b66';
      g.fillRect(0, 0, W, H);
      for (let r = -1; r < 17; r++)
        for (let c = -1; c <= n; c++) {
          const x = c * w + (r % 2 ? w / 2 : 0),
            y = r * h,
            k = 0.9 + rnd() * 0.18,
            rd = red((x + w / 2) / W);
          g.fillStyle = rd ? `rgb(${168 * k},${98 * k},${88 * k})` : `rgb(${168 * k},${163 * k},${155 * k})`;
          g.beginPath();
          g.moveTo(x + 1, y + 1);
          g.lineTo(x + w / 2, y + 1 + h * 0.14);
          g.lineTo(x + w - 1, y + 1);
          g.lineTo(x + w - 1, y + h - 1);
          g.lineTo(x + w / 2, y + h - 1 + h * 0.14);
          g.lineTo(x + 1, y + h - 1);
          g.fill();
        }
      if (dots)
        for (let i = 0; i < 8; i++)
          for (const x of [0, W - 26]) {
            g.fillStyle = i % 2 ? '#d8d5cc' : '#3a3937';
            g.fillRect(x, (i * H) / 8, 26, H / 8);
          }
    };
  strip(
    [555, 506.6],
    [555, 480.4],
    7.6,
    tiles(26, (u) => Math.abs(u - 0.5) < 0.035 || u < 0.05 || u > 0.95),
    5.2,
  );
  // parking beside it
  strip(
    [567.4, 504.6],
    [567.4, 480.6],
    20.6,
    tiles(60, () => false),
    6,
    0.04,
  );
  // the middle strip of the main road, open where the footpath crosses
  const mid = [
    [
      [521, 514.6],
      [548.4, 512.2],
    ],
    [
      [561, 510.8],
      [586.6, 506.4],
    ],
    [
      [586.6, 506.4],
      [602, 505],
    ],
    [
      [602, 505],
      [618, 503.2],
    ],
    [
      [618, 503.2],
      [634, 501.6],
    ],
  ];
  for (const [a, b] of mid)
    strip(
      a,
      b,
      2.4,
      tiles(9, () => false, true),
      4,
      0.06,
    );
  // a crossing from Hostel J to the footpath
  for (let i = 0; i < 9; i++) {
    const p = W2([552 + i * 0.75, 509.6 - i * 0.05]);
    ibox(p.x, 0.035, p.z, 0.5, 0.02, 7.5, '#dcdad0', 0.08);
  }
  // clipped shrubs, yellow on top, with a gap in the middle to walk through
  for (const x of [550.9, 559.1])
    for (let y = 483.4; y < 505.5; y += 2.3) {
      if (Math.abs(y - 493) < 2.6) continue;
      const p = W2([x, y]);
      cyAt(p.x, 0.45, p.z, 0.035, 0.05, 0.9, '#5f4b37', 6);
      for (let i = 0; i < 46; i++) {
        const a = rnd() * 6.28,
          r = 0.62 * Math.sqrt(rnd()),
          up = 0.94 + rnd() * 0.3 * (1 - (r / 0.7) ** 2),
          g = new T.IcosahedronGeometry(0.075 + rnd() * 0.06, 0);
        g.rotateY(rnd() * 3);
        g.scale(1.3, 0.8, 1.3);
        g.translate(p.x + Math.cos(a) * r, up, p.z + Math.sin(a) * r);
        put(
          g,
          up > 1.02 ? ['#b3a430', '#a39c2e', '#c2b13a'][i % 3] : ['#5a742c', '#4b6427', '#77852c'][i % 3],
        );
      }
      POSTS.push({ x: p.x, z: p.z, r: 0.4 });
    }
  // red and white bollards before the COS square
  for (let i = 0; i < 5; i++) {
    const p = W2([552 + i * 1.5, 480.7]);
    for (let j = 0; j < 4; j++)
      cyAt(p.x, 0.11 + j * 0.22, p.z, 0.055, 0.055, 0.22, j % 2 ? '#e6e3da' : '#b8372c', 10);
    POSTS.push({ x: p.x, z: p.z, r: 0.12 });
  }
}
