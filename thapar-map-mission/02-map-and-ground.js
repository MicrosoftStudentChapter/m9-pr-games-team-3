/* ---------- solid things: the traced outlines of the real buildings ---------- */
const CP = (x, y) => [1095 + (x - 1650) * 0.5033, 452 + (y - 699) * 0.5033],
  MAIN = [
    [110, 877],
    [300, 849],
    [480, 824],
    [600, 807],
    [750, 791],
    [930, 774],
    [1080, 760],
    [1270, 735],
    [1450, 714],
    [1650, 697],
  ].map((p) => CP(...p));
const V = (p) => new T.Vector3(X(p[0]), 0, Z(p[1])),
  mainC = new T.CatmullRomCurve3(MAIN.map(V), false, 'centripetal'),
  MLEN = mainC.getLength();
const area = (p) => {
    let a = 0;
    for (let i = 0; i < p.length; i++) {
      const q = p[(i + 1) % p.length];
      a += p[i][0] * q[1] - q[0] * p[i][1];
    }
    return a / 2;
  },
  W3 = (p) => {
    const q = p.map(([x, y]) => [X(x), Z(y)]);
    return area(q) > 0 ? q : q.reverse();
  };
const FIX = {
  0: { s: 'tower', f: 9 },
  2: { s: 'tower', f: 9 },
  4: { s: 'tower', f: 9, n: 'Agira Hall' },
  5: { s: 'tower', f: 9 },
  10: { s: 'tower', f: 9 },
  14: { s: 'tower', f: 9 },
  27: { f: 8 },
  29: { f: 8 },
  30: { f: 4 },
  60: { n: 'Skywalk' },
  46: { f: 3, n: 'Vasudha Hall' },
  44: { f: 3 },
  57: { f: 3 },
  59: { f: 5 },
  49: { f: 7 },
  31: { f: 8 },
  35: { f: 8, n: 'Thapar Heights' },
  40: { f: 8 },
  48: { f: 8 },
  50: { f: 8 },
  51: { f: 8 },
  55: { f: 8 },
  56: { f: 8 },
  108: { f: 3 },
  47: { n: 'COS' },
};
const PB = BLD.map((b) => {
  b = { ...b, ...FIX[b.i] };
  const p = W3(b.p),
    x = p.reduce((a, q) => a + q[0], 0) / p.length,
    z = p.reduce((a, q) => a + q[1], 0) / p.length;
  return {
    ...b,
    p,
    hs: b.h.map((h) => W3(h).reverse()),
    x,
    z,
    r: Math.max(...p.map((q) => Math.hypot(q[0] - x, q[1] - z))),
    h: b.f * 3.9,
  };
});
const PODC = [
    [293, 893],
    [553, 858],
    [586, 1067],
    [318, 1105],
  ].map(([x, y]) => CP(x - 180, y)),
  podM = PODC.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]),
  POD = W3(PODC.map((q) => [podM[0] + (q[0] - podM[0]) * 0.8, podM[1] + (q[1] - podM[1]) * 0.84]));
const SOL = PB.filter((b) => b.s !== 'gate').map((b) => ({
  p: b.p,
  x: b.x,
  z: b.z,
  r: b.r,
  dk: b.s === 'lab',
}));
SOL.push({
  p: POD,
  x: X(podM[0]),
  z: Z(podM[1]),
  r: Math.max(...POD.map((q) => Math.hypot(q[0] - X(podM[0]), q[1] - Z(podM[1])))),
});
const POSTS = [],
  inside = (p, x, z) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i],
        b = p[j];
      if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
function push(o, r) {
  for (const b of SOL) {
    if (b.dk) continue;
    if (Math.hypot(o.x - b.x, o.z - b.z) > b.r + r) continue;
    let best = 1e9,
      bx = 0,
      bz = 0;
    const p = b.p;
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        c = p[(i + 1) % p.length],
        dx = c[0] - a[0],
        dz = c[1] - a[1],
        t = clamp(((o.x - a[0]) * dx + (o.z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1),
        qx = a[0] + dx * t,
        qz = a[1] + dz * t,
        d = Math.hypot(o.x - qx, o.z - qz);
      if (d < best) {
        best = d;
        bx = qx;
        bz = qz;
      }
    }
    const inn = inside(p, o.x, o.z);
    if (!inn && best >= r) continue;
    const nx = ((o.x - bx) / (best || 1)) * (inn ? -1 : 1),
      nz = ((o.z - bz) / (best || 1)) * (inn ? -1 : 1);
    o.x = bx + nx * r;
    o.z = bz + nz * r;
  }
  for (const p of POSTS) {
    const dx = o.x - p.x,
      dz = o.z - p.z,
      d = Math.hypot(dx, dz),
      m = p.r + r;
    if (d < m && d > 0) {
      o.x += (dx / d) * (m - d);
      o.z += (dz / d) * (m - d);
    }
  }
}
/* how far a straight line gets before it meets a building (0 to 1) */
function ray(x0, z0, x1, z1, g = 0) {
  let best = 1;
  const dx = x1 - x0,
    dz = z1 - z0,
    L = dx * dx + dz * dz || 1;
  for (const b of SOL) {
    if (b.dk) continue;
    const t = clamp(((b.x - x0) * dx + (b.z - z0) * dz) / L, 0, 1);
    if (Math.hypot(x0 + dx * t - b.x, z0 + dz * t - b.z) > b.r + g) continue;
    const p = b.p;
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        c = p[(i + 1) % p.length],
        ex = c[0] - a[0],
        ez = c[1] - a[1],
        q = dx * ez - dz * ex;
      if (Math.abs(q) < 1e-9) continue;
      const s = ((a[0] - x0) * ez - (a[1] - z0) * ex) / q,
        u = ((a[0] - x0) * dz - (a[1] - z0) * dx) / q;
      if (s >= 0 && s < best && u >= 0 && u <= 1) best = s;
    }
  }
  return g && best < 1 ? Math.max(0, best - g / Math.sqrt(L)) : best;
}

