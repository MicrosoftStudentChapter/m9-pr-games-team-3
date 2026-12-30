/* ---------- Nirvana Park, traced from above and from photos ---------- */
/* the pond wall, clockwise from the west side of the mound to its south side, in map units */
const NV_RIM = [
    [829, 559.7],
    [825.5, 560],
    [822.6, 557.5],
    [821.5, 553],
    [821.4, 549.5],
    [822.7, 546.5],
    [825.3, 544.8],
    [830, 543.6],
    [836, 543.3],
    [843.5, 543.5],
    [843.7, 546.2],
    [848, 546],
    [852.6, 545.2],
    [853.4, 543.8],
    [858, 543.2],
    [862, 543.8],
    [864.6, 545.4],
    [866.6, 548.2],
    [867.9, 551.5],
    [869.4, 554],
    [871.3, 557],
    [872.5, 561],
    [872.6, 564],
    [871.5, 567.4],
    [869.6, 570],
    [868.8, 572.6],
    [868.9, 575.5],
    [867.3, 579],
    [864, 583.5],
    [860.5, 587.3],
    [856.5, 590.3],
    [852.5, 592.1],
    [849, 592.8],
    [845.9, 592.8],
    [845.6, 587],
    [845.6, 582],
  ],
  /* two seating bays in the wall: position, and which way the water is */
  NV_BAYS = [
    [870.4, 572.6, Math.PI],
    [869.1, 552.4, 2.75],
  ],
  /* lawns and clearings, where no trees grow */
  NV_OPEN = [
    [
      [794, 526],
      [820, 523],
      [822, 542],
      [820, 553],
      [812, 554],
      [818, 578],
      [812, 573],
      [803, 560],
      [794, 546],
    ],
    [
      [795, 516.5],
      [817, 516.5],
      [815, 525],
      [797, 528],
    ],
    [
      [819, 542],
      [844, 532],
      [854, 532],
      [866, 537],
      [874, 556],
      [874, 566],
      [866, 585],
      [850, 595],
      [828, 592],
      [820, 582],
      [821, 575],
      [836, 573],
      [837, 561],
      [824, 562],
    ],
    [
      [873.5, 528],
      [878.5, 528],
      [878.5, 549],
      [873.5, 549],
    ],
    [
      [889, 519],
      [911, 519.5],
      [913, 529],
      [907, 540],
      [912, 549],
      [917, 558],
      [890, 561],
      [886.5, 549],
      [893, 541],
    ],
    [
      [890, 557],
      [929, 560],
      [943, 572],
      [946, 582],
      [947, 608],
      [942, 608],
      [936, 592],
      [921, 577],
      [890, 580],
    ],
    [
      [941, 526],
      [977, 526],
      [976, 541],
      [956, 541],
      [941, 541],
    ],
    [
      [941, 546],
      [966, 547],
      [966, 561],
      [943, 562],
    ],
    [
      [767, 549],
      [775, 545],
      [784, 549],
      [787, 557],
      [783, 565],
      [775, 569],
      [766, 565],
      [763, 557],
    ],
    [
      [745, 571],
      [756, 571],
      [756, 584],
      [745, 584],
    ],
  ],
  nvOpen = (x, z) => NV_OPEN.some((p) => inside(p, x / S + 800, z / S + 480));

