/* ---------- people: a free (CC0) MakeHuman body, dressed, with real walking and running motion ---------- */
const b64 = (s, T) => {
  const b = atob(s),
    a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return T ? new T(a.buffer) : a;
};
const HG = {},
  HB = HUM.bones,
  Rx = new T.Quaternion(),
  Qa = new T.Quaternion(),
  Qb = new T.Quaternion(),
  AX = new T.Vector3(1, 0, 0),
  AY = new T.Vector3(0, 1, 0),
  AZ = new T.Vector3(0, 0, 1);
function humanGeo(kind) {
  if (HG[kind]) return HG[kind];
  const K = HUM.kinds[kind],
    parts = {};
  for (const k in K.parts) {
    const p = K.parts[k],
      g = new T.BufferGeometry(),
      v = b64(p.p, Int16Array),
      f = new Float32Array(v.length);
    for (let i = 0; i < v.length; i++) f[i] = v[i] / 16000;
    g.setAttribute('position', new T.BufferAttribute(f, 3));
    g.setAttribute('normal', new T.BufferAttribute(b64(p.n, Int8Array), 3, true));
    const c = b64(p.c),
      cf = new Float32Array(c.length);
    for (let i = 0; i < c.length; i++) cf[i] = (c[i] / 242) ** (k === 'skin' || k === 'eye' ? 1.6 : 1);
    g.setAttribute('color', new T.BufferAttribute(cf, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(b64(p.j), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(b64(p.w), 4, true));
    g.setAttribute('bp', g.attributes.position);
    g.setIndex(new T.BufferAttribute(b64(p.t, Uint16Array), 1));
    g.computeBoundingSphere();
    g.boundingSphere.radius *= 1.5;
    parts[k] = g;
  }
  const clips = {};
  for (const c in K.clips) {
    const q = K.clips[c],
      a = b64(q.q, Int16Array),
      n = q.n,
      nb = HB.length,
      tm = Float32Array.from({ length: n }, (_, i) => (i * q.d) / (n - 1)),
      tr = [];
    for (let b = 0; b < nb; b++) {
      const v = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) v[i * 4 + k] = a[(i * nb + b) * 4 + k] / 32000;
      tr.push(new T.QuaternionKeyframeTrack(HB[b] + '.quaternion', tm, v));
    }
    const h = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      h[i * 3] = K.joints.Hips[0];
      h[i * 3 + 1] = K.joints.Hips[1] + q.h[i];
      h[i * 3 + 2] = K.joints.Hips[2];
    }
    tr.push(new T.VectorKeyframeTrack('Hips.position', tm, h));
    clips[c] = new T.AnimationClip(c, q.d, tr);
  }
  return (HG[kind] = { K, parts, clips });
}
let clothN;
function clothTex() {
  if (clothN) return clothN;
  const N = 256,
    h = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      h[y * N + x] =
        0.5 * Math.sin((x / N) * 6.2832 * 32) * Math.sin((y / N) * 6.2832 * 32) +
        0.35 * Math.sin(((x + y) / N) * 6.2832 * 16) +
        rnd() * 0.5;
  return (clothN = normT(h, N, 1.1));
}
/* skin and cloth: fine detail is laid on from the body's own rest position, so it moves with it */
const hmat = (c, o = {}) => {
  const m = new T.MeshStandardMaterial({
    color: c,
    vertexColors: true,
    roughness: o.r ?? 0.92,
    metalness: 0,
    side: o.two ? T.DoubleSide : T.FrontSide,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.cn = { value: clothTex() };
    s.vertexShader =
      'attribute vec3 bp;varying vec3 vb;varying vec3 vbn;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvb=bp;vbn=normal;');
    s.fragmentShader =
      'varying vec3 vb;varying vec3 vbn;uniform sampler2D cn;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 vec3 wn=abs(normalize(vbn));vec2 cu=wn.x>wn.z&&wn.x>wn.y?vb.zy:wn.y>wn.z?vb.xz:vb.xy;vec3 cd=texture2D(cn,cu*${(o.sc ?? 9).toFixed(1)}).rgb*2.-1.;${o.strand ? 'float st=sin(atan(vb.x,vb.z+.02)*70.+sin(vb.y*60.)*1.5)*.5+.5;diffuseColor.rgb*=.6+.8*st;' : ''}${o.skin ? '' : 'diffuseColor.rgb*=.86+.22*cd.z*(1.+.6*cd.x);'}${o.line ? `float zl=smoothstep(.0045,.003,abs(vb.x))*step(0.,vb.z)*step(.0,vb.y-1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5),zl);` : ''}`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
 normal=normalize(normal+vec3(cd.xy,0.)*${(o.b ?? 0.5).toFixed(2)});`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 ${o.skin ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.05,.018,.01)*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);' : ''}`,
        );
  };
  m.customProgramCacheKey = () => 'h' + JSON.stringify(o);
  return m;
};
const SKIN = ['#c58f66', '#a87450', '#b9835a', '#8f5f3f'],
  PM = {};
const pm = (k, f) => (PM[k] ??= f());
function person(kind, o = {}) {
  const H = humanGeo(kind),
    J = H.K.joints,
    g = new T.Group(),
    bones = HB.map((n) => {
      const b = new T.Bone();
      b.name = n;
      return b;
    });
  HB.forEach((n, i) => {
    const p = HUM.par[i],
      a = J[n],
      q = p < 0 ? [0, 0, 0] : J[HB[p]];
    bones[i].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]);
    if (p >= 0) bones[p].add(bones[i]);
  });
  g.add(bones[0]);
  g.updateMatrixWorld(true);
  const sk = new T.Skeleton(bones),
    B = Object.fromEntries(HB.map((n, i) => [n, bones[i]])),
    sc1 = o.skin ?? (rnd() * 4) | 0;
  const C = {
    top: o.top || '#24406a',
    leg: o.leg || '#23262f',
    shoe: o.shoe || '#d8d6d0',
    skin: SKIN[sc1],
    hair: '#0e0b0a',
    hood: o.top || '#24406a',
    eye: '#ffffff',
  };
  for (const k in H.parts) {
    if (k === 'hood' && !o.hood) continue;
    const m = new T.SkinnedMesh(
      H.parts[k],
      pm(k + C[k], () =>
        k === 'skin'
          ? hmat(C.skin, { skin: 1, r: 0.62, b: 0.1, sc: 14 })
          : k === 'eye'
            ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.15 })
            : k === 'hair'
              ? hmat(C.hair, { r: 0.85, strand: 1, b: 0.2 })
              : k === 'shoe'
                ? hmat(C.shoe, { r: 0.6, b: 0.15 })
                : hmat(C[k], {
                    two: k === 'hood',
                    b: kind === 'guard' ? 0.28 : 0.5,
                    line: kind === 'boy' && k === 'top',
                  }),
      ),
    );
    m.castShadow = true;
    m.receiveShadow = true;
    m.bind(sk, new T.Matrix4());
    g.add(m);
  }
  const std = (c, r = 0.7, me = 0) =>
      pm('s' + c + r + me, () => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: me })),
    on = (b, geo, mat, x, y, z) => {
      const m = new T.Mesh(geo, mat);
      const j = J[b];
      m.position.set(x - j[0], y - j[1], z - j[2]);
      m.castShadow = true;
      B[b].add(m);
      return m;
    },
    top = H.K.top,
    zc = H.K.zc,
    hw = H.K.hw,
    ey = H.K.eye[1];
  if (kind === 'guard' && o.cap !== 0) {
    const cy = ey + 0.052,
      k = std(o.leg || '#6a5a38', 0.85),
      bl = std('#0c0c0e', 0.35),
      P = [
        [0, 0.078],
        [0.06, 0.08],
        [0.106, 0.074],
        [0.114, 0.062],
        [hw + 0.016, 0.03],
        [hw + 0.013, 0.024],
        [hw + 0.012, 0],
        [hw + 0.003, -0.002],
      ]
        .map((q) => new T.Vector2(...q))
        .reverse();
    const c = on('Head', new T.LatheGeometry(P, 26), k, 0, cy, zc);
    c.scale.set(1.02, 1, 1.22);
    c.rotation.x = 0.05;
    const v = on(
      'Head',
      new T.CylinderGeometry(hw + 0.034, hw + 0.04, 0.007, 24, 1, false, -1.05, 2.1),
      bl,
      0,
      cy + 0.002,
      zc + 0.062,
    );
    v.rotation.x = 0.28;
    on(
      'Head',
      new T.SphereGeometry(0.012, 10, 8),
      std('#d8b04a', 0.3, 1),
      0,
      cy + 0.034,
      zc + (hw + 0.016) * 1.22,
    );
    const hy = J.Hips[1] + 0.045,
      bt = on(
        'Hips',
        new T.CylinderGeometry(o.bw || 0.182, o.bw || 0.182, 0.045, 28, 1, true),
        bl,
        0,
        hy,
        J.Hips[2] + 0.012,
      );
    bt.scale.z = 0.82;
    on(
      'Hips',
      new T.BoxGeometry(0.055, 0.042, 0.01),
      std('#c8a24a', 0.3, 1),
      0,
      hy,
      J.Hips[2] + 0.012 + (o.bw || 0.182) * 0.83,
    );
  }
  if (o.pack) {
    const m = std('#b8501e', 0.85),
      d = std('#2a2624', 0.8),
      bx = (w, h, dd, r) => {
        const s = new T.Shape();
        const a = w / 2 - r,
          b = h / 2 - r;
        s.absarc(a, b, r, 0, 1.571);
        s.absarc(-a, b, r, 1.571, 3.142);
        s.absarc(-a, -b, r, 3.142, 4.712);
        s.absarc(a, -b, r, 4.712, 6.283);
        const g = new T.ExtrudeGeometry(s, {
          depth: dd,
          bevelEnabled: true,
          bevelSize: 0.025,
          bevelThickness: 0.03,
          bevelSegments: 4,
          curveSegments: 8,
        });
        g.translate(0, 0, -dd / 2);
        return g;
      },
      y = J.Spine2[1] + 0.02,
      z = J.Spine2[2] - 0.235;
    on('Spine2', bx(0.25, 0.36, 0.09, 0.07), m, 0, y - 0.03, z);
    on('Spine2', bx(0.2, 0.16, 0.03, 0.03), m, 0, y - 0.12, z - 0.095);
    on('Spine2', new T.BoxGeometry(0.27, 0.008, 0.006), d, 0, y + 0.07, z - 0.078);
    on('Spine2', new T.TorusGeometry(0.03, 0.007, 6, 12), d, 0, y + 0.21, z);
    for (const s of [-1, 1]) {
      const c = new T.CatmullRomCurve3(
        [
          [s * 0.09, 0.14, -0.14],
          [s * 0.1, 0.225, -0.03],
          [s * 0.105, 0.17, 0.09],
          [s * 0.115, 0.04, 0.135],
          [s * 0.13, -0.1, 0.1],
          [s * 0.13, -0.17, -0.04],
          [s * 0.1, -0.18, -0.15],
        ].map((q) => new T.Vector3(q[0], q[1], q[2])),
      );
      const t = new T.TubeGeometry(c, 24, 0.017, 6);
      t.scale(1, 1, 1);
      on('Spine2', t, d, 0, y, J.Spine2[2] + 0.02);
    }
  }
  if (o.apron) {
    const a = on(
      'Spine1',
      new T.CylinderGeometry(0.19, 0.24, 0.75, 16, 1, true, -1.1, 2.2),
      std('#a02a20', 0.9),
      0,
      J.Spine1[1] - 0.18,
      J.Spine1[2] + 0.0,
    );
    a.scale.z = 0.85;
    a.material = std('#a02a20', 0.9);
    a.material.side = T.DoubleSide;
  }
  const mx = new T.AnimationMixer(g),
    A = {};
  for (const c in H.clips) {
    A[c] = mx.clipAction(H.clips[c]);
    A[c].play();
    A[c].setEffectiveWeight(c === 'idle' ? 1 : 0);
  }
  A.walk.time = A.run.time = rnd();
  mx.setTime(rnd() * 3);
  g.scale.setScalar((o.h || 1.76) / top);
  sc.add(g);
  const hand = (s) => {
    const q = new T.Group(),
      j = J[s + 'Hand'],
      f = J[s + 'ForeArm'],
      d = new T.Vector3(j[0] - f[0], j[1] - f[1], j[2] - f[2]).normalize();
    q.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d);
    q.position.copy(d).multiplyScalar(0.085);
    B[s + 'Hand'].add(q);
    return q;
  };
  return {
    g,
    B,
    J,
    mx,
    A,
    w: { idle: 1, walk: 0, run: 0, creep: 0 },
    hands: [hand('Left'), hand('Right')],
    kind,
  };
}
/* turn a limb so that it points along (x,y,z), as seen from the body */
const RESTD = {};
function aim(f, bone, child, x, y, z, k = 1) {
  const j = f.J,
    a = j[bone],
    c = j[child],
    b = f.B[bone];
  Qa.setFromUnitVectors(
    new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize(),
    new T.Vector3(x, y, z).normalize(),
  );
  let p = b.parent;
  const L = [];
  while (p && p.isBone) {
    L.push(p);
    p = p.parent;
  }
  Qb.identity();
  for (let i = L.length - 1; i >= 0; i--) Qb.multiply(L[i].quaternion);
  Qb.invert().multiply(Qa);
  b.quaternion.slerp(Qb, k);
}
/* v: speed in metres per second */
const stride = (f, v, dt, cr) => {
  const W = f.w,
    to =
      v < 0.35
        ? { idle: 1 }
        : cr
          ? { creep: 1 }
          : v < 3.2
            ? { walk: 1 }
            : v < 5
              ? { walk: (5 - v) / 1.8, run: (v - 3.2) / 1.8 }
              : { run: 1 },
    k = 1 - Math.exp(-dt * 9);
  for (const c in W) {
    W[c] += ((to[c] || (cr && v < 0.35 && c === 'creep' ? 1 : 0)) - W[c]) * k;
    f.A[c].setEffectiveWeight(W[c]);
  }
  if (cr && v < 0.35) f.A.idle.setEffectiveWeight(0);
  f.A.walk.timeScale = clamp(v / 1.55, 0.5, 2.4);
  f.A.creep.timeScale = v < 0.35 ? 0 : clamp(v / 2.2, 0.4, 2.6);
  f.A.run.timeScale = clamp(v / 6.6, 0.75, 1.9);
  f.mx.update(dt);
  f.g.position.y = 0;
};
const stoneG = (r) => {
  const g = new T.IcosahedronGeometry(r, 3),
    p = g.attributes.position,
    k = [rnd() * 9, rnd() * 9, rnd() * 9];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / r,
      y = p.getY(i) / r,
      z = p.getZ(i) / r,
      f =
        1 +
        0.16 * Math.sin(x * 3.1 + k[0]) * Math.sin(y * 2.7 + k[1]) +
        0.12 * Math.sin(z * 4.3 + k[2] + x * 2) +
        0.04 * Math.sin(x * 11 + y * 9 + z * 10);
    p.setXYZ(i, x * r * f, y * r * f * 0.78, z * r * f);
  }
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  return m;
};
const friends = [],
  TREES = [],
  CARS = [],
  walkers = [],
  nearSol = (x, z, r) => {
    const o = { x, z };
    push(o, r);
    return Math.hypot(o.x - x, o.z - z) > 0.01;
  };