/* ---------- ground: masks made from the map, read by the shader and by the game ---------- */
const MX0 = X(MW[0]),
  MZ0 = Z(MW[1]),
  MXW = X(MW[2]) - MX0,
  MZW = Z(MW[3]) - MZ0;
let mk1, mk2, mw, mh, im1, im2;
/* metres inside (+) or outside (-) a surface: k 0 grass 1 path 2 road / 3 paving 4 field 5 water */
const surf = (x, z, k) => {
  const u = Math.round(((x - MX0) / MXW) * mw),
    v = Math.round(((z - MZ0) / MZW) * mh);
  if (u < 0 || v < 0 || u >= mw || v >= mh) return -9;
  return (((k < 3 ? mk1 : mk2)[(v * mw + u) * 4 + (k % 3)] - 128) / 16) * 0.648;
};
const loadImg = (s) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = s;
  });
async function loadMap() {
  im1 = await loadImg(M1);
  im2 = await loadImg(M2);
  mw = im1.width;
  mh = im1.height;
  const rd = (i) => {
    const c = document.createElement('canvas');
    c.width = mw;
    c.height = mh;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(i, 0, 0);
    return g.getImageData(0, 0, mw, mh).data;
  };
  mk1 = rd(im1);
  mk2 = rd(im2);
}

let R,
  sc,
  cam,
  moon,
  hemi,
  fire,
  fireM,
  beam,
  spots = [],
  bushes = [],
  lampsAt = [],
  cyc = [],
  lampL = [],
  SRC = [],
  U = {
    t: { value: 0 },
    cut: { value: 1 },
    fire: { value: null },
    pl: { value: null },
    sun: { value: new T.Color() },
    amb: { value: new T.Color() },
    sd: { value: new T.Vector3() },
    fogC: { value: new T.Color() },
    fogD: { value: 0 },
  },
  FACM = [],
  GLOW = [],
  composer,
  bloom,
  tufts,
  flies,
  jeepG;
const cvs = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const lam = (c, o = {}) => new T.MeshStandardMaterial({ color: real(c, 0.8), roughness: 0.75, ...o }),
  bas = (c, o = {}) => new T.MeshBasicMaterial({ color: c, ...o });
/* ---------- photographic textures ---------- */
const TI = {},
  TT = {};
async function loadTex() {
  await Promise.all(Object.keys(TX).map(async (k) => (TI[k] = await loadImg(TX[k]))));
}
const tex = (k, srgb, cl) =>
  (TT[k] ??= (() => {
    const t = new T.Texture(TI[k]);
    t.wrapS = t.wrapT = cl ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  })());
const normT = (h, N, k) => {
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const a = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)],
        b = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x],
        l = Math.hypot(a * k, b * k, 1),
        o = (y * N + x) * 4;
      d[o] = (((-a * k) / l) * 0.5 + 0.5) * 255;
      d[o + 1] = (((-b * k) / l) * 0.5 + 0.5) * 255;
      d[o + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      d[o + 3] = 255;
    }
  const t = new T.DataTexture(d, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
/* real walls are never as colourful as paint charts */
const real = (c, s = 0.7, l = 0.92) => {
  const q = new T.Color(c),
    h = {};
  q.getHSL(h);
  return '#' + q.setHSL(h.h, h.s * (h.s > 0.25 ? s : 1), h.l * l).getHexString();
};
/* plaster, stains and fine relief laid over any mesh from its position in the world */
const wear = (m, o = {}) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.pl_ = { value: tex('plas') };
    s.uniforms.pn_ = { value: tex('plasn') };
    s.vertexShader =
      'varying vec3 vw;varying vec3 vwn;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
 {vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
 #ifdef USE_INSTANCING
 q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
 #endif
 vw=(modelMatrix*q).xyz;vwn=mat3(modelMatrix)*n;}`,
      );
    s.fragmentShader =
      'varying vec3 vw;varying vec3 vwn;uniform sampler2D pl_,pn_;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec3 an=abs(normalize(vwn));vec2 wu=an.y>.7?vw.xz:an.x>an.z?vw.zy:vw.xy;float pa=texture2D(pl_,wu*.31).r*.6+texture2D(pl_,wu*.057+.3).r*.55;diffuseColor.rgb*=mix(1.,pa*1.08,${(o.k ?? 0.85).toFixed(2)});if(an.y<.5)diffuseColor.rgb*=1.-.22*smoothstep(.52,.9,texture2D(pl_,vec2(wu.x*.33,wu.y*.02)).r)*smoothstep(1.,.2,an.y);`,
        )
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness*(1.12-.2*pa);`)
        .replace(
          '#include <normal_fragment_maps>',
          `{vec3 d=texture2D(pn_,wu*.31).rgb*2.-1.;normal=normalize(normal+vec3(d.xy,0.)*.22);}`,
        );
  };
  m.customProgramCacheKey = () => 'wear' + (o.k ?? 0.85);
  return m;
};