function nirvana(FNC, laneX) {
  const TC = '#cf6a42',
    CAP = '#dc9270',
    WHT = '#ddd6c8',
    HD = [],
    SM = [],
    leaf2 = leafM('oak'),
    /* walk along a line in map units: gives points every `gap` metres with their direction */
    along = (pts, gap) => {
      const q = pts.map(W2),
        out = [];
      let left = 0;
      for (let i = 1; i < q.length; i++) {
        const dx = q[i].x - q[i - 1].x,
          dz = q[i].z - q[i - 1].z,
          L = Math.hypot(dx, dz) || 1e-6;
        let d = left;
        for (; d < L; d += gap)
          out.push({ x: q[i - 1].x + (dx * d) / L, z: q[i - 1].z + (dz * d) / L, dx: dx / L, dz: dz / L });
        left = d - L;
      }
      const e = q[q.length - 1],
        l = out[out.length - 1];
      if (l && Math.hypot(e.x - l.x, e.z - l.z) > gap * 0.3) out.push({ ...l, x: e.x, z: e.z });
      return out;
    },
    /* round off the corners of a line */
    soft = (p, n = 2) => {
      for (let k = 0; k < n; k++) {
        const o = [p[0]];
        for (let i = 0; i < p.length - 1; i++) {
          const a = p[i],
            b = p[i + 1];
          o.push(
            [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
            [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75],
          );
        }
        o.push(p[p.length - 1]);
        p = o;
      }
      return p;
    },
    /* a wall that follows a line; side moves it to the left of the line, in metres */
    wall = (pts, h, t, c, cap, side = 0, skip = () => false, solid = true) => {
      const L = along(pts, 0.7);
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i],
          b = L[i + 1],
          ax = a.x + a.dz * side,
          az = a.z - a.dx * side,
          bx = b.x + b.dz * side,
          bz = b.z - b.dx * side,
          x = (ax + bx) / 2,
          z = (az + bz) / 2;
        if (skip(x, z)) continue;
        const l = Math.hypot(bx - ax, bz - az),
          r = Math.atan2(-(bz - az), bx - ax);
        ibox(x, h / 2, z, l + 0.08, h, t, c, r);
        ibox(x, h + 0.04, z, l + 0.1, 0.09, t + 0.12, cap, r);
        if (solid) POSTS.push({ x, z, r: 0.38 });
      }
    },
    hedge = (pts, s = 0.62, gap = 0.95, t = 1.35) => {
      for (const p of along(pts, gap))
        HD.push({ x: p.x, z: p.z, s: s * (0.92 + rnd() * 0.22), t, a: rnd() * 6 });
    },
    solid = (pts) => {
      const q = pts.map(W2),
        x = q.reduce((a, p) => a + p.x, 0) / q.length,
        z = q.reduce((a, p) => a + p.z, 0) / q.length;
      SOL.push({ p: W3(pts), x, z, r: Math.max(...q.map((p) => Math.hypot(p.x - x, p.z - z))) });
    };
  // hedge and blue fence along the road
  for (const [a, b] of FNC) {
    const A = W2(a),
      B = W2(b),
      L = Math.hypot(B.x - A.x, B.z - A.z),
      dx = (B.x - A.x) / L,
      dz = (B.z - A.z) / L,
      ry = Math.atan2(-dz, dx);
    for (let d = 0.5; d < L; d += 0.95)
      HD.push({ x: A.x + dx * d, z: A.z + dz * d, s: 0.62 + rnd() * 0.14, t: 1.35, a: rnd() * 6 });
    const m = Math.ceil(L / 2.6);
    for (let i = 0; i <= m; i++) {
      const d = (L * i) / m,
        x = A.x + dx * d + dz * 0.95,
        z = A.z + dz * d - dx * 0.95;
      cyAt(x, 1, z, 0.035, 0.035, 2, '#2a4a9a', 6);
      if (i < m) {
        const e = d + L / m / 2;
        for (const y of [0.35, 1.05, 1.85])
          ibox(A.x + dx * e + dz * 0.95, y, A.z + dz * e - dx * 0.95, L / m, 0.045, 0.04, '#2a4a9a', ry);
      }
    }
  }
  {
    // the entry
    const g = W2([laneX(553) + 4, 553]),
      S = Math.sin(-0.133),
      K = Math.cos(-0.133),
      P = (u, v) => [g.x + u * K - v * S, g.z + u * S + v * K];
    for (const s of [-1, 1]) {
      const c = P(0, s * 4.7);
      bxAt(c[0], 1.75, c[1], 1.05, 3.5, 1.05, TC, 0.133);
      bxAt(c[0], 3.6, c[1], 1.35, 0.22, 1.35, '#d8c4b0', 0.133);
      const o = new T.SphereGeometry(0.24, 14, 10);
      o.translate(c[0], 3.98, c[1]);
      put(o, '#ffe6b8', 1);
      SRC.push({ x: c[0], y: 3.7, z: c[1], c: '#ffd9a8', i: 26 });
      POSTS.push({ x: c[0], z: c[1], r: 0.8 });
      for (let i = 0; i < 6; i++) {
        const f = (k) => P(-0.95 * Math.sin(Math.min(1, k / 6) * 1.57), s * (5.15 + k)),
          q = f(i),
          n = f(i + 1),
          h = 1.75 - i * 0.14,
          a = Math.atan2(-(n[1] - q[1]), n[0] - q[0]);
        bxAt((q[0] + n[0]) / 2, h / 2, (q[1] + n[1]) / 2, 1.05, h, 0.46, TC, a);
        bxAt((q[0] + n[0]) / 2, h + 0.05, (q[1] + n[1]) / 2, 1.08, 0.1, 0.62, '#d8c4b0', a);
        if (i % 2 === 0) POSTS.push({ x: q[0], z: q[1], r: 0.6 });
      }
    }
    {
      const a = P(0, -4.7),
        b = P(0, 4.7),
        n = 26;
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n,
          q = P(0, -4.7 + 9.4 * k),
          y = 3.75 + Math.sin(k * 3.1416) * 1.1;
        for (const o of [-0.32, 0.32])
          bxAt(
            q[0] + o,
            y,
            q[1],
            0.09,
            0.09,
            9.4 / n + 0.09,
            '#5a2a22',
            0.133,
            0,
            -Math.cos(k * 3.1416) * 0.34,
          );
      }
      for (const s of [-1, 1]) {
        const q = P(s * 0.36, 0),
          bd = boardAt(
            'NIRVANA PARK',
            q[0],
            4.35,
            q[1],
            5,
            0.82,
            (s * Math.PI) / 2 + 0.133,
            '#5a2a22',
            '#fff2dc',
          );
      }
    }
    for (let i = 0; i < 4; i++) {
      const q = P(-0.75, -3 + i * 2);
      cyAt(q[0], 0.45, q[1], 0.1, 0.11, 0.9, '#e8e4da', 10);
      cyAt(q[0], 0.62, q[1], 0.105, 0.105, 0.18, '#c8281c', 10);
    }
  }
  // the red water tower beside the entry
  {
    const w = W2([753.3, 565.6]),
      x = w.x,
      z = w.z,
      c = '#b5626a',
      T1 = '#8c2c3c';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      bxAt(x + Math.cos(a) * 2.75, 7, z + Math.sin(a) * 2.75, 0.42, 14, 0.42, c, -a);
      const m = a + 0.3927,
        l = 2 * 2.75 * Math.sin(0.3927);
      for (const y of [3.4, 6.8, 10.2])
        bxAt(x + Math.cos(m) * 2.54, y, z + Math.sin(m) * 2.54, 0.28, 0.42, l, c, -m);
    }
    for (const [a, b] of [
      [0.5, 0.3],
      [-0.5, -0.4],
      [0.1, 0.6],
    ])
      cyAt(x + a, 7, z + b, 0.11, 0.11, 14, '#9a4a54', 8);
    cyAt(x, 13.8, z, 4.05, 3.1, 0.6, '#a04a56', 28);
    cyAt(x, 14.16, z, 4.1, 4.1, 0.14, '#8d8580', 28);
    cyAt(x, 16.9, z, 3.45, 3.45, 5.3, T1, 34);
    cyAt(x, 19.6, z, 3.6, 3.6, 0.2, c, 34);
    const q = new T.SphereGeometry(3.55, 30, 8, 0, 6.3, 0, 1.57);
    q.scale(1, 0.24, 1);
    q.translate(x, 19.65, z);
    put(q, T1);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283,
        b = ((i + 0.5) / 26) * 6.283;
      cyAt(x + Math.cos(a) * 3.98, 14.75, z + Math.sin(a) * 3.98, 0.025, 0.025, 1.1, '#8d8580', 5);
      for (const y of [14.8, 15.28])
        bxAt(x + Math.cos(b) * 3.97, y, z + Math.sin(b) * 3.97, 0.04, 0.04, 0.98, '#8d8580', -b);
    }
    for (let i = 0; i < 40; i++) bxAt(x + 3.02, 0.4 + i * 0.46, z, 0.05, 0.04, 0.5, '#d8c0bc');
    for (const s of [-0.27, 0.27]) bxAt(x + 3.02, 9.3, z + s, 0.05, 18.6, 0.05, '#d8c0bc');
    POSTS.push({ x, z, r: 3.2 });
  }
  // the pump shed beside the tower
  {
    const w = W2([749.8, 578.2]);
    bxAt(w.x, 1.35, w.z, 3.6, 2.7, 7.2, '#dcdad4', 0.12);
    bxAt(w.x, 2.8, w.z, 4.2, 0.16, 7.8, '#b8bcc0', 0.12);
    bxAt(w.x + 1.7, 1.05, w.z - 1.2, 0.16, 2.1, 1, '#5a6a78', 0.12);
    solid([
      [748, 575.4],
      [751.2, 575],
      [751.8, 581],
      [748.6, 581.4],
    ]);
  }
  // the pond: sloping stone edge, terracotta wall with a pale cap, blue light strip at night
  const rim = soft(NV_RIM, 2),
    bays = NV_BAYS.map(([x, y, a]) => ({ ...W2([x, y]), a })),
    atBay = (x, z) => bays.some((b) => Math.hypot(b.x - x, b.z - z) < 3.15);
  {
    const L = along(rim, 0.7),
      sl = [],
      wk = [],
      gl = [];
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[i],
        b = L[i + 1],
        P = (q, k, y) => [q.x + q.dz * k, y, q.z - q.dx * k];
      quad(sl, P(a, -0.35, -0.02), P(a, 1.3, 0.3), P(b, 1.3, 0.3), P(b, -0.35, -0.02));
      if (atBay(a.x, a.z)) continue;
      quad(gl, P(a, 1.1, 0.46), P(a, 1.1, 0.57), P(b, 1.1, 0.57), P(b, 1.1, 0.46));
      if (a.x > X(864) && a.z < Z(584))
        quad(wk, P(a, 1.7, 0.05), P(a, 3.3, 0.05), P(b, 3.3, 0.05), P(b, 1.7, 0.05));
    }
    const flat = (v, color) => {
      const m = new T.Mesh(
        mesh3(v),
        wear(new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.9 })),
      );
      m.receiveShadow = true;
      sc.add(m);
    };
    flat(sl, '#b9b4a6');
    flat(wk, '#a8705f');
    const n = new T.Mesh(mesh3(gl), new T.MeshBasicMaterial({ color: '#2f86ff', side: T.DoubleSide }));
    sc.add(n);
    sc.userData.strip = n;
    wall(rim, 0.62, 0.34, TC, CAP, 1.35, atBay);
  }
  for (const b of bays) {
    const cx = b.x - Math.cos(b.a) * 1.1,
      cz = b.z - Math.sin(b.a) * 1.1,
      f = new T.CylinderGeometry(3.3, 3.3, 0.16, 36);
    f.translate(cx, 0.06, cz);
    put(f, '#b98a78');
    for (let i = 0; i < 25; i++) {
      const t = b.a - 1.62 + (i / 24) * 3.24,
        c = Math.cos(t),
        s = Math.sin(t);
      ibox(cx + c * 3.2, 0.42, cz + s * 3.2, 0.46, 1.5, 0.4, TC, Math.PI / 2 - t);
      ibox(cx + c * 3.2, 1.2, cz + s * 3.2, 0.5, 0.1, 0.52, CAP, Math.PI / 2 - t);
      ibox(cx + c * 2.72, 0.3, cz + s * 2.72, 0.42, 0.46, 0.6, '#c07a62', Math.PI / 2 - t);
      if (i % 2 === 0) POSTS.push({ x: cx + c * 3.2, z: cz + s * 3.2, r: 0.5 });
    }
    for (const s of [-1, 1]) {
      const t = b.a + s * 1.76,
        x = cx + Math.cos(t) * 3.2,
        z = cz + Math.sin(t) * 3.2;
      ibox(x, 0.72, z, 0.95, 1.44, 0.95, TC, Math.PI / 2 - t);
      ibox(x, 1.48, z, 1.05, 0.1, 1.05, CAP, Math.PI / 2 - t);
      POSTS.push({ x, z, r: 0.7 });
    }
  }
  // boulders on the slope, reeds and creepers at the natural bank
  {
    const st = [],
      rd = [];
    for (const p of along(rim, 0.55)) {
      const e = p.x > X(862);
      for (let k = 0; k < (e ? 2 : 1); k++) {
        if (rnd() > (e ? 0.85 : 0.2) || atBay(p.x, p.z)) continue;
        const o = 0.05 + rnd() * 0.75;
        st.push({
          x: p.x + p.dz * o,
          z: p.z - p.dx * o,
          y: o * 0.18 - 0.04,
          s: 0.35 + rnd() * 0.55,
          a: rnd() * 6,
        });
      }
    }
    for (let i = 0; i < 9000 && rd.length < 260; i++) {
      const x = X(828 + rnd() * 29),
        z = Z(557 + rnd() * 27),
        d = surf(x, z, 5);
      if (d > 0.3 || d < -1.1) continue;
      if (st.length < 330 && rnd() < 0.35) st.push({ x, z, y: -0.05, s: 0.3 + rnd() * 0.6, a: rnd() * 6 });
      else rd.push({ x, z, s: 0.5 + rnd() * 0.6, a: rnd() * 6 });
    }
    spread(
      stoneG(0.42),
      wear(new T.MeshStandardMaterial({ roughness: 0.95 })),
      st,
      true,
      (q, i) => ['#8a8478', '#9a9284', '#76726a'][i % 3],
    );
    const bl = [];
    for (let i = 0; i < 13; i++) {
      const a = rnd() * 6.28,
        h = 0.9 + rnd() * 0.8,
        l = 0.25 + rnd() * 0.35,
        c = Math.cos(a),
        s = Math.sin(a);
      bl.push(-s * 0.02, 0, c * 0.02, s * 0.02, 0, -c * 0.02, c * l, h, s * l);
    }
    spread(
      mesh3(bl),
      new T.MeshStandardMaterial({ color: '#6f8040', side: T.DoubleSide, roughness: 0.9 }),
      rd,
      false,
    );
    for (const p of along(rim, 0.8))
      if (p.x > X(863) && rnd() < 0.55 && !atBay(p.x, p.z)) {
        const o = 0.5 + rnd() * 0.5;
        SM.push({ x: p.x + p.dz * o, z: p.z - p.dx * o, y: 0.05, s: 0.24 + rnd() * 0.16, a: rnd() * 6 });
      }
  }
  // three fountains: a tall jet and two small sprays, red at night
  {
    const n = 1500,
      mk = (ring) => {
        const p = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) p.set([rnd(), rnd(), ring ? 1 : i < 1150 ? 0 : 1], i * 3);
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(p, 3));
        return g;
      },
      m = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: U.t, c: { value: new T.Color('#ffffff') } },
        vertexShader:
          'uniform float t;varying float a;void main(){float ring=position.z,an=position.y*6.283;float k=fract(position.x+t*(ring>.5?.55:.33));float T=ring>.5?1.5:3.,v=ring>.5?7.4:14.6,s=k*T;float j=floor(position.y*14.)/14.*6.283;vec3 q=ring>.5?vec3(cos(j)*s*1.35,v*s-4.9*s*s,sin(j)*s*1.35):vec3(cos(an)*s*.3*fract(position.y*57.),v*s-4.9*s*s,sin(an)*s*.3*fract(position.y*57.));q.xz+=vec2(sin(position.y*400.),cos(position.y*300.))*.05*s;a=(1.-k*.5);vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(95./-m.z,1.5,15.);}',
        fragmentShader:
          'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,a*.42*smoothstep(.5,.1,d));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
      });
    [
      [859.7, 556.2, 0],
      [835.3, 551.1, 1],
      [858.6, 580.8, 1],
    ].forEach(([x, y, r], i) => {
      const f = W2([x, y]),
        o = new T.Points(mk(r), m);
      o.position.set(f.x, 0.05, f.z);
      o.frustumCulled = false;
      sc.add(o);
      if (!i) sc.userData.fnt = o;
      cyAt(f.x, 0.05, f.z, 0.42, 0.5, 0.22, '#2c3034', 14);
      cyAt(f.x, 0.2, f.z, 0.06, 0.08, 0.3, '#5a6068', 8);
      SRC.push({ x: f.x, y: 2.2, z: f.z, c: '#ff4a50', i: i ? 18 : 44 });
    });
  }
  // the planted terrace on the north bank, with its red wall and steps
  {
    wall(
      [
        [844, 544.6],
        [844, 534.6],
        [853.2, 534],
      ],
      0.85,
      0.36,
      TC,
      WHT,
      0,
      undefined,
      false,
    );
    ibox(X(848.6), 0.2, Z(535.6), 10.8, 0.4, 0.8, WHT, 0.06);
    for (let x = 845.2; x < 853; x += 1.02)
      for (let y = 537; y < 544.8; y += 1.02) {
        const q = W2([x + (rnd() - 0.5) * 0.5, y + (rnd() - 0.5) * 0.5]);
        HD.push({ ...q, s: 0.62 + rnd() * 0.3, t: 1.1, a: rnd() * 6 });
      }
    for (let j = 0; j < 3; j++)
      ibox(X(847.8), 0.14 + j * 0.13, Z(532.7 - j * 0.45), 4.6 - j * 0.5, 0.28 + j * 0.26, 0.6, TC, 0.04);
    ibox(X(846.1), 0.5, Z(531.8), 0.4, 1, 2.6, TC, 0.04);
    ibox(X(849.6), 0.5, Z(531.8), 0.4, 1, 2.6, TC, 0.04);
    solid([
      [843.7, 545],
      [843.7, 534.3],
      [853.4, 533.7],
      [853.4, 544.4],
    ]);
    solid([
      [845.7, 533.2],
      [845.7, 530.6],
      [850, 530.6],
      [850, 533.2],
    ]);
  }
  // the winding seat on the mound, with young plants round it
  {
    const s = soft(
      [
        [839.6, 572.7],
        [841.8, 572.9],
        [843.7, 571.1],
        [845.6, 571.5],
        [848, 572.5],
        [850.2, 571.3],
      ],
      3,
    );
    wall(s, 0.92, 0.36, TC, WHT, 0.2);
    wall(s, 0.44, 0.5, '#c27a62', CAP, -0.24, undefined, false);
    const f = W2([847, 571]);
    for (let i = 0, c = 0; i < 900 && c < 58; i++) {
      const a = rnd() * 6.283,
        r = 2 + Math.sqrt(rnd()) * 8.4,
        x = f.x + Math.cos(a) * r,
        z = f.z + Math.sin(a) * r;
      if (
        surf(x, z, 5) > -1 ||
        SM.some((q) => Math.hypot(q.x - x, q.z - z) < 1.2) ||
        nearSol(x, z, 0.6) ||
        Math.abs(z - f.z - 0.9) < 1.3
      )
        continue;
      SM.push({ x, z, s: 0.26 + rnd() * 0.2, t: 1.3, a: rnd() * 6 });
      c++;
    }
  }
  // two stepped seating terraces, each with a hedge behind and a small stage in front
  for (const [L, hd, stage] of [
    [
      [
        [799.2, 541.8],
        [807.4, 532.4],
        [817.4, 527.6],
      ],
      [
        [796.6, 542.6],
        [800.6, 530.6],
        [814.5, 525.2],
      ],
      [
        [810, 541.6],
        [811.5, 536],
        [816.2, 532.6],
        [817.6, 533.4],
        [816.6, 538],
        [811, 541.8],
      ],
    ],
    [
      [
        [943.6, 554.2],
        [953.6, 550.9],
        [963.4, 557.6],
      ],
      [
        [942.6, 551.4],
        [953.4, 547.4],
        [965, 555],
      ],
      [
        [948, 558],
        [954, 557.4],
        [953, 559.8],
        [947.2, 560.2],
      ],
    ],
  ]) {
    for (let j = 0; j < 3; j++)
      wall(
        L,
        1.35 - j * 0.45,
        1.5,
        j % 2 ? '#a9a294' : '#b6b0a2',
        '#cdc7b8',
        -0.1 - j * 1.55,
        undefined,
        false,
      );
    hedge(hd, 0.7);
    const g = new T.ExtrudeGeometry(new T.Shape(stage.map(([x, y]) => new T.Vector2(X(x), -Z(y)))), {
      depth: 0.3,
      bevelEnabled: false,
    });
    g.rotateX(-Math.PI / 2);
    put(g, '#c9c8c4');
    const e = L.map((p, k) => {
      const a = L[Math.max(0, k - 1)],
        b = L[Math.min(2, k + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      return [
        [p[0] + n[0] * 0.8, p[1] + n[1] * 0.8],
        [p[0] - n[0] * 3.3, p[1] - n[1] * 3.3],
      ];
    });
    for (const k of [0, 1]) solid([e[k][0], e[k + 1][0], e[k + 1][1], e[k][1]]);
  }
  // low curved seat walls and clipped hedges
  wall(
    soft([
      [793.8, 520],
      [796, 518.4],
      [803, 518],
      [811, 517.2],
      [816.5, 518.8],
    ]),
    0.5,
    0.42,
    '#c9b9a6',
    WHT,
  );
  wall(
    soft([
      [893.6, 543],
      [895.5, 544.8],
      [898.6, 545.2],
      [902, 543.6],
      [907, 540],
    ]),
    0.5,
    0.42,
    TC,
    WHT,
  );
  hedge(
    [
      [894, 561.2],
      [905, 558.1],
      [916.5, 556.6],
    ],
    0.6,
  );
  hedge(
    [
      [894, 579.7],
      [903, 578.6],
      [920, 577.7],
    ],
    0.62,
  );
  hedge(
    [
      [905.5, 549.5],
      [912, 547],
    ],
    0.5,
  );
  // square knot gardens
  for (const [x, y, r] of [
    [905.2, 523.6, 2.3],
    [894.7, 552.3, 2.1],
  ]) {
    const sq = (k) => [
      [x - k, y - k],
      [x + k, y - k],
      [x + k, y + k],
      [x - k, y + k],
      [x - k, y - k],
    ];
    hedge(sq(r), 0.36, 0.5, 1.15);
    hedge(sq(r * 0.52), 0.34, 0.46, 1.1);
    hedge(
      [
        [x - r * 0.52, y + r * 0.52],
        [x, y - r * 0.1],
        [x + r * 0.52, y + r * 0.52],
      ],
      0.3,
      0.44,
      1.1,
    );
  }
  const bush = crown(34, ball(0, 0.62, 0, 0.95, 0.8), 0.82, { y0: 0, h: 1.6, droop: 0.4 }),
    small = crown(18, ball(0, 0.62, 0, 0.95, 0.8), 1, { y0: 0, h: 1.6, droop: 0.4 });
  spread(bush, leaf2, HD, true, (q, i) => ['#8aa070', '#98ac78', '#7c9466'][i % 3]);
  spread(small, leaf2, SM, false, (q, i) => ['#9cb878', '#88a468', '#a8b070'][i % 3]);
  // the bright lime shrub west of the lawn
  {
    const L = [];
    for (let i = 0; i < 9; i++)
      L.push({
        ...W2([817.4 + (i % 3) * 1.2, 576.8 + Math.floor(i / 3) * 1.3]),
        s: 0.8 + rnd() * 0.3,
        t: 1.2,
        a: rnd() * 6,
      });
    spread(bush, leaf2, L, true, () => '#d8ff6a');
  }
  // young trees and flowering yellow shrubs on the east lawns
  {
    const YL = [],
      YF = [],
      SP = [];
    for (const [x, y, n, r] of [
      [897, 566.5, 14, 2.2],
      [916.5, 573.5, 12, 2],
      [905, 531.5, 12, 2.4],
      [835, 588, 14, 2.4],
      [926, 567.5, 10, 2],
    ]) {
      const c = W2([x, y]);
      for (let i = 0; i < n; i++) {
        const a = rnd() * 6.283,
          d = Math.sqrt(rnd()) * r * S,
          q = { x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d, s: 0.42 + rnd() * 0.18, a: rnd() * 6 };
        YL.push(q);
        for (let j = 0; j < 5; j++) {
          const b = rnd() * 6.283,
            e = q.s * (0.3 + rnd() * 0.75);
          YF.push({
            x: q.x + Math.cos(b) * e,
            z: q.z + Math.sin(b) * e,
            y: q.s * (1.45 - e * 0.7),
            s: 0.7 + rnd() * 0.6,
          });
        }
      }
    }
    spread(small, leaf2, YL, true, () => '#8aa860');
    spread(
      new T.IcosahedronGeometry(0.055, 0),
      new T.MeshStandardMaterial({ color: '#e8b41c', roughness: 0.7 }),
      YF,
      false,
    );
    for (let i = 0; i < 2500 && SP.length < 52; i++) {
      const x = X(926 + rnd() * 20),
        z = Z(573 + rnd() * 34);
      if (
        !nvOpen(x, z) ||
        surf(x, z, 3) > -0.8 ||
        nearSol(x, z, 1) ||
        SP.some((q) => Math.hypot(q.x - x, q.z - z) < 3)
      )
        continue;
      SP.push({ x, z, s: 0.7 + rnd() * 0.7, a: rnd() * 6 });
    }
    spread(trunk(1.5, 0.025, 0.04), new T.MeshStandardMaterial({ color: '#7a6248', roughness: 0.95 }), SP);
    spread(
      crown(30, ball(0, 1.75, 0, 0.7, 0.9), 0.6, { y0: 1, h: 1.6, droop: 0.5 }),
      leaf2,
      SP,
      true,
      () => '#94b070',
    );
  }
  // the round flower garden: bands of cannas either side of a pale ring, long grass and a shrub in the middle
  {
    const c = W2([775, 557]),
      pl = [],
      ways = [0.15, 1.75, 3.0, 4.7];
    for (const [R0, n] of [
      [14.6, 200],
      [15.4, 200],
      [10.3, 140],
      [9.5, 120],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + rnd() * 0.05,
          r = R0 + (rnd() - 0.5) * 0.5,
          x = c.x + Math.cos(a) * r,
          z = c.z + Math.sin(a) * r;
        if (surf(x, z, 3) > -0.5 || ways.some((w) => Math.abs(angd(a, w)) < 0.13)) continue;
        pl.push({
          x,
          z,
          s: 0.75 + rnd() * 0.45,
          a: rnd() * 6,
          k: Math.floor(a * 3.2 + (R0 > 12 ? 0 : 2)) % 4,
        });
      }
    for (const p of along(
      [
        [861.2, 591.6],
        [864.6, 587.2],
        [868.4, 581],
        [870.6, 577.6],
      ],
      1.6,
    ))
      if (rnd() < 0.4) pl.push({ x: p.x, z: p.z, s: 0.9 + rnd() * 0.3, a: rnd() * 6, k: 1 });
    const lf = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28 + rnd(),
        y = 0.12 + i * 0.09,
        l = 0.42,
        w = 0.13,
        C = Math.cos(a),
        S = Math.sin(a);
      lf.push(
        0,
        y,
        0,
        C * l * 0.5 - S * w,
        y + 0.3,
        S * l * 0.5 + C * w,
        C * l,
        y + 0.42,
        S * l,
        0,
        y,
        0,
        C * l,
        y + 0.42,
        S * l,
        C * l * 0.5 + S * w,
        y + 0.3,
        S * l * 0.5 - C * w,
      );
    }
    spread(
      mesh3(lf),
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.6 }),
      pl,
      false,
      (q) => ['#4a6a2c', '#52742e', '#5a3034', '#46662c'][q.k],
    );
    // ragged petals on a short spike
    const pt = [];
    for (let i = 0; i < 6; i++) {
      const y = 1.0 + i * 0.065,
        a0 = i * 2.4;
      for (let j = 0; j < 4; j++) {
        const a = a0 + j * 1.57 + rnd() * 0.6,
          C = Math.cos(a),
          Q = Math.sin(a),
          l = 0.07 + rnd() * 0.05,
          w = 0.034 + rnd() * 0.02,
          up = 0.05 + rnd() * 0.07;
        quad(
          pt,
          [0, y, 0],
          [C * l * 0.6 - Q * w, y + up * 0.7, Q * l * 0.6 + C * w],
          [C * l, y + up + 0.02, Q * l],
          [C * l * 0.6 + Q * w, y + up * 0.7, Q * l * 0.6 - C * w],
        );
      }
    }
    spread(
      mesh3(pt),
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.75 }),
      pl.filter(() => rnd() < 0.8),
      false,
      (q, i) =>
        [
          ['#e0661c', '#d8501a', '#e88a2c'],
          ['#e0a01c', '#e8b838', '#d88a1c'],
          ['#a8161e', '#c0242a', '#b81c34'],
          ['#cc341c', '#d8481c', '#b82a1c'],
        ][q.k][i % 3],
    );
    // soft long grass in the middle, purple fountain grass along the walks
    const blades = (n, h0, l0, tip) => {
        const gr = [];
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.28,
            h = h0 + rnd() * h0 * 0.5,
            l = l0 + rnd() * l0,
            C = Math.cos(a),
            Q = Math.sin(a),
            o = [C * l * 0.6, h * 0.8, Q * l * 0.6];
          gr.push(-Q * 0.014, 0, C * 0.014, Q * 0.014, 0, -C * 0.014, ...o);
          if (tip)
            gr.push(
              o[0] - Q * 0.03,
              o[1],
              o[2] + C * 0.03,
              o[0] + Q * 0.03,
              o[1],
              o[2] - C * 0.03,
              C * l,
              h * 0.95,
              Q * l,
            );
        }
        return mesh3(gr);
      },
      mid = [],
      pg = [];
    for (let i = 0; i < 230; i++) {
      const a = rnd() * 6.283,
        r = 1.4 + Math.sqrt(rnd()) * 5.4;
      mid.push({ x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r, s: 0.8 + rnd() * 0.4, a: rnd() * 6 });
    }
    spread(
      blades(40, 0.42, 0.22),
      new T.MeshStandardMaterial({ color: '#7fa044', side: T.DoubleSide, roughness: 0.9 }),
      mid,
      false,
    );
    for (const [l, w] of [
      [
        [
          [745, 551.2],
          [753, 552.4],
          [760, 555.6],
        ],
        1,
      ],
      [
        [
          [748, 557.6],
          [753, 558.4],
          [760, 561],
        ],
        1,
      ],
      [
        [
          [862.4, 590.4],
          [866, 584.6],
          [869.4, 578.6],
          [871.6, 575.4],
        ],
        1.5,
      ],
      [
        [
          [894, 575.2],
          [902, 574.4],
        ],
        1,
      ],
    ])
      for (const p of along(l, 0.42)) {
        const o = (rnd() - 0.5) * w * 2,
          x = p.x + p.dz * o,
          z = p.z - p.dx * o;
        if (surf(x, z, 3) < -0.3) pg.push({ x, z, s: 0.85 + rnd() * 0.45, a: rnd() * 6 });
      }
    spread(
      blades(34, 0.7, 0.35, 1),
      new T.MeshStandardMaterial({ color: '#8f5a60', side: T.DoubleSide, roughness: 0.95 }),
      pg,
      false,
    );
  }
}