const dec = (s, Y) => b64(s, Y),
  treeGeo = (k, o = 1) => {
    const q = TREE[k],
      f = (s) => {
        const a = dec(s, Int16Array),
          r = new Float32Array(a.length);
        for (let i = 0; i < a.length; i++) r[i] = a[i] / 2000;
        return r;
      },
      B = new T.BufferGeometry(),
      L = new T.BufferGeometry();
    B.setAttribute('position', new T.BufferAttribute(f(q.b.p), 3));
    B.setAttribute('normal', new T.BufferAttribute(dec(q.b.n, Int8Array), 3, true));
    const u = dec(q.b.u, Float32Array);
    B.setAttribute('uv', new T.BufferAttribute(u, 2));
    B.setIndex(new T.BufferAttribute(dec(q.b.i, Uint16Array), 1));
    const p = f(q.l.p),
      n = q.l.q,
      uv = new Float32Array(n * 8),
      ix = [],
      co = new Float32Array(n * 12);
    let y1 = 0;
    for (let i = 1; i < p.length; i += 3) y1 = Math.max(y1, p[i]);
    for (let i = 0; i < n; i++) {
      uv.set([0, 1, 0, 0, 1, 0, 1, 1], i * 8);
      ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      const x = p[i * 12],
        y = p[i * 12 + 1],
        z = p[i * 12 + 2],
        c =
          clamp(
            0.42 + (0.35 * y) / y1 + (0.4 * Math.hypot(x, (y - y1 * 0.6) * 0.9, z)) / (y1 * 0.42),
            0.4,
            1.12,
          ) *
          (0.88 + rnd() * 0.24);
      for (let j = 0; j < 4; j++) co.set([c * (1 + rnd() * 0.05), c, c * 0.95], i * 12 + j * 3);
    }
    L.setAttribute('position', new T.BufferAttribute(p, 3));
    L.setAttribute('normal', new T.BufferAttribute(dec(q.l.n, Int8Array), 3, true));
    L.setAttribute('uv', new T.BufferAttribute(uv, 2));
    L.setAttribute('color', new T.BufferAttribute(co, 3));
    L.setIndex(ix);
    return [B, L];
  };
/* crowns made from photographed twigs */
function crown(n, pos, size, o = {}) {
  const v = [],
    uv = [],
    no = [],
    co = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z, s = 1] = pos(i / n),
      a = Math.atan2(z - (o.cz || 0), x - (o.cx || 0)) + (rnd() - 0.5) * 1.2,
      q = new T.Quaternion()
        .setFromEuler(new T.Euler(0, -a + Math.PI / 2, 0, 'YXZ'))
        .multiply(
          new T.Quaternion().setFromEuler(
            new T.Euler((o.droop ?? 0.9) + (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 1.6, (rnd() - 0.5) * 0.8),
          ),
        ),
      w = size * s * (0.8 + rnd() * 0.45),
      P = [
        [-w / 2, w],
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2, w],
      ].map(([a, b]) => new T.Vector3(a, b, 0).applyQuaternion(q).add(new T.Vector3(x, y, z))),
      N = new T.Vector3(
        x - (o.cx || 0),
        (y - (o.cy || 0)) * (o.ny ?? 0.8) + 0.3,
        z - (o.cz || 0),
      ).normalize(),
      k = clamp(0.5 + ((y - (o.y0 || 0)) / (o.h || 6)) * 0.5, 0.45, 1.1) * (0.85 + rnd() * 0.3),
      U = [
        [0, 1],
        [0, 0],
        [1, 0],
        [1, 1],
      ];
    for (const j of [0, 1, 2, 0, 2, 3]) {
      v.push(P[j].x, P[j].y, P[j].z);
      uv.push(...U[j]);
      no.push(N.x, N.y, N.z);
      co.push(k, k, k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new T.Float32BufferAttribute(no, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(co, 3));
  return g;
}
const ball =
  (cx, cy, cz, r, sy = 0.8) =>
  () => {
    const a = rnd() * 6.28,
      u = rnd() * 1.7 - 0.7,
      k = r * (0.45 + 0.45 * rnd()),
      c = Math.sqrt(1 - Math.min(1, u * u));
    return [cx + Math.cos(a) * c * k, cy + u * k * sy, cz + Math.sin(a) * c * k];
  };
const leafM = (k, o = {}) => {
  const m = new T.MeshStandardMaterial({
    map: tex(k, 1, 1),
    alphaTest: 0.45,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 1,
    envMapIntensity: 0.45,
    color: '#c4c8b4',
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { ut: U.t, sd: U.sd, sun_: U.sun });
    s.vertexShader =
      'uniform float ut;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float sw=sin(ut*1.1+instanceMatrix[3].x*.3+position.y*.5)*.02*max(0.,position.y-1.)+sin(ut*3.1+position.x*3.+position.z*2.)*.012;transformed.x+=sw;transformed.z+=sw*.7;`,
      );
    s.fragmentShader =
      'uniform vec3 sd,sun_;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
 {vec2 q=vMapUv*512.;vec2 dx=dFdx(q),dy=dFdy(q);diffuseColor.a*=1.+max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))))*.32;}`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
 {vec3 V=normalize(-vViewPosition);vec3 L=normalize((viewMatrix*vec4(sd,0.)).xyz);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.15,.5)*sun_*pow(max(dot(V,L),0.),3.)*.16;}`,
        );
  };
  m.customProgramCacheKey = () => 'leaf';
  return m;
};
const trunk = (h, a, b, br = 0) => {
  const L = [new T.CylinderGeometry(a, b, h, 7).translate(0, h / 2, 0)];
  for (let i = 0; i < br; i++) {
    const g = new T.CylinderGeometry(a * 0.35, a * 0.7, 2.6, 5);
    g.translate(0, 1.3, 0);
    g.rotateZ(0.75);
    g.rotateY((i / br) * 6.28 + 0.4);
    g.translate(0, h * 0.8, 0);
    L.push(g);
  }
  return mergeGeometries(L);
};
const LODS = [];
const spread = (g, m, L, sh = true, tint) => {
  const cells = {};
  L.forEach((q, i) => (cells[Math.floor(q.x / 150) + ',' + Math.floor(q.z / 150)] ??= []).push(q));
  const m4 = new T.Matrix4(),
    Q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    out = [];
  for (const k in cells) {
    const a = cells[k],
      I = new T.InstancedMesh(g, m, a.length);
    a.forEach((q, i) => {
      m4.compose(
        new T.Vector3(q.x, q.y || 0, q.z),
        Q.setFromAxisAngle(up, q.a || 0),
        new T.Vector3(q.s || 1, (q.s || 1) * (q.t || 1), q.s || 1),
      );
      I.setMatrixAt(i, m4);
      q.ref = q.ref || [];
      q.ref.push([I, i]);
      if (tint) I.setColorAt(i, new T.Color(tint(q, i)));
    });
    I.userData.L = a;
    I.computeBoundingSphere();
    I.castShadow = sh;
    I.receiveShadow = true;
    sc.add(I);
    out.push(I);
  }
  return out;
};
const prof = (pts, w) => {
    const s = new T.Shape(pts.map((p) => new T.Vector2(...p))),
      g = new T.ExtrudeGeometry(s, {
        depth: w,
        bevelEnabled: true,
        bevelSize: 0.07,
        bevelThickness: 0.07,
        bevelSegments: 1,
      });
    g.translate(0, 0, -w / 2);
    g.rotateY(-Math.PI / 2);
    return g;
  },
  tinted = (L) =>
    mergeGeometries(
      L.map(([g, c]) => {
        g = g.index ? g.toNonIndexed() : g;
        const n = g.attributes.position.count,
          a = new Float32Array(n * 3);
        C0.set(c);
        for (let i = 0; i < n; i++) a.set([C0.r, C0.g, C0.b], i * 3);
        g.setAttribute('color', new T.BufferAttribute(a, 3));
        if (g.attributes.uv) g.deleteAttribute('uv');
        return g;
      }),
    );
const B3 = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z),
  wheel = (x, y, z, r = 0.36, w = 0.24) =>
    new T.CylinderGeometry(r, r, w, 14).rotateZ(Math.PI / 2).translate(x, y, z);
const carOld = () =>
  tinted([
    [
      prof(
        [
          [-2.1, 0.35],
          [2.1, 0.35],
          [2.15, 0.85],
          [1.2, 1],
          [0.55, 1.5],
          [-1.15, 1.52],
          [-1.95, 1.05],
          [-2.15, 0.9],
        ],
        1.55,
      ),
      '#ffffff',
    ],
    [
      prof(
        [
          [1.02, 1.02],
          [0.5, 1.42],
          [-1.08, 1.44],
          [-1.6, 1.05],
        ],
        1.62,
      ),
      '#0d1526',
    ],
    ...[-1, 1].flatMap((a) => [
      [wheel(a * 0.78, 0.36, 1.3), '#101216'],
      [wheel(a * 0.78, 0.36, -1.3), '#101216'],
      [wheel(a * 0.8, 0.36, 1.3, 0.2, 0.25), '#a8acb4'],
      [wheel(a * 0.8, 0.36, -1.3, 0.2, 0.25), '#a8acb4'],
      [B3(0.34, 0.14, 0.06, a * 0.55, 0.74, 2.2), '#dfe6f0'],
      [B3(0.3, 0.14, 0.06, a * 0.58, 0.8, -2.2), '#a01818'],
    ]),
  ]);
const cycG = () => {
  const L = [],
    bar = (a, b, r, c) => {
      const A = new T.Vector3(...a),
        B = new T.Vector3(...b),
        d = B.clone().sub(A),
        g = new T.CylinderGeometry(r, r, d.length(), 6);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
      g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      L.push([g, c]);
    };
  for (const z of [-0.58, 0.6]) {
    L.push([new T.TorusGeometry(0.36, 0.035, 6, 20).rotateY(Math.PI / 2).translate(0, 0.38, z), '#15171d']);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 3.14;
      bar(
        [0, 0.38 + Math.cos(a) * 0.34, z + Math.sin(a) * 0.34],
        [0, 0.38 - Math.cos(a) * 0.34, z - Math.sin(a) * 0.34],
        0.006,
        '#b8bcc6',
      );
    }
  }
  const c = '#ffffff';
  bar([0, 0.38, -0.58], [0, 0.42, 0.02], 0.025, c);
  bar([0, 0.42, 0.02], [0, 0.95, 0.42], 0.03, c);
  bar([0, 0.42, 0.02], [0, 0.98, -0.18], 0.03, c);
  bar([0, 0.9, -0.14], [0, 0.92, 0.42], 0.03, c);
  bar([0, 0.38, -0.58], [0, 0.88, -0.14], 0.02, c);
  bar([0, 0.38, 0.6], [0, 1.12, 0.4], 0.028, c);
  bar([-0.3, 1.14, 0.34], [0.3, 1.14, 0.34], 0.02, '#15171d');
  L.push([B3(0.16, 0.08, 0.3, 0, 1.02, -0.2), '#15171d']);
  L.push([B3(0.34, 0.22, 0.24, 0, 0.98, 0.62), '#6a6e78']);
  return tinted(L);
};
/* car bodies: cross-sections joined along the length, with separate glass and fittings */
function loft(o) {
  const st = o.st,
    body = [],
    glass = [];
  const sec = (s) => {
    const [z, w, yb, ye, rf, rw] = s;
    return [
      [0, yb],
      [w * 0.86, yb],
      [w * 0.97, yb + 0.12],
      [w, (yb + ye) / 2],
      [w * 0.985, ye - 0.06],
      [w * 0.93, ye],
      [rf > ye + 0.03 ? rw + 0.045 : w * 0.9 * 0.6, rf > ye + 0.03 ? rf - 0.09 : ye + 0.018],
      [rf > ye + 0.03 ? rw * 0.86 : w * 0.35, rf > ye + 0.03 ? rf - 0.012 : ye + 0.03],
      [0, rf > ye + 0.03 ? rf : ye + 0.034],
    ].map((p) => [p[0], p[1], z]);
  };
  const S = st.map(sec);
  for (let i = 0; i < S.length - 1; i++)
    for (let j = 0; j < 8; j++) {
      const cab = st[i][4] > st[i][3] + 0.03,
        cb = st[i + 1][4] > st[i + 1][3] + 0.03,
        any = cab || cb,
        gl = any && (j === 5 || (j >= 6 && (cab !== cb || st[i][6] || 0))) && !(st[i][7] && j === 5);
      for (const m of [1, -1]) {
        const f = (p) => [p[0] * m, p[1], p[2]],
          a = f(S[i][j]),
          b = f(S[i][j + 1]),
          c = f(S[i + 1][j + 1]),
          d = f(S[i + 1][j]);
        m > 0 ? quad(gl ? glass : body, a, d, c, b) : quad(gl ? glass : body, a, b, c, d);
      }
    }
  for (const [e, m] of [
    [S[0], 0],
    [S[S.length - 1], 1],
  ])
    for (let j = 0; j < 8; j++)
      for (const s of [1, -1]) {
        const c = [0, (e[0][1] + e[5][1]) / 2, e[0][2]],
          a = [e[j][0] * s, e[j][1], e[j][2]],
          b = [e[j + 1][0] * s, e[j + 1][1], e[j + 1][2]];
        (m ? s > 0 : s < 0) ? body.push(...c, ...a, ...b) : body.push(...c, ...b, ...a);
      }
  const G = (v) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    return toCreasedNormals(g, 0.6);
  };
  return [G(body), G(glass)];
}
const wheelG = (x, z, r, w) => {
  const s = Math.sign(x),
    L = [
      [
        new T.TorusGeometry(r * 0.8, r * 0.24, 5, 14)
          .rotateY(Math.PI / 2)
          .scale(w / (r * 0.48), 1, 1)
          .translate(x, r, z),
        '#0c0d0f',
      ],
      [
        new T.CylinderGeometry(r * 0.66, r * 0.66, w * 0.7, 12).rotateZ(Math.PI / 2).translate(x, r, z),
        '#1a1c20',
      ],
      [
        new T.CylinderGeometry(r * 0.13, r * 0.13, w * 0.98, 6).rotateZ(Math.PI / 2).translate(x, r, z),
        '#b8bcc2',
      ],
      [
        new T.TorusGeometry(r * 0.62, r * 0.045, 3, 12)
          .rotateY(Math.PI / 2)
          .translate(x + s * w * 0.44, r, z),
        '#b8bcc2',
      ],
    ];
  for (let i = 0; i < 5; i++)
    L.push([
      new T.BoxGeometry(w * 0.12, r * 1.2, r * 0.17)
        .translate(0, 0, 0)
        .rotateX((i * Math.PI) / 5)
        .translate(x + s * w * 0.42, r, z),
      '#a8acb2',
    ]);
  return L;
};
const HATCH = {
    st: [
      [-1.92, 0.7, 0.36, 0.72, 0, 0],
      [-1.86, 0.78, 0.26, 0.93, 0, 0],
      [-1.72, 0.81, 0.24, 0.98, 1.2, 0.6, 1],
      [-1.45, 0.825, 0.24, 0.97, 1.46, 0.6, 0, 1],
      [-1.28, 0.827, 0.24, 0.96, 1.49, 0.605],
      [-0.42, 0.835, 0.24, 0.935, 1.54, 0.62, 0, 1],
      [-0.33, 0.835, 0.24, 0.93, 1.54, 0.62],
      [0.2, 0.835, 0.24, 0.92, 1.51, 0.61],
      [0.45, 0.83, 0.24, 0.92, 1.47, 0.6, 1],
      [1.02, 0.82, 0.24, 0.91, 0.93, 0.5],
      [1.3, 0.81, 0.24, 0.86, 0, 0],
      [1.62, 0.78, 0.25, 0.78, 0, 0],
      [1.82, 0.7, 0.28, 0.68, 0, 0],
      [1.9, 0.58, 0.34, 0.58, 0, 0],
    ],
  },
  SUV = {
    st: [
      [-1.98, 0.76, 0.42, 0.95, 0, 0],
      [-1.93, 0.82, 0.38, 1.08, 0, 0],
      [-1.86, 0.83, 0.36, 1.1, 1.76, 0.72, 1],
      [-1.6, 0.84, 0.36, 1.1, 1.86, 0.73, 0, 1],
      [-1.48, 0.84, 0.36, 1.1, 1.87, 0.735],
      [-0.72, 0.84, 0.36, 1.09, 1.88, 0.74, 0, 1],
      [-0.62, 0.84, 0.36, 1.09, 1.88, 0.74],
      [-0.02, 0.84, 0.36, 1.08, 1.88, 0.74, 0, 1],
      [0.07, 0.84, 0.36, 1.08, 1.88, 0.74],
      [0.38, 0.84, 0.36, 1.08, 1.84, 0.73, 1],
      [0.74, 0.83, 0.36, 1.08, 1.1, 0.6],
      [0.8, 0.82, 0.36, 1.08, 0, 0],
      [1.5, 0.8, 0.36, 1.02, 0, 0],
      [1.86, 0.78, 0.38, 0.98, 0, 0],
      [1.95, 0.7, 0.42, 0.9, 0, 0],
    ],
  };
const fitCar = (r, zf, zb, hw, yL, zF, zB) =>
  tinted([
    ...[-1, 1].flatMap((a) => [
      ...wheelG(a * (hw - 0.1), zf, r, 0.2),
      ...wheelG(a * (hw - 0.1), zb, r, 0.2),
      [
        new T.TorusGeometry(r + 0.05, 0.035, 3, 10, Math.PI)
          .rotateY(Math.PI / 2)
          .translate(a * (hw + 0.004), r, zf),
        '#0a0b0d',
      ],
      [
        new T.TorusGeometry(r + 0.05, 0.035, 3, 10, Math.PI)
          .rotateY(Math.PI / 2)
          .translate(a * (hw + 0.004), r, zb),
        '#0a0b0d',
      ],
      [new T.SphereGeometry(0.13, 8, 6).scale(1.25, 0.62, 0.55).translate(a * hw * 0.72, yL, zF), '#d8dee6'],
      [B3(0.2, 0.2, 0.08, a * hw * 0.8, yL + 0.12, zB), '#7a0f10'],
      [B3(0.17, 0.11, 0.09, a * (hw + 0.1), yL + 0.36, 0.72), '#1a1c20'],
      [B3(0.012, 0.012, 0.42, a * (hw + 0.004), yL + 0.12, -0.1), '#22252a'],
      [B3(0.006, 0.5, 0.012, a * (hw + 0.002), yL - 0.05, 0.52), '#101216'],
      [B3(0.006, 0.5, 0.012, a * (hw + 0.002), yL - 0.05, -0.42), '#101216'],
    ]),
    [B3(hw * 1.1, 0.16, 0.05, 0, yL - 0.22, zF + 0.05), '#101216'],
    [B3(0.46, 0.11, 0.02, 0, yL - 0.12, zF + 0.085), '#e8e8e0'],
    [B3(0.46, 0.11, 0.02, 0, yL, zB - 0.045), '#e8e0b0'],
  ]);
const paint = (c) =>
    new T.MeshStandardMaterial({ color: c || '#fff', roughness: 0.26, metalness: 0.35, side: T.DoubleSide }),
  glassM = () =>
    new T.MeshStandardMaterial({ color: '#070a0d', roughness: 0.05, metalness: 0.6, side: T.DoubleSide }),
  fitM = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.3 });
const carParts = () => [...loft(HATCH), fitCar(0.3, 1.2, -1.22, 0.82, 0.66, 1.76, -1.86)];
function campus(add) {
  // Nirvana is closed by a hedge and a blue fence; the entry faces Vyan Hall
  const laneX = (y) => 729.2 + (y - 497.8) * 0.1335,
    FNC = [
      [
        [laneX(502) + 4, 502],
        [laneX(547.2) + 4, 547.2],
      ],
      [
        [laneX(558.8) + 4, 558.8],
        [laneX(603) + 4, 603],
      ],
      [
        [laneX(502) + 4, 502],
        [846, 488.6],
      ],
    ];
  for (const [a, b] of FNC) {
    const A = W2(a),
      B = W2(b),
      L = Math.hypot(B.x - A.x, B.z - A.z),
      dx = (B.x - A.x) / L,
      dz = (B.z - A.z) / L,
      n = Math.ceil(L / 24);
    for (let i = 0; i < n; i++) {
      const p = [i / n, (i + 1) / n].map((k) => [A.x + dx * L * k, A.z + dz * L * k]),
        w = 0.75,
        q = [
          [p[0][0] - dz * w, p[0][1] + dx * w],
          [p[1][0] - dz * w, p[1][1] + dx * w],
          [p[1][0] + dz * w, p[1][1] - dx * w],
          [p[0][0] + dz * w, p[0][1] - dx * w],
        ];
      SOL.push({
        p: W3(q.map((v) => [v[0] / 1.28 + 800, v[1] / 1.28 + 480])),
        x: (p[0][0] + p[1][0]) / 2,
        z: (p[0][1] + p[1][1]) / 2,
        r: L / n / 2 + 1.2,
      });
    }
  }
  const keep = [
      START,
      COS,
      FIRE,
      ...DOGS,
      ...CYCLES,
      ...JOBS.flat().map((j) => j.at),
      ...HIDES.map((h) => [h[1], h[2]]),
    ].map(W2),
    segs = [
      ...PATROL.flatMap((g) => g.p.map((a, i) => [W2(a), W2(g.p[(i + 1) % g.p.length])])),
      ...WAY.slice(1).map((a, i) => [W2(WAY[i]), W2(a)]),
    ],
    line = (x, z) =>
      Math.min(
        ...segs.map(([c, b]) => {
          const L = (b.x - c.x) ** 2 + (b.z - c.z) ** 2,
            q = clamp(((x - c.x) * (b.x - c.x) + (z - c.z) * (b.z - c.z)) / L, 0, 1);
          return Math.hypot(c.x + (b.x - c.x) * q - x, c.z + (b.z - c.z) * q - z);
        }),
      ),
    NOGO = [
      [450, 433, 70],
      [528, 424, 34],
      [545, 402, 22],
      [675, 360, 28],
      [727, 360, 17],
      [758, 357, 16],
      [783, 374, 24],
      [746, 388, 16],
      [402, 436, 22],
      [752.8, 565.7, 7],
      [745, 553, 9],
      [727, 553, 11],
      [1228, 592, 34],
      [1368, 626, 11],
      [1149, 636, 20],
      [1089, 623, 28],
    ].map((q) => [...Object.values(W2(q)), q[2] * 1.28]),
    free = (x, z, r) =>
      !nvOpen(x, z) &&
      !NOGO.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]) &&
      surf(x, z, 2) < -r &&
      surf(x, z, 1) < -r * 0.7 &&
      surf(x, z, 5) < -2 &&
      surf(x, z, 4) < -1 &&
      surf(x, z, 3) < -0.5 &&
      !keep.some((k) => Math.hypot(k.x - x, k.z - z) < 6) &&
      Math.hypot(X(FIRE[0]) - x + 3, Z(FIRE[1]) - z - 4) > 21 &&
      line(x, z) > 2.4 &&
      offWall(x, z) > 1.3 &&
      !nearSol(x, z, r + 1.2);
  // main road: tall ashoka trees on both sides, lamps and flowers on the median
  const LP = [],
    ASH = [],
    AV = [],
    gate = (x) => Math.abs(x - X(604)) < 9 || Math.abs(x - X(566)) < 10;
  for (let d = 6; d < MLEN; d += 5.4) {
    const p = mainC.getPointAt(d / MLEN),
      t = mainC.getTangentAt(d / MLEN),
      i = Math.round((d - 6) / 5.4);
    for (const s of [-1, 1]) {
      const x = p.x - t.z * s * 12.2,
        z = p.z + t.x * s * 12.2;
      if (free(x, z, 1.2)) i % 2 === 0 && AV.push({ x, z, s: 0.95 + rnd() * 0.3, a: rnd() * 6, t: 1 });
    }
    if (i % 5 === 2 && surf(p.x, p.z, 2) < -0.5) LP.push([p.x, p.z, Math.atan2(t.x, t.z), 1]);
    if (!gate(p.x) && surf(p.x, p.z, 2) < -1.2 && i % 4) {
      const a = Math.atan2(t.x, t.z);
      bxAt(p.x, 0.28, p.z, 2.2, 0.56, 4.6, '#243f22', a);
      for (let j = 0; j < 9; j++)
        bxAt(
          p.x + (rnd() - 0.5) * 1.8,
          0.6,
          p.z + (rnd() - 0.5) * 3.8,
          0.34,
          0.16,
          0.34,
          ['#d84a6a', '#e8b830', '#e8e4f0'][(i + (j % 2)) % 3],
          rnd() * 3,
        );
    }
  }
  // every other tree
  const NEEM = [],
    PALM = [],
    EUC = [],
    pick = (L, x0, x1, y0, y1, n, gap, r, kind) => {
      for (let i = 0, c = 0; i < n * 14 && c < n; i++) {
        const x = X(x0 + rnd() * (x1 - x0)),
          z = Z(y0 + rnd() * (y1 - y0));
        if (!free(x, z, r) || TREES.some((t) => Math.hypot(t.x - x, t.z - z) < gap)) continue;
        const q = { x, z, s: 0.75 + rnd() * 0.6, a: rnd() * 6.28, t: 0.9 + rnd() * 0.3 };
        L.push(q);
        TREES.push(q);
        c++;
      }
    };
  AV.forEach((q) => {
    NEEM.push(q);
    TREES.push(q);
  });
  for (const [x, y] of [
    [646, 520],
    [649, 531],
    [650, 543],
    [651, 570],
    [653, 582],
    [656, 592],
    [671, 530],
    [676, 540],
    [678, 575],
    [674, 590],
  ]) {
    const q = W2([x, y]);
    if (!nearSol(q.x, q.z, 0.7)) {
      const o = { ...q, s: 0.8 + rnd() * 0.2, a: rnd() * 6, t: 1 };
      PALM.push(o);
      TREES.push(o);
    }
  }
  for (let i = 0; i < 1; i++) {
    const q = W2([1240, 560]);
    ASH.push({ ...q, s: 0.6, a: 0 });
  }
  pick(NEEM, 440, 1240, 742, 790, 120, 8, 1);
  // Nirvana Park: tall eucalyptus round the pond, thick shade between the lawns
  pick(EUC, 862, 888, 516, 582, 24, 3.6, 0.8);
  pick(EUC, 818, 846, 556, 574, 5, 4, 0.8);
  pick(PALM, 742, 800, 515, 575, 5, 12, 1);
  pick(NEEM, 738, 985, 503, 612, 205, 5.6, 1.1);
  pick(EUC, 738, 985, 503, 612, 30, 4.5, 0.8);
  woods(
    NEEM,
    EUC,
    (x, z) =>
      surf(x, z, 2) < -1.6 &&
      surf(x, z, 1) < -0.8 &&
      surf(x, z, 3) < -0.7 &&
      surf(x, z, 4) < -0.8 &&
      surf(x, z, 5) < -2 &&
      !keep.some((k) => Math.hypot(k.x - x, k.z - z) < 4.5) &&
      !NOGO.some((q) => q[2] < 30 && Math.hypot(q[0] - x, q[1] - z) < q[2]) &&
      line(x, z) > 2.4 &&
      !nearSol(x, z, 1.3) &&
      !TREES.some((t) => Math.hypot(t.x - x, t.z - z) < 4.2),
  );
  edgeTrees(NEEM, EUC, PALM, ASH);
  pick(PALM, 365, 730, 480, 760, 34, 14, 1); // trees: the belt south of the gate road, both sides of Bhadson Road, the lawns, and tall palms at the porch
  {
    const put2 = (L, x, y, gap, s0, q0) => {
        const w = W2([x, y]);
        if (
          surf(w.x, w.z, 2) > -2.2 ||
          surf(w.x, w.z, 1) > -1 ||
          surf(w.x, w.z, 3) > -1 ||
          surf(w.x, w.z, 5) > -2 ||
          nearSol(w.x, w.z, 1.6) ||
          NOGO.some(([a, b, r]) => Math.hypot(a - w.x, b - w.z) < r) ||
          TREES.some((t) => Math.hypot(t.x - w.x, t.z - w.z) < gap)
        )
          return 0;
        const q = { x: w.x, z: w.z, s: s0 + rnd() * 0.5, a: rnd() * 6.28, t: 0.95 + rnd() * 0.35 };
        L.push(q);
        TREES.push(q);
        return 1;
      },
      gr = (x) => 653.6 - 0.1475 * (x - 1184);
    for (let i = 0; i < 14; i++) {
      const x = 1196 + i * 7;
      const w = W2([x, gr(x) - 9.4]);
      const q = { ...w, s: 0.95 + rnd() * 0.15, a: rnd() * 6, t: 1 };
      if (surf(w.x, w.z, 2) < -1) (PALM.push(q), TREES.push(q));
    }
    for (const o of [
      [1209.5, 587.5],
      [1204, 588.5],
      [1246, 582.5],
      [1252, 581.6],
    ]) {
      const q = W2(o),
        e = { ...q, s: 1.1 + rnd() * 0.12, a: rnd() * 6, t: 1 };
      PALM.push(e);
      TREES.push(e);
    }
  }
  {
    const P3 = (L, x, y, s) => {
      const w = W2([x, y]);
      if (
        surf(w.x, w.z, 3) > -1 ||
        surf(w.x, w.z, 2) > -2 ||
        nearSol(w.x, w.z, 1.4) ||
        TREES.some((t) => Math.hypot(t.x - w.x, t.z - w.z) < 5.5)
      )
        return;
      const q = { ...w, s, a: rnd() * 6, t: 1 };
      L.push(q);
      TREES.push(q);
    };
    for (let y = 348; y < 452; y += 9.5) {
      P3(PALM, 879.5 + (y - 346) * 0.055 - 4.2, y, 0.72 + rnd() * 0.12);
      P3(PALM, 879.5 + (y - 346) * 0.055 + 4.4, y + 4, 0.72 + rnd() * 0.12);
    }
  }
  for (const q of TREES) POSTS.push({ x: q.x, z: q.z, r: 0.42 * q.s });
  const bkm = (c = '#fff') =>
      new T.MeshStandardMaterial({ map: tex('bark', 1), normalMap: tex('barkn'), color: c, roughness: 0.95 }),
    lA = leafM('ash'),
    lO = leafM('oak'),
    br = bkm('#c8b8a4');
  // every tree has a full version up close and a light one far away
  const lod = (kinds, L, mat, tint) =>
    kinds.forEach((k, ki) => {
      const T0 = L.filter((_, i) => i % kinds.length === ki);
      if (!T0.length) return;
      const [b, l] = treeGeo(k),
        [, l2] = treeGeo(k + '_lo'),
        tr = mergeGeometries([trunk(TREE[k].h || 4.4, 0.11, 0.2, 4)].map((g) => g)),
        NM = Math.min(14, T0.length),
        hb = new T.InstancedMesh(b, br, NM),
        hl = new T.InstancedMesh(l, mat, NM);
      for (const m of [hb, hl]) {
        m.castShadow = m.receiveShadow = true;
        m.frustumCulled = false;
        m.count = 0;
        sc.add(m);
      }
      const hi = T0.map((q, i) => tint(q, i));
      const A = spread(tr, br, T0),
        B = spread(l2, mat, T0, true, (q, i) => '#fff'),
        F = spread(farCrown(l2), mat, T0, false, (q, i) => '#fff');
      B.forEach((I) => (I.userData.lod = [0, 60]));
      F.forEach((I) => (I.userData.lod = [60, 430]));
      A.forEach((I) => (I.userData.lod = [0, 170]));
      T0.forEach((q, i) => (q.c = new T.Color(hi[i])));
      [...B, ...F].forEach((I) => I.userData.L.forEach((q, i) => I.setColorAt(i, q.c)));
      LODS.push({ T: T0, hb, hl, A, B: [...B, ...F], NM });
    });
  lod(['neem', 'neem2', 'mango'], NEEM, lA, (q, i) => ['#c8c8a0', '#b4bc94', '#d0c898', '#a8ac88'][i % 4]);
  LODS.forEach((l) => {
    if (l.T[0] && NEEM.indexOf(l.T[0]) % 3 === 2) {
      l.hl.material = lO;
      l.B.forEach((b) => (b.material = lO));
    }
  });
  spread(trunk(2.2, 0.1, 0.15), br, ASH);
  spread(
    crown(
      170,
      (k) => {
        const r = 0.55 * (1 - k * 0.7) * (0.5 + rnd() * 0.6),
          a = rnd() * 6.28;
        return [Math.cos(a) * r, 1.9 + k * 8, Math.sin(a) * r, 1 - k * 0.4];
      },
      0.95,
      { y0: 0, h: 10, cy: 5, droop: 2.5, ny: 0.15 },
    ),
    lA,
    ASH,
    true,
    (q, i) => ['#90b078', '#80a068'][i % 2],
  );
  // eucalyptus: a pale trunk that forks high up, with thin drooping foliage in loose clumps
  {
    const tk = [trunk(15.5, 0.05, 0.26)],
      cl = [];
    for (let i = 0; i < 13; i++) {
      const h = 5.6 + i * 0.78,
        a = i * 2.4,
        l = (i < 3 ? 1.5 : 2.5) * (1 - i * 0.045),
        g = new T.CylinderGeometry(0.025, 0.07, l * 1.25, 5).translate(0, l * 0.62, 0);
      g.rotateZ(-0.62);
      g.rotateY(-a);
      g.translate(0, h, 0);
      tk.push(g);
      const r = l * 0.72;
      cl.push([Math.cos(a) * r, h + l * 1.02, Math.sin(a) * r, 0.85 + l * 0.22]);
    }
    cl.push([0, 16.2, 0, 1]);
    spread(mergeGeometries(tk), bkm('#efe6d8'), EUC);
    EUC.crown = mergeGeometries(
      cl.map(([x, y, z, r]) =>
        crown(12, ball(x, y, z, r * 1.25, 1.1), 1.2, { cy: 11, y0: 5, h: 12, droop: 2.5 }),
      ),
    );
  }
  spread(EUC.crown, lA, EUC, true, (q, i) => ['#a8c0a0', '#b8c8a0'][i % 2]);
  {
    const v = [],
      nn = [];
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * 6.283 + rnd() * 0.3,
        up = (i % 3) * 0.5 + rnd() * 0.3,
        c = Math.cos(a),
        s = Math.sin(a),
        L = 3.1 + rnd() * 0.7,
        pt = (r) => [c * r, 7.9 + up * r * 0.62 + r * 0.32 - r * r * (0.15 + 0.035 * (2 - (i % 3))), s * r];
      for (let j = 0; j < 30; j++) {
        const r = 0.35 + (j / 30) * L,
          p = pt(r),
          p2 = pt(r + 0.09),
          l = 0.85 * Math.sin(Math.min(1, (j + 4) / 14) * 1.57) * (1 - (j / 30) * 0.72);
        for (const m of [-1, 1]) {
          const t = [
            p[0] - s * l * m * 0.86 + c * l * 0.5,
            p[1] - 0.28 * l - rnd() * 0.12,
            p[2] + c * l * m * 0.86 + s * l * 0.5,
          ];
          m > 0 ? v.push(...p, ...p2, ...t) : v.push(...p2, ...p, ...t);
        }
        if (j % 5 === 0 && j < 29) {
          const q = pt(r + 0.5);
          quad(
            v,
            [p[0] - s * 0.025, p[1], p[2] + c * 0.025],
            [p[0] + s * 0.025, p[1], p[2] - c * 0.025],
            [q[0] + s * 0.02, q[1], q[2] - c * 0.02],
            [q[0] - s * 0.02, q[1], q[2] + c * 0.02],
          );
        }
      }
    }
    const g = mesh3(v);
    spread(trunk(8, 0.16, 0.24), bkm('#c8b8a0'), PALM);
    spread(g, new T.MeshStandardMaterial({ color: '#4a6636', side: T.DoubleSide, roughness: 0.55 }), PALM);
  }
  // bushes to hide in
  const BU = [];
  for (const p of BUSH) {
    const q = W2(p);
    push(q, 2.4);
    q.r = 3.1;
    bushes.push(q);
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * 6.28,
        r = k < 6 ? 1.55 : 0;
      BU.push({ x: q.x + Math.cos(a) * r, z: q.z + Math.sin(a) * r, s: 0.85 + rnd() * 0.35, a: rnd() * 6 });
    }
  }
  spread(
    crown(110, ball(0, 0.55, 0, 1.15, 0.75), 0.85, { y0: 0, h: 1.7, droop: 0.5 }),
    lO,
    BU,
    true,
    (q, i) => ['#a8c088', '#b8c880', '#98b080'][i % 3],
  );
  // lamps on the smaller roads and paths
  for (let i = 0; i < 60000 && LP.length < 230; i++) {
    const near = i < 30000,
      x = near ? X(545 + rnd() * 350) : X(275 + rnd() * 1050),
      z = near ? Z(440 + rnd() * 190) : Z(110 + rnd() * 680),
      a = surf(x, z, 2),
      b = surf(x, z, 1);
    if (
      !((a > -1.6 && a < -0.8) || (near && b > -1.5 && b < -0.7 && a < -1)) ||
      surf(x, z, 5) > -1.5 ||
      nearSol(x, z, 0.8) ||
      (mainC.getPointAt(0) && LP.some((l) => Math.hypot(l[0] - x, l[1] - z) < (near ? 21 : 34))) ||
      keep.some((k) => Math.hypot(k.x - x, k.z - z) < 4)
    )
      continue;
    const e = 0.8;
    let ax = 0;
    for (let k = 0; k < 8; k++) {
      const c = (k / 8) * 6.283;
      if (
        Math.max(
          surf(x + Math.sin(c) * 3, z + Math.cos(c) * 3, 2),
          surf(x + Math.sin(c) * 3, z + Math.cos(c) * 3, 1),
        ) > 0
      ) {
        ax = c;
        break;
      }
    }
    LP.push([x, z, ax, 0]);
  }
  for (const [x, z, a, two] of LP) {
    const h = two ? 7.6 : 5.6;
    cyAt(x, h / 2, z, 0.07, 0.12, h, '#2a2e3a', 7);
    cyAt(x, 0.25, z, 0.24, 0.3, 0.5, '#3a3e4a', 8);
    for (const s of two ? [-1, 1] : [1]) {
      const r = two ? a + Math.PI / 2 : a,
        dx = Math.sin(r) * s,
        dz = Math.cos(r) * s;
      bxAt(x + dx * 0.75, h - 0.02, z + dz * 0.75, 0.07, 0.07, 1.5, '#2a2e3a', r);
      bxAt(x + dx * 1.5, h - 0.03, z + dz * 1.5, 0.3, 0.12, 0.8, '#3a3e4a', r);
      bxAt(x + dx * 1.5, h - 0.12, z + dz * 1.5, 0.24, 0.06, 0.68, '#ffe9c4', r, 1);
      lampsAt.push({ x: x + dx * 1.5, z: z + dz * 1.5, h });
    }
    POSTS.push({ x, z, r: 0.24 });
  }
  {
    const pg = new T.CircleGeometry(8.5, 30).rotateX(-Math.PI / 2),
      pm = new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        map: cvs(128, 128, (g) => {
          const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
          q.addColorStop(0, '#ffdcb022');
          q.addColorStop(0.45, '#ffd0a00c');
          q.addColorStop(1, '#ff9a4a00');
          g.fillStyle = q;
          g.fillRect(0, 0, 128, 128);
        }),
      });
    spread(
      pg,
      pm,
      lampsAt.map((l) => ({ x: l.x, z: l.z, y: 0.05 })),
      false,
    ).forEach((q) => (q.receiveShadow = false));
    const cg = new T.ConeGeometry(2.6, 1, 20, 1, true).translate(0, -0.5, 0),
      cm = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { c: U.cut },
        vertexShader:
          'varying float y;void main(){y=-position.y;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying float y;uniform float c;void main(){gl_FragColor=vec4(1.,.72,.38,pow(max(1.-y,0.),2.2)*.02*c);}',
      });
    for (const two of [0, 1])
      spread(
        cg,
        cm,
        lampsAt.filter((l) => l.h > 7 == !!two).map((l) => ({ x: l.x, z: l.z, y: l.h - 0.12, t: l.h - 0.2 })),
        false,
      );
    sc.userData.pool = pm;
    const gp = new T.BufferGeometry();
    gp.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        lampsAt.flatMap((l) => [l.x, l.h - 0.15, l.z]),
        3,
      ),
    );
    const pt = new T.Points(
      gp,
      new T.PointsMaterial({
        map: cvs(64, 64, (g) => {
          const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
          q.addColorStop(0, '#ffe6b0aa');
          q.addColorStop(0.25, '#ffb85a44');
          q.addColorStop(1, '#ffb85a00');
          g.fillStyle = q;
          g.fillRect(0, 0, 64, 64);
        }),
        size: 2.6,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    pt.frustumCulled = false;
    sc.add(pt);
    sc.userData.halo = pt.material;
  }
  // parked cars and cycles
  const cy = (x, z, a) => {
    if (
      nearSol(x, z, 1.7) ||
      keep.some((k) => Math.hypot(k.x - x, k.z - z) < 4.5) ||
      line(x, z) < 2.6 ||
      CARS.some((q) => Math.hypot(q.x - x, q.z - z) < 2.9)
    )
      return;
    CARS.push({ x, z, a });
    POSTS.push({ x, z, r: 1.25 });
  };
  for (let y = 440; y < 800; y += 4.6)
    for (let x = 275; x < 1340; x += 2.35) {
      const X1 = X(x),
        Z1 = Z(y + (800 - x) * 0.13);
      if (
        surf(X1, Z1, 3) > 1.6 &&
        !inside(off(POD, 16), X1, Z1) &&
        rnd() <
          (x < 960 && y > 600
            ? 0.05
            : x > 1220 && y > 440 && y < 560
              ? 0.4
              : x > 550 && x < 700 && y < 500
                ? 0
                : 0.72) &&
        !(x > 738 && x < 1015 && y < 700 && y > 480) &&
        !(x > 800 && x < 1275 && y > 300 && y < 485) &&
        !(x > 1110 && x < 1268 && y > 540 && y < 720)
      )
        cy(X1, Z1, 0.13 + (rnd() < 0.5 ? 0 : Math.PI) + (rnd() - 0.5) * 0.06);
    }
  for (let i = 0; i < 900 && CARS.length < 150; i++) {
    const x = X(290 + rnd() * 1030),
      z = Z(120 + rnd() * 650),
      a = surf(x, z, 2);
    if (a < -1.7 || a > -1.2 || surf(x, z, 1) > -1) continue;
    const gx = surf(x + 2, z, 2) - surf(x - 2, z, 2),
      gz = surf(x, z + 2, 2) - surf(x, z - 2, 2);
    cy(x, z, Math.atan2(gx, gz) + Math.PI / 2);
  }
  {
    const [b, g, f] = carParts();
    spread(
      b,
      paint(),
      CARS,
      true,
      (q, i) =>
        ['#c8cacc', '#8a8e94', '#1c1f24', '#6a1a18', '#d8d8d4', '#1c2f48', '#50545a', '#8f8468'][i % 8],
    );
    spread(g, glassM(), CARS, true);
    spread(f, fitM(), CARS, true);
  }
  const cg = cycG(),
    RK = [];
  for (const [x, y, n, a] of [
    [600, 556, 9, 1.57],
    [618, 548, 9, 1.57],
    [620, 570, 8, 1.57],
    [571, 484, 7, 0.1],
    [655, 500, 8, 0.1],
    [728, 494, 7, 0.1],
  ]) {
    const o = W2([x, y]);
    for (let i = 0; i < n; i++) {
      const q = { x: o.x + (a > 1 ? 0 : i * 0.75), z: o.z + (a > 1 ? i * 0.75 : 0), a };
      if (!nearSol(q.x, q.z, 0.8) && line(q.x, q.z) > 1.7 && surf(q.x, q.z, 2) < -0.4) RK.push(q);
    }
  }
  spread(
    cg,
    new T.MeshStandardMaterial({ vertexColors: true }),
    RK,
    true,
    (q, i) => ['#d8402f', '#2a5ac0', '#1f8a5a', '#e8b830', '#e8e8ec'][i % 5],
  );
  for (const p of CYCLES) {
    const q = W2(p);
    push(q, 1);
    const m = new T.Mesh(cg, new T.MeshStandardMaterial({ vertexColors: true, color: '#ffd34d' }));
    m.castShadow = true;
    sc.add(m);
    const e = new T.Sprite(
      new T.SpriteMaterial({ map: hideT('#ffd34d'), transparent: true, depthWrite: false }),
    );
    e.scale.set(1.3, 1.3, 1);
    sc.add(e);
    cyc.push({ x0: q.x, z0: q.z, x: q.x, z: q.z, a: rnd() * 6, m, e });
  }
  // benches beside the paths in the park
  for (let i = 0, c = 0; i < 20000 && c < 26; i++) {
    const x = X(735 + rnd() * 170),
      z = Z(490 + rnd() * 150),
      a = surf(x, z, 1);
    if (
      a > -1.3 ||
      a < -1.9 ||
      surf(x, z, 5) > -3 ||
      surf(x, z, 2) > -1.5 ||
      line(x, z) < 2 ||
      nearSol(x, z, 2) ||
      keep.some((k) => Math.hypot(k.x - x, k.z - z) < 5) ||
      POSTS.some((p) => Math.hypot(p.x - x, p.z - z) < 2.6)
    )
      continue;
    const r = Math.atan2(
        surf(x + 1.5, z, 1) - surf(x - 1.5, z, 1),
        surf(x, z + 1.5, 1) - surf(x, z - 1.5, 1),
      ),
      s = Math.sin(r),
      k = Math.cos(r);
    for (let j = 0; j < 3; j++)
      bxAt(x + s * (j - 1) * 0.22, 0.5, z + k * (j - 1) * 0.22, 2, 0.06, 0.18, '#7a5234', r);
    for (let j = 0; j < 2; j++)
      bxAt(x - s * 0.38, 0.78 + j * 0.24, z - k * 0.38, 2, 0.17, 0.06, '#7a5234', r);
    for (const j of [-1, 1]) bxAt(x + k * j * 0.8, 0.25, z - s * j * 0.8, 0.1, 0.5, 0.6, '#2a2e3a', r);
    POSTS.push({ x, z, r: 0.8 });
    c++;
  }
  // night canteen tables at COS
  for (const [x, y] of [
    [541, 484],
    [546, 488],
    [556, 480],
    [561, 485],
    [538, 479],
  ]) {
    const q = W2([x, y]);
    if (
      nearSol(q.x, q.z, 1.6) ||
      line(q.x, q.z) < 1.6 ||
      keep.some((k) => Math.hypot(k.x - q.x, k.z - q.z) < 2.6) ||
      surf(q.x, q.z, 2) > -1
    )
      continue;
    cyAt(q.x, 0.75, q.z, 0.75, 0.75, 0.07, '#d8d4cc', 18);
    cyAt(q.x, 0.38, q.z, 0.06, 0.2, 0.74, '#3a3e4a', 8);
    cyAt(q.x, 1.5, q.z, 0.03, 0.03, 1.5, '#d8d4cc', 6);
    const c = new T.ConeGeometry(1.7, 0.7, 8);
    c.translate(q.x, 2.6, q.z);
    put(c, x % 2 ? '#c8382a' : '#2f7a5a');
    for (let j = 0; j < 4; j++) {
      const a = j * 1.57 + 0.5;
      cyAt(q.x + Math.cos(a) * 1.25, 0.25, q.z + Math.sin(a) * 1.25, 0.26, 0.2, 0.5, '#8a3a2c', 10);
    }
    POSTS.push({ x: q.x, z: q.z, r: 1 });
  }
  // the Maggi stall
  {
    const c = W2(COS),
      z = c.z - 3.4,
      x = c.x;
    bxAt(x, 0.55, z, 6, 1.1, 1.4, '#8a4a2a');
    for (let i = 0; i < 12; i++)
      bxAt(x - 2.75 + i * 0.5, 0.55, z + 0.72, 0.42, 0.9, 0.06, i % 2 ? '#c8382a' : '#e8b830');
    bxAt(x, 1.16, z, 6.3, 0.1, 1.7, '#c8ccd4');
    for (const s of [-1, 1])
      for (const t of [-1.7, 0.6]) bxAt(x + s * 2.9, 1.7, z + t, 0.12, 3.4, 0.12, '#4a4e5a');
    for (let i = 0; i < 14; i++)
      bxAt(x - 3 + i * 0.465, 3.35, z - 0.5, 0.465, 0.08, 3.7, i % 2 ? '#f4efe6' : '#c8382a', 0, 0, 0.18);
    bxAt(x, 2.1, z - 1.8, 6, 2, 0.08, '#e8a850');
    for (let j = 0; j < 2; j++) {
      bxAt(x, 1.7 + j * 0.7, z - 1.6, 5.6, 0.06, 0.4, '#6a4a34');
      for (let i = 0; i < 13; i++)
        bxAt(
          x - 2.6 + i * 0.43,
          1.92 + j * 0.7,
          z - 1.6,
          0.3,
          0.36,
          0.24,
          ['#e8b830', '#c8382a', '#e8e4da', '#2f7a5a', '#e87a2a'][(i * 3 + j) % 5],
        );
    }
    cyAt(x - 1.6, 1.36, z, 0.42, 0.36, 0.34, '#5a5e68', 16);
    cyAt(x - 0.5, 1.32, z, 0.3, 0.26, 0.26, '#7a7e88', 16);
    cyAt(x - 1.6, 1.24, z, 0.36, 0.36, 0.05, '#4a8aff', 12, 1);
    for (let i = 0; i < 4; i++) cyAt(x + 0.6 + i * 0.5, 1.32, z + 0.3, 0.17, 0.12, 0.2, '#ffd34d', 12);
    for (let i = 0; i < 9; i++) {
      const g = new T.SphereGeometry(0.09, 8, 6);
      g.translate(x - 3 + i * 0.75, 3.02 - Math.sin((((i % 3) + 0.0) / 3) * 3.1) * 0.12, z + 1.35);
      put(g, ['#ffb040', '#ff5a4a', '#5ad0ff'][i % 3], 1);
    }
    for (const i of [-2, 0, 2]) POSTS.push({ x: x + i, z: z - 0.2, r: 1.3 });
    boardAt('MAGGI  40/-', x, 4.1, z + 1.3, 5, 1, 0, '#b8281c', '#ffd34d');
    SRC.push({ x, y: 2.9, z: z + 0.9, c: '#ffb878', i: 26 });
    const ck = person('boy', { top: '#c8c4ba', leg: '#2a2c34', apron: 1, skin: 1 });
    ck.g.position.set(x - 1, 0, z - 1);
    friends.push(ck);
  }
  // Fete Area: a stage ready for the Makeathon
  {
    const c = W2(STAGE),
      x = c.x,
      z = c.z,
      r = 0.13,
      S = Math.sin(r),
      K = Math.cos(r),
      P = (u, v) => [x + u * K + v * S, z - u * S + v * K],
      b = (u, y, v, w, h, d, c, em) => {
        const q = P(u, v);
        bxAt(q[0], y, q[1], w, h, d, c, r, em);
      };
    b(0, 0.7, 0, 24, 1.4, 11, '#23262f');
    b(0, 1.42, 0, 24, 0.08, 11, '#5a3a2a');
    for (const s of [-1, 1])
      for (const v of [-5, 5]) {
        b(s * 11.6, 5.4, v, 0.5, 9.4, 0.5, '#8a8e98');
      }
    for (const v of [-5, 5]) b(0, 10, v, 23.7, 0.5, 0.5, '#8a8e98');
    for (const s of [-1, 1]) b(s * 11.6, 10, 0, 0.5, 0.5, 10, '#8a8e98');
    b(0, 5.6, -5, 22.4, 8, 0.15, '#0d1230');
    for (const s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        b(s * 13.6, 1 + j * 1.5, 4, 2, 1.4, 1.6, '#14161c');
      }
    for (let i = 0; i < 9; i++)
      b(-8 + i * 2, 9.6, 5, 0.5, 0.4, 0.5, ['#ff4a6a', '#4ad0ff', '#ffd34d'][i % 3], 1);
    for (let i = 0; i < 3; i++) b(0, 1.1 - i * 0.4, 5.9 + i * 0.5, 5, 0.3, 0.55, '#3a3e4a');
    const q = P(0, -4.85);
    const bd = boardAt('MAKEATHON 9.0', q[0], 6.4, q[1], 17, 3, r, '#0d1230', '#ffd34d'),
      q2 = P(0, -4.84);
    boardAt('24 HOURS. ZERO SLEEP.', q2[0], 3.9, q2[1], 12, 1, r, '#0d1230', '#5ad0ff');
    const pl = W3(
      [P(-12, -5.6), P(12, -5.6), P(12, 5.6), P(-12, 5.6)].map((a) => [a[0] / 1.28 + 800, a[1] / 1.28 + 480]),
    );
    SOL.push({ p: pl, x, z, r: 13.4 });
    for (const s of [-1, 1]) {
      const q = P(s * 13.6, 4);
      POSTS.push({ x: q[0], z: q[1], r: 1.3 });
    }
    const chairs = [];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 12; j++)
        if (rnd() < 0.8) {
          const a = P(-9 + j * 1.6 + (j > 5 ? 1.6 : 0), 12 + i * 1.9),
            o = {
              x: a[0] + (rnd() - 0.5) * 0.4,
              z: a[1] + (rnd() - 0.5) * 0.4,
              a: r + Math.PI + (rnd() - 0.5) * 0.5,
            };
          if (line(o.x, o.z) > 2 && !keep.some((k) => Math.hypot(k.x - o.x, k.z - o.z) < 4)) chairs.push(o);
        }
    spread(
      tinted([
        [B3(0.5, 0.06, 0.5, 0, 0.45, 0), '#fff'],
        [B3(0.5, 0.5, 0.06, 0, 0.75, -0.24), '#fff'],
        ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [B3(0.05, 0.45, 0.05, a * 0.2, 0.22, b * 0.2), '#fff'])),
      ]),
      new T.MeshStandardMaterial({ vertexColors: true }),
      chairs,
      true,
      () => '#b8341f',
    );
    const q9 = P(0, 2);
    SRC.push({ x: q9[0], y: 7, z: q9[1], c: '#8aa0ff', i: 60 });
  }
  // open air theatre, sports area and round theatre, checked against photos
  const OC = (x, y) => W2([415.5 + 0.5033 * x, 226 + 0.5033 * y]),
    TILT = 0.131,
    flat = (g, m, x, z, ry, y) => {
      g.rotateX(-Math.PI / 2);
      g.rotateY(ry);
      const q = new T.Mesh(g, m);
      q.position.set(x, y, z);
      q.receiveShadow = true;
      sc.add(q);
      return q;
    },
    gmat = (c, o = {}) =>
      wear(
        new T.MeshStandardMaterial({
          color: c,
          roughness: 0.9,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          ...o,
        }),
      );
  {
    const c = OC(68, 412),
      R = 43,
      L = 41,
      sh = (r, h = 0) => {
        const s = h ? new T.Path() : new T.Shape();
        s.moveTo(r, -L);
        s.lineTo(r, L);
        s.absarc(0, L, r, 0, Math.PI, false);
        s.lineTo(-r, -L);
        s.absarc(0, -L, r, Math.PI, Math.PI * 2, false);
        return s;
      },
      ringG = (a, b) => {
        const s = sh(a);
        s.holes.push(sh(b, 1));
        return new T.ShapeGeometry(s, 40);
      };
    flat(ringG(R, R - 9.8), gmat('#9c4434'), c.x, c.z, TILT, 0.03);
    const wm = new T.MeshStandardMaterial({
      color: '#e4e0d6',
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    for (let i = 0; i <= 8; i++)
      flat(ringG(R - i * 1.22 + 0.04, R - i * 1.22 - 0.04), wm, c.x, c.z, TILT, 0.045);
    for (const z of [-L - 8, L + 8]) {
      const x = c.x + Math.sin(TILT) * z,
        q = c.z + Math.cos(TILT) * z;
      for (const s of [-1, 1])
        cyAt(x + s * 3.6 * Math.cos(TILT), 1.2, q - s * 3.6 * Math.sin(TILT), 0.06, 0.06, 2.4, '#f0f0ee', 8);
      bxAt(x, 2.4, q, 7.3, 0.12, 0.12, '#f0f0ee', TILT);
    }
  }
  const court = (x, y, w, h, out, inn, kind) => {
    const c = OC(x, y),
      t = cvs(256, Math.round((256 * h) / w), (g, W, H) => {
        g.fillStyle = out;
        g.fillRect(0, 0, W, H);
        const m = W * (kind === 'sand' ? 0.0 : 0.14),
          n = H * (kind === 'sand' ? 0 : 0.12);
        g.fillStyle = inn;
        g.fillRect(m, n, W - 2 * m, H - 2 * n);
        g.strokeStyle = '#f4f4f0';
        g.lineWidth = 3;
        if (kind !== 'sand') g.strokeRect(m, n, W - 2 * m, H - 2 * n);
        if (kind === 'tennis') {
          g.strokeRect(m + W * 0.08, n, W - 2 * m - W * 0.16, H - 2 * n);
          g.strokeRect(m + W * 0.08, H * 0.3, W - 2 * m - W * 0.16, H * 0.4);
          g.beginPath();
          g.moveTo(W / 2, H * 0.3);
          g.lineTo(W / 2, H * 0.7);
          g.moveTo(m, H / 2);
          g.lineTo(W - m, H / 2);
          g.stroke();
        }
        if (kind === 'ball') {
          g.beginPath();
          g.moveTo(m, H / 2);
          g.lineTo(W - m, H / 2);
          g.stroke();
          g.beginPath();
          g.arc(W / 2, H / 2, W * 0.12, 0, 7);
          g.stroke();
          for (const s of [0, 1]) {
            g.beginPath();
            g.arc(W / 2, s ? H - n : n, W * 0.3, s ? Math.PI : 0, s ? Math.PI * 2 : Math.PI);
            g.stroke();
            g.strokeRect(W * 0.4, s ? H - n - H * 0.16 : n, W * 0.2, H * 0.16);
          }
        }
      });
    flat(new T.PlaneGeometry(w, h), gmat('#ffffff', { map: t }), c.x, c.z, TILT, 0.035);
    const S = Math.sin(TILT),
      K = Math.cos(TILT),
      P = (u, v) => [c.x + u * K + v * S, c.z - u * S + v * K];
    if (kind === 'tennis' || kind === 'sand') {
      for (const s of [-1, 1]) {
        const q = P(s * w * 0.44, 0);
        cyAt(q[0], kind === 'sand' ? 1.2 : 0.55, q[1], 0.05, 0.05, kind === 'sand' ? 2.4 : 1.1, '#3a3e44', 8);
      }
      const n = new T.Mesh(
        new T.PlaneGeometry(w * 0.88, 0.9),
        new T.MeshStandardMaterial({
          color: '#e8e8e4',
          transparent: true,
          opacity: 0.35,
          side: T.DoubleSide,
        }),
      );
      n.position.set(c.x, kind === 'sand' ? 1.9 : 0.55, c.z);
      n.rotation.y = TILT;
      sc.add(n);
    }
    if (kind === 'ball')
      for (const s of [-1, 1]) {
        const q = P(0, s * h * 0.43);
        cyAt(q[0], 1.7, q[1], 0.09, 0.11, 3.4, '#2a3a6a', 8);
        bxAt(q[0], 3.4, q[1], 1.8, 1.1, 0.06, '#f0f0ee', TILT);
        POSTS.push({ x: q[0], z: q[1], r: 0.3 });
      }
  };
  for (const [x, y] of [
    [485.8, 244.4],
    [526.5, 238.4],
    [493.7, 300],
    [533.5, 294],
  ])
    court(x, y, 19, 33, '#8d94ac', '#6a6fae', 'tennis');
  court(607, 266, 19, 30, '#7f8fc4', '#6a86c8', 'ball');
  for (const [x, y] of [
    [647, 258],
    [669, 255],
    [691, 252],
  ])
    court(x, y, 9.6, 20, '#cfae78', '#c9a56c', 'sand');
  for (const [x, y] of [
    [722, 268],
    [748, 264],
    [728, 322],
    [754, 318],
  ])
    court(x, y, 15.5, 33, '#a8a49a', '#a09c92', 'ball');
  {
    const c = W2([622, 297]);
    flat(new T.PlaneGeometry(3, 21), gmat('#b8a27a'), c.x, c.z, 0.03, 0.03);
  }
  // indoor badminton hall
  {
    const c = OC(657, 322),
      w = 28,
      d = 17,
      S = Math.sin(TILT),
      K = Math.cos(TILT);
    bxAt(c.x, 3.4, c.z, w, 6.8, d, '#d8d2c0', TILT);
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * Math.PI,
        x = (-Math.cos(a) * d) / 2;
      bxAt(
        c.x + x * S,
        6.7 + Math.sin(a) * 2.3,
        c.z + x * K,
        w + 0.8,
        0.14,
        (d / 10) * 1.75 * Math.max(0.55, Math.sin(a)),
        '#e8ebe8',
        TILT,
        0,
        -(Math.PI / 2 - a) * 0.62,
      );
    }
    for (let i = 0; i < 7; i++)
      bxAt(
        c.x + (-w / 2 + 2 + i * 4) * K + (d / 2 + 0.05) * S,
        5,
        c.z - (-w / 2 + 2 + i * 4) * S + (d / 2 + 0.05) * K,
        2.6,
        1.1,
        0.1,
        '#26323c',
        TILT,
      );
    SOL.push({
      p: W3(
        [
          [-w / 2, -d / 2],
          [w / 2, -d / 2],
          [w / 2, d / 2],
          [-w / 2, d / 2],
        ].map(([u, v]) => [(c.x + u * K + v * S) / 1.28 + 800, (c.z - u * S + v * K) / 1.28 + 480]),
      ),
      x: c.x,
      z: c.z,
      r: 17,
    });
    sign('BADMINTON HALL', c.x, 13, c.z, 0.7);
  }
  // the open air theatre: wide stone steps falling from the back of COS to the stage
  {
    const st = PB.find((b) => b.s === 'stage'),
      c = { x: st.x, z: st.z },
      a0 = 1.3,
      a1 = 2.82;
    const hit = (x, z) => nearSol(x, z, 1.1);
    for (let j = 0; j < 17; j++) {
      const r = 19 + j * 2.3,
        h = 0.35 + j * 0.36,
        n = Math.ceil((r * (a1 - a0)) / 3.2);
      for (let i = 0; i < n; i++) {
        const t = a0 + ((i + 0.5) / n) * (a1 - a0),
          a = t - 1.571 + 0.785 * 0,
          x = c.x + Math.cos(t - 0.0) * r,
          z = c.z + Math.sin(t) * r;
        if (hit(x, z)) continue;
        ibox(x, h / 2, z, 3.25, h, 2.3, j % 4 === 3 ? '#a8674e' : '#b9826a', Math.PI / 2 - t);
      }
    }
    const P = [];
    for (let i = 0; i <= 10; i++) {
      const t = a0 + (i / 10) * (a1 - a0);
      P.push([c.x + Math.cos(t) * 17.8, c.z + Math.sin(t) * 17.8]);
    }
    for (let i = 10; i >= 0; i--) {
      const t = a0 + (i / 10) * (a1 - a0);
      P.push([c.x + Math.cos(t) * 57, c.z + Math.sin(t) * 57]);
    }
    const cx = c.x + Math.cos((a0 + a1) / 2) * 38,
      cz = c.z + Math.sin((a0 + a1) / 2) * 38;
    SOL.push({ p: W3(P.map((q) => [q[0] / 1.28 + 800, q[1] / 1.28 + 480])), x: cx, z: cz, r: 48, oat: 1 });
    flat(new T.CircleGeometry(18, 40), gmat('#b8a898'), c.x, c.z, 0, 0.03);
  }
  // the round theatre in the yard between Tejas and Vyan
  {
    const c = OC(485, 657),
      A = 15,
      B = 22,
      p = (t, k = 1) => [c.x + Math.cos(t) * A * k, c.z + Math.sin(t) * B * k];
    for (let i = 0; i < 44; i++) {
      const t = (i / 44) * 6.283,
        q = p(t),
        n = p(t + 0.143);
      if (t > 2.9 && t < 3.5) continue;
      ibox(
        (q[0] + n[0]) / 2,
        0.55,
        (q[1] + n[1]) / 2,
        Math.hypot(n[0] - q[0], n[1] - q[1]) + 0.25,
        1.1,
        0.4,
        '#a4523c',
        -Math.atan2(n[1] - q[1], n[0] - q[0]),
      );
      if (i % 2 === 0) POSTS.push({ x: q[0], z: q[1], r: 1.1 });
    }
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 16; i++) {
        const t = -1.35 + (i / 15) * 1.7,
          q = p(t, 0.93 - j * 0.075),
          n = p(t + 0.12, 0.93 - j * 0.075);
        ibox(
          (q[0] + n[0]) / 2,
          (1.9 - j * 0.3) / 2,
          (q[1] + n[1]) / 2,
          Math.hypot(n[0] - q[0], n[1] - q[1]) + 0.3,
          1.9 - j * 0.3,
          1.7,
          j % 2 ? '#b0614a' : '#a4523c',
          -Math.atan2(n[1] - q[1], n[0] - q[0]),
        );
      }
    bxAt(c.x - 1, 0.2, c.z + 4, 7, 0.4, 5, '#4a4c50', 0.1);
    bxAt(c.x - 1, 0.42, c.z + 4, 6, 0.06, 4, '#c8c0b0', 0.1);
    POSTS.push({ x: c.x - 1, z: c.z + 4, r: 3.4 });
  }
  // covered parking beside the running track, with solar roofs
  for (const x of [398, 407]) {
    const c = W2([x, 436]);
    for (let i = 0; i < 19; i++) {
      const z = (i - 9) * 4.6,
        px = c.x + Math.sin(TILT) * z,
        pz = c.z + Math.cos(TILT) * z;
      if (nearSol(px, pz, 2)) continue;
      ibox(px, 2.75, pz, 6.4, 0.12, 4.3, i % 2 ? '#2a3c5c' : '#22324e', TILT, 0);
      if (i % 3 === 0) for (const s of [-1, 1]) cyAt(px + s * 2.4, 1.35, pz, 0.07, 0.07, 2.7, '#8a8e94', 7);
    }
  }
  // the main building, its porch and lawn, the main gate and the tree belt along the gate road
  {
    const RY = 0.128,
      o = W2([1227.5, 579.4]),
      S = Math.sin(-RY),
      K = Math.cos(-RY),
      P = (u, v) => [o.x + u * K - v * S, o.z + u * S + v * K],
      B = (u, y, v, w, h, d, c, e) => {
        const q = P(u, v);
        bxAt(q[0], y, q[1], w, h, d, c, RY, e);
      },
      R1 = '#b8402a',
      R2 = '#9c3322',
      CR = '#e8d8a8',
      ST = '#8e8272',
      GL = '#1a222c';
    // red sandstone hall with three tall windows
    B(-9, 6.3, -3, 15, 12.6, 9, R1);
    for (let y = 1; y < 12.6; y += 1.05) B(-9, y, 1.51, 15.02, 0.035, 0.03, R2);
    for (let i = 0; i < 7; i++) B(-16.5 + i * 2.5, 6.3, 1.51, 0.035, 12.6, 0.03, R2);
    B(-9, 12.7, -3, 15.5, 0.5, 9.5, R2);
    B(-9, 12.05, 1.56, 15.1, 0.5, 0.12, '#c8543a');
    B(-6, 6.5, 1.6, 8, 7.6, 0.24, CR);
    for (let i = 0; i < 3; i++) {
      const u = -8.4 + i * 2.4;
      B(u, 6.5, 1.7, 1.7, 6.9, 0.14, GL);
      for (const y of [4.6, 6.4, 8.2]) B(u, y, 1.8, 1.7, 0.07, 0.06, '#c8c0a4');
      B(u, 6.5, 1.8, 0.07, 6.9, 0.06, '#c8c0a4');
    }
    // the pale fin with the flag, the stone panel and the stair window
    B(-1.05, 8.8, 0.4, 1.1, 17.6, 5.2, CR);
    B(2.6, 7, -1.6, 6.2, 14, 6.4, ST);
    B(6.6, 7, -1.6, 1.9, 14, 6.2, GL);
    for (let i = 0; i < 9; i++) B(6.6, 1.4 + i * 1.5, 1.53, 1.9, 0.09, 0.08, '#5a5148');
    B(8.1, 7.2, -1.6, 1.1, 14.4, 6.9, R1);
    B(4.2, 14.3, -1.6, 9, 0.55, 7, R1);
    {
      const f = P(-1.05, -1.2);
      cyAt(f[0], 20, f[1], 0.05, 0.06, 5.4, '#d8d8d8', 8);
      const n = 12,
        v = [],
        c = [];
      const col = [['#ff9a3a'], ['#f6f6f2'], ['#1f8a3c']].map((q) => new T.Color(q[0]));
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < n; i++) {
          const y0 = 22.5 - r * 0.42,
            y1 = y0 - 0.42,
            p = (k) => [f[0] + (k / n) * 1.9, (Math.sin(k * 0.75) * 0.12 * k) / n];
          const a = p(i),
            b = p(i + 1);
          v.push(
            a[0],
            y0,
            f[1] + a[1],
            a[0],
            y1,
            f[1] + a[1],
            b[0],
            y1,
            f[1] + b[1],
            a[0],
            y0,
            f[1] + a[1],
            b[0],
            y1,
            f[1] + b[1],
            b[0],
            y0,
            f[1] + b[1],
          );
          for (let j = 0; j < 6; j++) c.push(col[r].r, col[r].g, col[r].b);
        }
      const g = mesh3(v);
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      add(g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 }), true);
    }
    // the long red porch with the name on it
    B(3, 4.35, 6.6, 36, 0.95, 0.35, R1);
    B(3, 4.3, 2.2, 35.8, 0.28, 8.8, '#d8cdb4');
    B(-14.9, 4.35, 2.2, 0.35, 0.95, 8.8, R1);
    B(20.9, 4.35, 2.2, 0.35, 0.95, 8.8, R1);
    B(3, 4.86, 2.2, 36.4, 0.12, 9.4, R2);
    for (let i = 0; i < 7; i++) {
      const u = -13.4 + i * 5.45;
      B(u, 2.1, 5.6, 0.42, 4.2, 0.42, CR);
      const q = P(u, 5.6);
      POSTS.push({ x: q[0], z: q[1], r: 0.42 });
      if (i % 2) {
        const l = P(u, 3);
        const g = new T.CylinderGeometry(0.28, 0.28, 0.05, 14);
        g.translate(l[0], 4.12, l[1]);
        put(g, '#fff0cc', 1);
        SRC.push({ x: l[0], y: 3.7, z: l[1], c: '#ffdca8', i: 30 });
      }
    }
    B(3, 0.09, 2.4, 34, 0.18, 8, '#a89c8c');
    B(-5, 1.9, 1.62, 5, 3.6, 0.12, GL);
    for (let i = 0; i <= 4; i++) B(-7.5 + i * 1.25, 1.9, 1.72, 0.09, 3.6, 0.08, '#c8b890');
    {
      const t = cvs(4096, 128, (g, W, H) => {
          g.clearRect(0, 0, W, H);
          g.fillStyle = '#fff';
          g.font = '600 92px Poppins';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('THAPAR INSTITUTE OF ENGINEERING & TECHNOLOGY', W / 2, H * 0.53, W - 40);
        }),
        q = P(3, 6.8),
        e = new T.Mesh(
          new T.PlaneGeometry(27, 0.84),
          new T.MeshStandardMaterial({
            map: t,
            transparent: true,
            emissive: '#fff',
            emissiveMap: t,
            emissiveIntensity: 0.55,
            roughness: 0.4,
          }),
        );
      e.position.set(q[0], 4.37, q[1]);
      e.rotation.y = RY;
      sc.add(e);
    }
    SOL.push({
      p: W3(
        [
          [-16.5, 1.5],
          [8.6, 1.5],
          [8.6, -6],
          [-16.5, -6],
        ].map(([u, v]) => P(u, v).map((n, i) => (i ? n / 1.28 + 480 : n / 1.28 + 800))),
      ),
      x: P(-4, -2)[0],
      z: P(-4, -2)[1],
      r: 14,
    });
    sign('MAIN BUILDING', o.x, 24.5, o.z, 0.8);
    // planted island in front of the porch: white and red kerb, clipped hedge, pots and little trees
    {
      const HB = [],
        n = 44,
        E = (t, a, b) => P(2 + Math.cos(t) * a, 13.4 + Math.sin(t) * b);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 6.283,
          q = E(t, 15, 2.7),
          m = E(t + 6.283 / n, 15, 2.7);
        bxAt(
          (q[0] + m[0]) / 2,
          0.16,
          (q[1] + m[1]) / 2,
          Math.hypot(m[0] - q[0], m[1] - q[1]) + 0.05,
          0.32,
          0.24,
          i % 2 ? '#e8e4da' : R1,
          Math.atan2(-(m[1] - q[1]), m[0] - q[0]),
        );
        if (i % 2 === 0) {
          const k = E(t, 15.6, 3.25);
          const g = new T.CylinderGeometry(0.27, 0.19, 0.46, 12);
          g.translate(k[0], 0.23, k[1]);
          put(g, '#b05a38');
          HB.push({ x: k[0], y: 0.4, z: k[1], s: 0.34, a: t });
        }
      }
      for (let i = 0; i < 150; i++) {
        const a = rnd() * 6.283,
          k = Math.sqrt(rnd()),
          q = E(a, 14 * k, 2.1 * k);
        HB.push({ x: q[0], z: q[1], s: 0.55 + rnd() * 0.15, a: rnd() * 6 });
      }
      for (let i = 0; i < 7; i++) {
        const q = P(-10 + i * 4, 13.4);
        cyAt(q[0], 1.1, q[1], 0.05, 0.07, 1.7, '#6a5238', 7);
        for (const [y, s] of [
          [1.2, 0.5],
          [1.85, 0.38],
        ])
          HB.push({ x: q[0], y, z: q[1], s, a: i });
      }
      spread(
        crown(46, ball(0, 0.55, 0, 0.95, 0.62), 0.62, { y0: 0, h: 1.4, droop: 0.4 }),
        leafM('oak'),
        HB,
        true,
        (q, i) => ['#7c9460', '#8aa46a', '#6c8854'][i % 3],
      );
      SOL.push({
        p: W3(
          [
            [-13, 11.4],
            [17, 11.4],
            [17, 15.4],
            [-13, 15.4],
          ].map(([u, v]) => P(u, v).map((k, i) => (i ? k / 1.28 + 480 : k / 1.28 + 800))),
        ),
        x: P(2, 13.4)[0],
        z: P(2, 13.4)[1],
        r: 16,
      });
    }
    // hedge around the main lawn
    {
      const HD = [];
      for (const l of [
        [
          [1194, 616],
          [1226, 611.5],
          [1251, 609.6],
          [1262, 612],
          [1292, 625],
        ],
        [
          [1194, 643.5],
          [1290, 629.2],
        ],
      ])
        for (let j = 0; j < l.length - 1; j++) {
          const a = W2(l[j]),
            b = W2(l[j + 1]),
            L = Math.hypot(b.x - a.x, b.z - a.z);
          for (let d = 0; d < L; d += 1.05)
            HD.push({
              x: lerp(a.x, b.x, d / L),
              z: lerp(a.z, b.z, d / L),
              s: 0.5 + rnd() * 0.1,
              t: 1.2,
              a: rnd() * 6,
            });
        }
      spread(
        crown(30, ball(0, 0.62, 0, 0.95, 0.8), 0.8, { y0: 0, h: 1.6, droop: 0.4 }),
        leafM('oak'),
        HD,
        true,
        (q, i) => ['#a4ac58', '#98a854', '#b0b464'][i % 3],
      );
    }
    sign('MAIN LAWN', X(1240), 5, Z(624), 0.5);
    {
      const q = W2([1149.3, 650.3]);
      bxAt(q[0] ?? q.x, 3.6, q.z, 15, 0.5, 5, R1, 0.128);
      for (const u of [-6.6, -2.2, 2.2, 6.6])
        bxAt(q.x + u * 0.992, 1.75, q.z - u * 0.128 + 1.9, 0.4, 3.5, 0.4, CR, 0.128);
      boardAt('AUDITORIUM', q.x + 0.33, 3.65, q.z + 2.56, 7, 0.5 * 1.5, 0.128, '#8c2f1f', '#fff4e0');
      SRC.push({ x: q.x, y: 3, z: q.z + 1, c: '#ffdca8', i: 26 });
    }
    sign('SBOP LAWNS', X(1089), 5, Z(623), 0.5);
  }
  // the girls' hostels before the skywalk: Vasudha, Ira and Ananta round one lane, with a gate on the main road
  {
    const box = (x, y, z, w, h, d, c, ry = 0, em) => bxAt(x, y, z, w, h, d, c, ry, em),
      R = '#9c3a30',
      by = (n) => PB.find((b) => b.i === n);
    // boundary wall and gate
    for (const l of [
      [
        [808.5, 470.5],
        [859.5, 464],
      ],
      [
        [870.5, 462.6],
        [911, 457.5],
      ],
      [
        [808.5, 470.5],
        [806.5, 400],
        [804, 344],
      ],
    ])
      for (let j = 0; j < l.length - 1; j++) {
        const a = W2(l[j]),
          b = W2(l[j + 1]),
          L = Math.hypot(b.x - a.x, b.z - a.z),
          n = Math.ceil(L / 6),
          r = Math.atan2(-(b.z - a.z), b.x - a.x);
        for (let i = 0; i < n; i++) {
          const k = (i + 0.5) / n,
            x = lerp(a.x, b.x, k),
            z = lerp(a.z, b.z, k),
            h = L / n / 2,
            c = Math.cos(r),
            s = Math.sin(r);
          ibox(x, 0.9, z, L / n, 1.8, 0.24, '#ded8ca', r);
          ibox(x, 1.86, z, L / n, 0.12, 0.36, R, r);
          ibox(x - c * h, 1.05, z + s * h, 0.42, 2.2, 0.42, R, r);
          SOL.push({
            p: W3(
              [
                [-h, -0.35],
                [h, -0.35],
                [h, 0.35],
                [-h, 0.35],
              ].map(([u, v]) => [(x + u * c + v * s) / 1.28 + 800, (z - u * s + v * c) / 1.28 + 480]),
            ),
            x,
            z,
            r: h + 0.6,
          });
        }
      }
    for (const x of [859.5, 870.5]) {
      const q = W2([x, 464 - (x - 859.5) * 0.127]);
      box(q.x, 1.7, q.z, 1.1, 3.4, 1.1, R, 0.13);
      box(q.x, 3.5, q.z, 1.4, 0.22, 1.4, '#efe9da', 0.13);
      POSTS.push({ x: q.x, z: q.z, r: 0.8 });
      SRC.push({ x: q.x, y: 3.2, z: q.z, c: '#ffe0b0', i: 20 });
    }
    {
      const q = W2([865, 463.3]);
      box(q.x, 4, q.z, 15.4, 0.5, 0.8, R, 0.127);
      boardAt('GIRLS HOSTELS', q.x + 0.06, 4.75, q.z + 0.45, 7, 1, 0.127, '#8c2f26', '#fff4e0');
      const g = W2([873.5, 459.5]);
      box(g.x, 1.4, g.z, 3, 2.8, 2.8, '#e6dcc4', 0.127);
      box(g.x, 2.9, g.z, 3.8, 0.2, 3.6, R, 0.127);
      box(g.x, 1.7, g.z + 1.42, 1.8, 1, 0.06, '#1a222c', 0.127);
      POSTS.push({ x: g.x, z: g.z, r: 2 });
    }
    // Ira Hall: warm cream walls with deep red bands and end piers, a red porch, and a white court with a link bridge and a glass lift tower
    {
      const b = by(59),
        E = edges(b.p),
        H = b.h;
      for (let a = 1; a <= b.f; a++) ring(b.p, a * 3.9 - 0.32, 0.42, 0.3, a === b.f ? '#8c2f26' : '#dcb468');
      ring(b.p, 0, 0.7, 0.12, R);
      for (const e of E)
        if (e.L > 6)
          for (const t of [0.7, e.L - 0.7]) {
            const q = at(e, t, 0.2);
            ibox(q[0], H / 2, q[1], 1.4, H, 0.5, R, face(e));
          }
      const w = [...E].filter((e) => e.n[0] < -0.8).sort((p, q) => q.L - p.L)[0],
        t = w.L * 0.5,
        B = (u, y, o, W, h, d, c, em) => eb(w, t + u, o, y, W, h, d, c, em);
      B(0, 3.7, 2.6, 13, 0.8, 5.6, R);
      B(0, 4.15, 2.6, 13.6, 0.14, 6.2, '#7c2a22');
      for (const u of [-5.6, -1.9, 1.9, 5.6]) B(u, 1.7, 4.9, 0.6, 3.4, 0.6, R);
      B(0, 1.6, 0.1, 5, 3.2, 0.16, '#1a222c');
      B(0, 0.1, 2.6, 12.6, 0.2, 5.4, '#b8a898');
      B(0, 6.6, 0.5, 4.2, H - 5.4, 0.9, '#c98a4a');
      const s = at(w, t, 5.45);
      boardAt('IRA HALL', s[0], 3.72, s[1], 5, 0.62, face(w), '#8c2f26', '#fff4e0');
      SRC.push({ x: s[0], y: 2.8, z: s[1], c: '#ffe0b0', i: 26 });
      const h = b.hs[0],
        cx = h.reduce((a, q) => a + q[0], 0) / h.length,
        cz = h.reduce((a, q) => a + q[1], 0) / h.length;
      box(cx, 3.75, cz, 3.2, 0.3, 15, '#e9e6da');
      box(cx, 6.7, cz, 3.6, 0.24, 15, '#efece2');
      for (const m of [-1, 1]) {
        box(cx + m * 1.5, 4.4, cz, 0.1, 1, 15, '#d8d4c6');
        for (const k of [-6, -2, 2, 6]) box(cx + m * 1.45, 3.3, cz + k, 0.3, 6.6, 0.3, '#d8d4c6');
      }
      box(cx + 17, H / 2 + 1, cz - 4, 4.4, H + 2, 4.4, '#5d8494');
      for (let i = 0; i <= 5; i++) box(cx + 17, i * 3.7 + 0.3, cz - 4, 4.56, 0.14, 4.56, '#cfdbe0');
    }
    // Ananta Hall: white blocks with glazed bays that push out at different depths
    {
      const b = by(49),
        H = b.h,
        all = [...edges(b.p), ...b.hs.flatMap((h) => edges(h))];
      for (const e of all)
        if (e.L > 7) {
          const n = Math.floor(e.L / 7.4);
          for (let i = 0; i < n; i++)
            for (let a = 1; a < b.f; a++) {
              if ((i * 5 + a * 3) % 4 > 1) continue;
              const t = ((i + 0.5) * e.L) / n + (((a * 7 + i) % 3) - 1) * 1.1,
                d = 1.3 + ((a + i * 2) % 3) * 0.5,
                W = 4.6,
                y = a * 3.9 + 1.9,
                ry = face(e);
              let q = at(e, t, d / 2);
              ibox(q[0], y - 1.62, q[1], W, 0.3, d, '#f4f3ef', ry);
              ibox(q[0], y + 1.62, q[1], W, 0.3, d, '#f4f3ef', ry);
              for (const m of [-1, 1]) {
                q = at(e, t + m * (W / 2 - 0.12), d / 2);
                ibox(q[0], y, q[1], 0.24, 3.5, d, '#efeeea', ry);
              }
              q = at(e, t, d - 0.16);
              ibox(q[0], y, q[1], W - 0.4, 3, 0.08, '#33485a', ry);
              q = at(e, t, d - 0.1);
              for (const m of [-1, 0, 1]) {
                const r = at(e, t + m * 1.4, d - 0.1);
                ibox(r[0], y, r[1], 0.08, 3, 0.08, '#e8e8e4', ry);
              }
            }
        }
      for (const e of edges(b.p)) if (e.L > 7) eb(e, e.L / 2, 0.08, 1.7, e.L * 0.8, 2.9, 0.12, '#22303c');
      const w = edges(b.p)
          .filter((e) => e.n[0] < -0.7)
          .sort((p, q) => q.L - p.L)[0],
        s = at(w, w.L / 2, 0.6);
      eb(w, w.L / 2, 1.6, 3.6, 9, 0.35, 3.4, '#f2f1ec');
      boardAt(
        'ANANTA HALL',
        at(w, w.L / 2, 3.4)[0],
        3.95,
        at(w, w.L / 2, 3.4)[1],
        5.4,
        0.62,
        face(w),
        '#3a4048',
        '#ffffff',
      );
    }
    // Vasudha Hall name stone, courts and arched porch
    {
      const q = W2([882.6, 427]);
      box(q.x, 0.45, q.z, 4.6, 0.9, 0.9, '#26262a', -Math.PI / 2 + 0.13);
      boardAt('VASUDHA HALL', q.x + 0.42, 1.65, q.z, 4, 1.5, Math.PI / 2 + 0.13, '#4a4644', '#e8e2d8');
      box(q.x, 1.65, q.z, 4.2, 1.62, 0.3, '#3c3938', -Math.PI / 2 + 0.13);
      POSTS.push({ x: q.x, z: q.z, r: 1.4 });
    }
    // red and white kerb and pots along the lane
    {
      const L = [
          [866, 460],
          [885, 451],
          [884, 420],
          [881, 380],
          [879, 346],
        ],
        HB = [];
      for (let j = 1; j < L.length - 1; j++) {
        const a = W2(L[j]),
          b = W2(L[j + 1]),
          D = Math.hypot(b.x - a.x, b.z - a.z),
          dx = (b.x - a.x) / D,
          dz = (b.z - a.z) / D;
        for (let d = 0; d < D; d += 1.5)
          for (const m of [-1, 1]) {
            const x = a.x + dx * d - dz * m * 3.1,
              z = a.z + dz * d + dx * m * 3.1;
            if (surf(x, z, 3) > 0.2 || nearSol(x, z, 0.6)) continue;
            ibox(x, 0.1, z, 0.2, 0.24, 1.46, Math.round(d / 1.5) % 2 ? '#eae6dc' : R, Math.atan2(dx, dz));
            if (Math.round(d / 1.5) % 4 === 0) {
              const g = new T.CylinderGeometry(0.25, 0.17, 0.42, 10);
              g.translate(x - dz * m * 0.5, 0.21, z + dx * m * 0.5);
              put(g, '#b8432f');
              HB.push({ x: x - dz * m * 0.5, y: 0.38, z: z + dx * m * 0.5, s: 0.36, a: d });
            }
          }
      }
      spread(
        crown(30, ball(0, 0.55, 0, 0.95, 0.62), 0.62, { y0: 0, h: 1.4, droop: 0.4 }),
        leafM('oak'),
        HB,
        true,
        (q, i) => ['#7c9460', '#a0a850'][i % 2],
      );
    }
  }
  nirvana(FNC, laneX);
  campusDetails();
  campusEdge();
  // small temple in the park
  {
    const w = W2([1095 + (753 - 1830) * 0.5033, 452 + (955 - 699) * 0.5033]);
    push(w, 4);
    const x = w.x,
      z = w.z;
    if (surf(x, z, 2) < -3) {
      bxAt(x, 0.4, z, 6.4, 0.8, 6.4, '#d8c8b0');
      bxAt(x, 2.3, z, 4, 3, 4, '#f0e2cc');
      bxAt(x, 1.9, z + 2.02, 1.3, 2.2, 0.1, '#ffc060', 0, 1);
      for (let i = 0; i < 5; i++)
        bxAt(x, 4 + i * 0.75, z, 3.6 - i * 0.62, 0.8, 3.6 - i * 0.62, i % 2 ? '#e8a050' : '#f0dcc0');
      cyAt(x, 8, z, 0.05, 0.05, 1.4, '#e8c25a', 6);
      const g = new T.ConeGeometry(0.5, 1.2, 3);
      g.rotateZ(-1.57);
      g.translate(x + 0.6, 8.3, z);
      put(g, '#ff8a1a');
      POSTS.push({ x, z, r: 3.3 });
    }
  }
  // the bonfire at Nirvana, with friends and strings of lights
  const fp = W2(FIRE);
  SRC.push((fire = { x: fp.x, y: 1.9, z: fp.z, c: '#ff7a2c', i: 70, fire: 1 }));
  for (let i = 0; i < 7; i++) {
    const g = new T.CylinderGeometry(0.09, 0.12, 1.75, 9);
    g.translate(0, 0.62, 0);
    g.rotateZ(0.62);
    g.rotateY(i * 0.9);
    g.translate(fp.x + Math.cos(i * 0.9) * 0.75, 0, fp.z - Math.sin(i * 0.9) * 0.75);
    put(g, '#3a2418');
  }
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * 6.283,
      g = stoneG(0.27 + rnd() * 0.1);
    g.translate(fp.x + Math.cos(a) * 1.7, 0.14, fp.z + Math.sin(a) * 1.7);
    put(g, '#6a6664');
  }
  {
    const g = new T.CircleGeometry(1.4, 20);
    g.rotateX(-Math.PI / 2);
    g.translate(fp.x, 0.06, fp.z);
    put(g, '#a83208', 1);
  }
  fireM = new T.Mesh(
    new T.PlaneGeometry(3.2, 4.4).translate(0, 2, 0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { t: U.t },
      vertexShader:
        'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15;}void main(){vec2 p=vec2(u.x-.5,u.y);p.x+=(fb(vec2(p.x*3.,p.y*2.6-t*2.4))-.5)*.42*p.y;float w=.33*(1.-pow(max(p.y,0.),1.15))*smoothstep(-.05,.12,p.y);float f=fb(vec2(p.x*7.,p.y*3.4-t*3.2));float d=1.-abs(p.x)/max(w,.001);float a=smoothstep(.0,.6,d+f*.9-p.y*.9-.35);a*=step(0.,d+.4);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.55,.1),smoothstep(.2,.7,a));c=mix(c,vec3(1.,.9,.5),smoothstep(.65,1.,a)*(1.-p.y));gl_FragColor=vec4(c*1.15,a);}`,
    }),
  );
  fireM.position.set(fp.x, 0, fp.z);
  sc.add(fireM);
  POSTS.push({ x: fp.x, z: fp.z, r: 1.4 });
  {
    const n = 70,
      s = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) s.set([rnd(), rnd(), rnd()], i * 3);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(s, 3));
    const p = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { t: U.t, o: { value: new T.Vector3(fp.x, 0.6, fp.z) } },
        vertexShader:
          'uniform float t;uniform vec3 o;varying float a;void main(){float k=fract(position.x+t*(.12+.2*position.y));vec3 p=o+vec3(sin(t*1.7+position.z*40.)*k*1.6+(position.y-.5)*1.4,k*11.,cos(t*1.3+position.x*50.)*k*1.6+(position.z-.5)*1.4);a=(1.-k)*step(.02,k);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(9.,60./-m.z);}',
        fragmentShader:
          'varying float a;void main(){gl_FragColor=vec4(1.8,.8,.2,a*smoothstep(.5,.1,length(gl_PointCoord-.5)));}',
      }),
    );
    p.frustumCulled = false;
    sc.add(p);
  }
  [
    ['girl', '#8a2f42', 0.5],
    ['boy', '#2f5a62', 1.6],
    ['boy', '#8a6a34', 2.7],
    ['girl', '#4a4478', -0.6],
    ['boy', '#3a5a44', 3.6],
  ].forEach(([k, c, a], i) => {
    const f = person(k, { top: c, leg: i % 2 ? '#23262f' : '#3a3f4c', hood: k === 'boy' && i === 4 });
    const x = fp.x + Math.cos(a) * 3.9,
      z = fp.z + Math.sin(a) * 3.9;
    f.g.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    f.sit = 1;
    f.g.position.set(x, -0.47, z);
    const g = new T.CylinderGeometry(0.25, 0.27, 1.9, 12);
    g.rotateZ(Math.PI / 2);
    g.rotateY(f.g.rotation.y);
    g.translate(x + Math.cos(a) * 0.08, 0.2, z + Math.sin(a) * 0.08);
    put(g, '#5a4030');
    friends.push(f);
  });
  {
    const ps = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.283 + 0.3,
        x = fp.x + Math.cos(a) * 9.5,
        z = fp.z + Math.sin(a) * 9.5;
      ps.push([x, z]);
      cyAt(x, 2.5, z, 0.06, 0.08, 5, '#4a3a30', 6);
      POSTS.push({ x, z, r: 0.15 });
    }
    ps.forEach((p, i) => {
      const q = ps[(i + 1) % 7];
      if (i === 3) return;
      for (let j = 0; j <= 14; j++) {
        const k = j / 14,
          g = new T.SphereGeometry(0.045, 6, 5);
        g.translate(lerp(p[0], q[0], k), 4.9 - Math.sin(k * 3.14) * 0.9, lerp(p[1], q[1], k));
        put(g, ['#ffd890', '#ff9a5a', '#ffe8b8'][j % 3], 1);
      }
    });
  }
  // patrol jeep of the campus guards
  {
    jeepG = new T.Group();
    {
      const [a, g, f] = [...loft(SUV), fitCar(0.38, 1.24, -1.2, 0.83, 0.84, 1.86, -1.94)];
      for (const [q, m] of [
        [a, paint('#d4d5d2')],
        [g, glassM()],
        [f, fitM()],
      ]) {
        const o = new T.Mesh(q, m);
        o.castShadow = o.receiveShadow = true;
        jeepG.add(o);
      }
      for (const s of [-1, 1]) {
        const o = boardAt('SECURITY', s * 0.852, 0.8, -0.1, 1.5, 0.2, s * 1.5708, '#8a1a18', '#ffffff');
        jeepG.add(o);
      }
    }
    const L = (x, y, z, c, w = 0.3) => {
      const m = new T.Mesh(new T.BoxGeometry(w, 0.2, 0.12), bas(c));
      m.position.set(x, y, z);
      jeepG.add(m);
      return m;
    };
    L(-0.55, 0.86, 1.95, '#fff2cc');
    L(0.55, 0.86, 1.95, '#fff2cc');
    jeepG.userData.r = L(-0.35, 1.98, -0.2, '#ff2a2a', 0.6);
    jeepG.userData.b = L(0.35, 1.98, -0.2, '#2a5aff', 0.6);
    const s = new T.SpotLight('#fff0c8', 260, 48, 0.42, 0.5, 1.3);
    s.position.set(0, 1.1, 1.9);
    s.target.position.set(0, 0.2, 16);
    jeepG.add(s, s.target);
    const cn = new T.Mesh(
      new T.ConeGeometry(4.2, 17, 22, 1, true).translate(0, -8.5, 0).rotateX(-Math.PI / 2 + 0.05),
      new T.MeshBasicMaterial({
        color: '#ffe6a8',
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    );
    cn.position.set(0, 1, 2);
    jeepG.add(cn);
    boardAt;
    sc.add(jeepG);
  }
}

let cullT = 0,
  CUL = null;
function cull(now) {
  if (now - cullT < 350) return;
  cullT = now;
  CUL ??= sc.children
    .filter((o) => o.isInstancedMesh && o.boundingSphere && o.frustumCulled)
    .map((o) => {
      const g = o.geometry,
        n = (g.index ? g.index.count : g.attributes.position.count) / 3,
        tree = !!o.material.alphaTest || !!o.material.normalMap;
      return [o, tree ? 430 : n > 300 ? 110 : 210, o.castShadow];
    });
  const k = todK === 'night' ? (QL > 2 ? 1 : QL === 2 ? 0.8 : 0.6) : todK === 'evening' ? 1.5 : 2.2,
    p = cam.position;
  for (const [o, d, s] of CUL) {
    const b = o.boundingSphere,
      D = Math.hypot(b.center.x - p.x, b.center.z - p.z) - b.radius;
    const l = o.userData.lod;
    o.visible = l
      ? p.y > 60
        ? l[0] === 0
        : (!l[0] || D >= l[0]) && D < (l[0] ? l[1] * k : l[1])
      : D < d * k || p.y > 60;
    if (s) o.castShadow = D < 95;
  }
  for (const o of sc.children)
    if (o.isMesh && !o.isInstancedMesh && o.castShadow !== undefined && o.userData.bx === undefined) {
      o.geometry.computeBoundingSphere?.();
      o.userData.bx = 1;
    }
}
let lodX = 1e9,
  lodZ = 0;
const lodM = new T.Matrix4(),
  lodQ = new T.Quaternion(),
  lodU = new T.Vector3(0, 1, 0);
function trees(x, z, far) {
  if (Math.hypot(x - lodX, z - lodZ) < 4) return;
  lodX = x;
  lodZ = z;
  for (const l of LODS) {
    const N = l.T.map((q) => [Math.hypot(q.x - x, q.z - z), q])
      .filter((a) => a[0] < far)
      .sort((a, b) => a[0] - b[0])
      .slice(0, Math.ceil(l.NM * [0, 0.25, 0.6, 1][QL]));
    const S = new Set(N.map((a) => a[1])),
      dirty = new Set();
    for (const q of l.T) {
      const on = S.has(q);
      if (on === !!q.near) continue;
      q.near = on;
      const k = on ? 0 : q.s;
      for (const [I, i] of q.ref) {
        lodM.compose(
          new T.Vector3(q.x, 0, q.z),
          lodQ.setFromAxisAngle(lodU, q.a),
          new T.Vector3(k, k * (on ? 1 : q.t || 1), k),
        );
        I.setMatrixAt(i, lodM);
        dirty.add(I);
      }
    }
    dirty.forEach((I) => (I.instanceMatrix.needsUpdate = true));
    N.forEach(([, q], i) => {
      lodM.compose(
        new T.Vector3(q.x, 0, q.z),
        lodQ.setFromAxisAngle(lodU, q.a),
        new T.Vector3(q.s, q.s * (q.t || 1), q.s),
      );
      l.hb.setMatrixAt(i, lodM);
      l.hl.setMatrixAt(i, lodM);
      l.hl.setColorAt(i, q.c);
    });
    l.hb.count = l.hl.count = N.length;
    l.hb.instanceMatrix.needsUpdate = l.hl.instanceMatrix.needsUpdate = true;
    if (l.hl.instanceColor) l.hl.instanceColor.needsUpdate = true;
  }
}
