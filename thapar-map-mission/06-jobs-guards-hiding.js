/* ---------- jobs and hiding places ---------- */
let useKey = false,
  jobM = [],
  HP = [];
const target = () => G.jobs[G.done] ?? (G.done === NJ ? FINALE : undefined),
  goal = () => W2((target() ?? FINALE).at);
function props() {
  const box = (g, w, h, d, x, y, z, c, m) => {
      const q = new T.Mesh(new T.BoxGeometry(w, h, d), m || lam(c));
      q.position.set(x, y, z);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      return q;
    },
    cyl = (g, a, b, h, x, y, z, c, n = 12) => {
      const q = new T.Mesh(new T.CylinderGeometry(a, b, h, n), lam(c));
      q.position.set(x, y, z);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      return q;
    };
  for (const J of JOBS) {
    const g = new T.Group(),
      p = W2(J.at),
      it = new T.Group();
    g.position.set(p.x, 0, p.z);
    g.add(it);
    if (J.k === 'shots') {
      it.add(skyshotBox(0.62));
      const r = skyshotBox(0.42);
      r.position.set(1.1, 0, 0.35);
      r.rotation.y = 0.5;
      it.add(r);
    }
    if (J.k === 'coffee') {
      cyl(it, 0.3, 0.22, 0.62, 0.5, 1.7, -3.2, '#c99a6a', 20);
      cyl(it, 0.32, 0.32, 0.07, 0.5, 2.04, -3.2, '#f4f1ea', 20);
      cyl(it, 0.03, 0.03, 0.6, 0.58, 2.3, -3.2, '#d8362a', 8).rotation.z = -0.15;
    }
    if (J.k === 'match') {
      cyl(g, 0.38, 0.42, 0.85, 0, 0.42, 0, '#8d8a84', 16);
      box(it, 0.62, 0.2, 0.42, 0, 0.98, 0, '#d8402a');
      box(it, 0.5, 0.03, 0.32, 0, 1.09, 0, '#ffd24a');
      for (let i = 0; i < 4; i++) {
        box(it, 0.03, 0.03, 0.3, -0.12 + i * 0.08, 1.0, 0.32, '#e8d2a4');
        box(it, 0.045, 0.045, 0.06, -0.12 + i * 0.08, 1.0, 0.48, '#7a1c16');
      }
    }
    if (J.k === 'dog') {
      cyl(g, 0.34, 0.26, 0.16, 0, 0.08, 0, '#a9b3bd', 20);
      for (let i = 0; i < 5; i++)
        cyl(
          it,
          0.09,
          0.09,
          0.04,
          ((i % 3) - 1) * 0.12,
          0.18 + (i > 2 ? 0.05 : 0),
          (i % 2) * 0.1 - 0.05,
          '#c98f4a',
          12,
        );
    }
    if (J.k === 'notice') {
      for (const s of [-1, 1]) cyl(g, 0.06, 0.06, 2.5, s * 1.15, 1.25, -1, '#5a5f68');
      box(g, 2.5, 1.55, 0.08, 0, 1.75, -1, '#8a6a44');
      box(g, 2.3, 1.35, 0.03, 0, 1.75, -0.95, '#b98d5a');
      const q = new T.Mesh(
        new T.PlaneGeometry(2, 1.125),
        new T.MeshStandardMaterial({ map: cvs(640, 360, (c) => posterPic(c, 640, 360)), roughness: 0.8 }),
      );
      q.position.set(0, 1.75, -0.92);
      g.add(q);
      g.userData.stuck = q;
    }
    if (J.k === 'flag') {
      cyl(it, 0.035, 0.035, 3, 0, 1.5, 0, '#c9ccd2', 10);
      const q = new T.Mesh(
        new T.PlaneGeometry(1.7, 1, 12, 1),
        new T.MeshStandardMaterial({
          side: T.DoubleSide,
          roughness: 0.85,
          map: cvs(340, 200, (c) => {
            c.fillStyle = '#1f3df5';
            c.fillRect(0, 0, 340, 200);
            c.fillStyle = '#fff';
            c.font = '150px VT323';
            c.textAlign = 'center';
            c.fillText('MLSC', 170, 142);
          }),
        }),
      );
      const v = q.geometry.attributes.position;
      for (let i = 0; i < v.count; i++) v.setZ(i, Math.sin((v.getX(i) + 0.85) * 3.4) * 0.09);
      q.geometry.computeVertexNormals();
      q.position.set(0.88, 2.45, 0);
      q.castShadow = true;
      it.add(q);
    }
    if (J.k === 'parcel') {
      const m = new T.MeshStandardMaterial({
        roughness: 0.85,
        map: cvs(256, 256, (c) => {
          c.fillStyle = '#b98a56';
          c.fillRect(0, 0, 256, 256);
          c.fillStyle = '#d9c08c';
          c.fillRect(108, 0, 40, 256);
          c.fillStyle = '#f4f1ea';
          c.fillRect(24, 150, 120, 76);
          c.fillStyle = '#14172b';
          c.font = '34px VT323';
          c.fillText('SKY SHOT', 32, 182);
          c.fillText('NIRVANA', 32, 212);
        }),
      });
      box(it, 0.95, 0.7, 0.8, 0, 0.36, 0, 0, m);
      box(it, 0.6, 0.42, 0.5, 0.05, 0.92, 0, 0, m).rotation.y = 0.3;
      const f = person('boy', { top: '#c8322a', leg: '#23262f' });
      f.g.position.set(p.x + 0.2, 0, p.z - 1.7);
      f.only = J;
      friends.push(f);
    }
    if (J.k === 'guitar') {
      cyl(it, 0.55, 0.55, 0.2, 0, 1, 0, '#c8743a', 18).rotation.x = 1.57;
      cyl(it, 0.4, 0.4, 0.2, 0, 1.65, 0, '#c8743a', 18).rotation.x = 1.57;
      box(it, 0.16, 1.5, 0.1, 0, 2.6, 0, '#4a2a1a');
      box(it, 0.32, 0.4, 0.1, 0, 3.4, 0, '#2a1a12');
      it.rotation.z = 0.2;
    }
    if (J.k === 'cctv') {
      cyl(g, 0.14, 0.18, 5, 0, 2.5, 0, '#6a7488');
      box(it, 0.5, 0.5, 1.2, 0.3, 5, 0.4, '#e8ecf4');
      box(it, 0.1, 0.14, 0.14, 0.56, 5, 0.9, 0, bas('#ff3a3a'));
      box(g, 1.1, 1.5, 0.5, 0, 1.3, -0.1, '#4a5a78');
      box(g, 0.2, 0.2, 0.1, 0.2, 1.6, 0.2, 0, bas('#4aff7a'));
    }
    if (J.k === 'key') {
      box(g, 3, 0.18, 0.9, 0, 0.8, 0, '#8a5a34');
      box(g, 3, 0.9, 0.14, 0, 1.3, -0.45, '#8a5a34');
      for (const s of [-1, 1]) box(g, 0.16, 0.8, 0.8, s * 1.2, 0.4, 0, '#39405e');
      cyl(it, 0.26, 0.26, 0.3, 0, 1.25, 0, '#ffd34d').rotation.x = 1.57;
      box(it, 0.5, 0.18, 0.24, 0.35, 1.35, 0, '#ffd34d');
    }
    if (J.k === 'maggi') cyl(it, 0.4, 0.3, 0.4, 0, 1.6, -3.2, '#ffe04d');
    const ring = new T.Mesh(
      new T.RingGeometry(2.6, 3.1, 36).rotateX(-Math.PI / 2),
      bas('#ffd34d', { transparent: true, opacity: 0.7, depthWrite: false }),
    );
    ring.position.y = 0.22;
    g.add(ring);
    sc.add(g);
    jobM.push({ j: J, g, it, ring });
  }
  const nm = { drum: 'water drum', bin: 'dustbin', auto: 'auto', car: 'car', tent: 'tent' };
  for (const [k, x, y] of HIDES) {
    const g = new T.Group(),
      p = W2([x, y]);
    push(p, 1.8);
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ((x * 7) % 31) / 10;
    if (k === 'drum') {
      const m = new T.MeshStandardMaterial({ color: '#1f4f8a', roughness: 0.45 }),
        P = [
          [0, 2.02],
          [0.3, 2.02],
          [0.34, 2.1],
          [0.42, 2.1],
          [0.44, 2],
          [0.8, 1.94],
          [0.93, 1.84],
          [0.95, 1.6],
          [0.99, 1.56],
          [0.99, 1.5],
          [0.95, 1.46],
          [0.95, 1.06],
          [0.99, 1.02],
          [0.99, 0.96],
          [0.95, 0.92],
          [0.95, 0.5],
          [0.99, 0.46],
          [0.99, 0.4],
          [0.95, 0.36],
          [0.95, 0.05],
          [0, 0.03],
        ]
          .map((p) => new T.Vector2(...p))
          .reverse(),
        q = new T.Mesh(new T.LatheGeometry(P, 40), m);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
    }
    if (k === 'bin') {
      box(g, 2.3, 1.7, 1.5, 0, 1.05, 0, '#2f9a5a');
      const l = box(g, 2.4, 0.16, 1.7, 0, 2, 0, '#1f6a3f');
      l.rotation.x = -0.14;
      for (const s of [-1, 1]) cyl(g, 0.2, 0.2, 0.2, s * 0.9, 0.2, 0.5, '#1b1d2c').rotation.z = 1.57;
    }
    if (k === 'tent') {
      const s = new T.SphereGeometry(1.75, 6, 8, 0, 6.3, 0, 1.571),
        m = new T.MeshStandardMaterial({
          color: x % 2 ? '#8a4a22' : '#3a4a6a',
          roughness: 0.7,
          side: T.DoubleSide,
        }),
        q = new T.Mesh(toCreasedNormals(s, 0.5), m);
      q.scale.set(1, 0.85, 1.15);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      const d = new T.Mesh(
        new T.CircleGeometry(0.62, 20, 0, 3.1416),
        new T.MeshStandardMaterial({ color: '#0c0d10', roughness: 1 }),
      );
      d.scale.y = 1.7;
      d.position.set(0, 0.03, 1.78);
      d.rotation.x = -0.32;
      g.add(d);
      for (const s of [-1, 1]) {
        const p = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.5, 5), lam('#c8c8c8'));
        p.position.set(s * 1.9, 0.4, 1.2);
        p.rotation.z = s * 1;
        g.add(p);
      }
    }
    if (k === 'auto') {
      const q = new T.Mesh(
        tinted([
          [
            prof(
              [
                [-1.35, 0.35],
                [0.9, 0.35],
                [1.3, 0.6],
                [1.2, 1.15],
                [0.95, 1.2],
                [-1.35, 1.2],
              ],
              1.35,
            ),
            '#1c5432',
          ],
          [
            prof(
              [
                [-1.35, 2],
                [0.8, 2],
                [0.95, 1.9],
                [0.7, 2.12],
                [-1.3, 2.14],
              ],
              1.4,
            ),
            '#d8a820',
          ],
          [B3(1.3, 0.8, 0.06, 0, 1.6, -1.32), '#1a2028'],
          [B3(1.2, 0.5, 0.5, 0, 0.95, -0.75), '#3a2a24'],
          ...[-1, 1].flatMap((a) => [
            [B3(0.05, 0.85, 0.05, a * 0.66, 1.6, 0.95), '#1a2028'],
            [B3(0.05, 0.85, 0.05, a * 0.66, 1.6, -0.2), '#1a2028'],
            [wheel(a * 0.6, 0.32, -0.9, 0.32, 0.18), '#101216'],
          ]),
          [wheel(0, 0.32, 1.15, 0.32, 0.16), '#101216'],
          [B3(0.2, 0.2, 0.06, 0, 0.95, 1.34), '#fff2cc'],
        ]),
        new T.MeshStandardMaterial({ vertexColors: true }),
      );
      q.castShadow = true;
      g.add(q);
    }
    if (k === 'car') {
      const [b, gl, f] = carParts();
      for (const [q, m] of [
        [b, paint('#7a1a16')],
        [gl, glassM()],
        [f, fitM()],
      ]) {
        const o = new T.Mesh(q, m);
        o.castShadow = o.receiveShadow = true;
        g.add(o);
      }
    }
    const e = new T.Sprite(new T.SpriteMaterial({ map: hideT(), transparent: true, depthWrite: false }));
    e.scale.set(0.8, 0.8, 1);
    e.position.y = 2.7;
    g.add(e);
    sc.add(g);
    HP.push({ x: p.x, z: p.z, g, e, n: nm[k] });
    POSTS.push({ x: p.x, z: p.z, r: k === 'car' || k === 'auto' || k === 'tent' ? 1.35 : 1.05 });
  }
}
const hT = {},
  hideT = (c = '#4fd0ff') =>
    (hT[c] ??= cvs(96, 96, (g) => {
      g.fillStyle = '#0a1030e0';
      g.beginPath();
      g.arc(48, 48, 44, 0, 7);
      g.fill();
      g.strokeStyle = c;
      g.lineWidth = 6;
      g.stroke();
      g.font = '70px VT323';
      g.textAlign = 'center';
      g.fillStyle = c;
      g.fillText('E', 49, 69);
    }));
const nearHide = () => HP.map((h) => [h, Math.hypot(h.x - G.x, h.z - G.z)]).sort((a, b) => a[1] - b[1])[0];
const nearCyc = () => cyc.map((c) => [c, Math.hypot(c.x - G.x, c.z - G.z)]).sort((a, b) => a[1] - b[1])[0];
function off2() {
  const c = G.ride;
  G.ride = null;
  c.x = G.x - Math.cos(G.a) * 0.9;
  c.z = G.z + Math.sin(G.a) * 0.9;
  c.a = G.a;
  G.v = Math.min(G.v, RUN);
}
function tryHide() {
  if (!G || G.end) return;
  if (G.roam) {
    const [c, e] = nearCyc();
    if (G.ride) off2();
    else if (e < 3.2) {
      G.ride = c;
      tone(1700, 0.1, 'triangle', 0.2);
    }
    return;
  }
  if (G.hide) return unhide();
  const [h, d] = nearHide(),
    [c, e] = nearCyc();
  if (d > 4 || (!G.ride && e < 3.2 && e < d)) {
    if (G.ride) off2();
    else if (e < 3.2) {
      G.ride = c;
      tone(1700, 0.1, 'triangle', 0.2);
      tone(1700, 0.3, 'triangle', 0.2, 0, 0.13);
      say('You took a cycle. Fast, but loud!');
    }
    return;
  }
  if (G.ride) off2();
  for (const g of GA)
    if (g.st === 'chase' && Math.hypot(g.x - G.x, g.z - G.z) < 3) {
      say('Too close! He saw you climb in.');
      return;
    }
  G.hide = h;
  G.hideT = 0;
  G.v = 0;
  tone(180, 0.12, 'square', 0.08, 90);
  nz(0.12, 0.4, 700);
}
function unhide() {
  const h = G.hide;
  if (!h) return;
  G.hide = null;
  nz(0.12, 0.4, 900);
}
function jobAnim(t, play) {
  if (G.roam) {
    for (const j of jobM) j.g.visible = false;
  }
  const pl = play;
  play = play && !G.roam;
  for (const j of jobM) {
    const on = play && G.done < NJ && target() === j.j;
    j.ring.visible = on;
    j.ring.material.opacity = 0.45 + 0.3 * Math.sin(t * 5);
    if (j.g.userData.stuck) j.g.userData.stuck.visible = G.jobs.indexOf(j.j) < G.done;
    if (!['maggi', 'coffee', 'cctv', 'flag'].includes(j.j.k))
      j.it.position.y = on ? 0.12 + 0.12 * Math.sin(t * 4) : 0;
  }
  for (const c of cyc) {
    const me = G.ride === c;
    c.m.visible = !me || pl;
    if (me) {
      c.x = G.x;
      c.z = G.z;
      c.a = G.a;
      c.y = G.y || 0;
    }
    c.m.position.set(c.x, c.y || 0, c.z);
    c.m.rotation.set(0, c.a, me ? 0 : 0.16);
    c.e.visible =
      pl &&
      !me &&
      Math.hypot(c.x - G.x, c.z - G.z) > 3.4 &&
      !G.ride &&
      !G.hide &&
      Math.hypot(c.x - G.x, c.z - G.z) < 30;
    c.e.position.set(c.x, 2.4, c.z);
  }
  for (const h of HP) {
    h.e.visible =
      play && !G.hide && Math.hypot(h.x - G.x, h.z - G.z) > 4.2 && Math.hypot(h.x - G.x, h.z - G.z) < 24;
    if (G.hide === h) {
      h.g.rotation.z = calm ? 0 : Math.sin(t * 18) * 0.02 * Math.max(0, 1 - G.hideT);
    } else h.g.rotation.z = 0;
  }
}
let jk = '';
function jobHud() {
  if (G.roam) {
    const u = $('use'),
      n = nearCyc()[1] < 3.2;
    u.hidden = !(G.ride || n);
    u.firstChild.textContent = G.ride ? 'E: get off the cycle' : 'E: ride the cycle';
    u.lastChild.style.display = 'none';
    const l = place();
    if ($('plc').textContent !== l) $('plc').textContent = l;
    return;
  }
  const k = G.done + G.jobs.map((j) => j.k).join();
  if (k !== jk) {
    jk = k;
    $('jobs').textContent = '';
    G.jobs.forEach((j, i) =>
      $('jobs').append(el('li', `${i + 1}. ${j.t}, ${j.w}`, i < G.done ? 'ok' : i === G.done ? 'now' : '')),
    );
    $('jobs').append(el('li', `${NJ + 1}. ${FINALE.t}, ${FINALE.w}`, G.done === NJ ? 'now' : ''));
  }
  const J = target(),
    jd = J ? Math.hypot(W2(J.at).x - G.x, W2(J.at).z - G.z) : 9e9,
    [h, d] = nearHide(),
    u = $('use');
  let t = '';
  if (!G.end) {
    if (G.hide) t = 'Hidden in the ' + G.hide.n + '. Move to get out';
    else if (J && jd < 3.4) t = 'Hold E: ' + J.t;
    else if (!G.ride && nearCyc()[1] < 3.2 && nearCyc()[1] < d) t = 'E: ride the cycle';
    else if (d < 4) t = 'E: hide in the ' + h.n;
    else if (G.ride) t = 'E: get off';
  }
  u.hidden = !t;
  u.firstChild.textContent = t;
  u.lastChild.style.display = J && jd < 3.4 && !G.hide ? '' : 'none';
  u.lastChild.firstChild.style.width = (J ? G.work / J.s : 0) * 100 + '%';
}
/* ---------- actors ---------- */
let fwk,
  ghost = { d: null },
  hero,
  heroes = {},
  GA = [],
  DO = [],
  G = null,
  mode = 'intro',
  name = 'Player',
  yaw = 0,
  pitch = 0.3,
  camD = 8,
  last = [],
  bagel;
const keys = {};
const REACH = 25,
  HALF = 0.47;
function cone() {
  const n = 16,
    v = [],
    ix = [];
  v.push(0, 0, 0);
  for (let i = 0; i <= n; i++) v.push(0, 0, 0);
  for (let i = 0; i < n; i++) ix.push(0, i + 1, i + 2);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  const c = [1, 1, 1];
  for (let i = 0; i <= n; i++) c.push(0.12, 0.12, 0.12);
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color: '#ffe08a',
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  m.position.y = 0.2;
  m.frustumCulled = false;
  sc.add(m);
  return m;
}
/* the character the player chose */
function setHero(k) {
  hero = heroes[k] ?? heroes.boy;
  for (const h of Object.values(heroes)) h.g.visible = false;
  hero.hands[1].add(bagel);
  store.set('hero', hero.kind);
  for (const b of document.querySelectorAll('#who button')) {
    b.className = b.dataset.k === hero.kind ? 'go' : '';
    b.setAttribute('aria-pressed', b.dataset.k === hero.kind);
  }
}
function actors() {
  heroes = {
    boy: person('boy', { top: '#22344e', leg: '#1d2027', hood: 1, pack: 1, skin: 0, h: 1.78 }),
    girl: person('girl', { top: '#a5325c', leg: '#20242e', shoe: '#e6e2da', pack: 1, skin: 0, h: 1.67 }),
  };
  bagel = new T.Mesh(new T.CylinderGeometry(0.05, 0.036, 0.075, 16), lam('#d8c8a0'));
  bagel.position.set(0, -0.03, 0.05);
  setHero(store.get('hero', 'boy'));
  GA = PATROL.map((p, i) => {
    const w = p.n === 'warden',
      f = w
        ? person('guard', { cap: 0, top: '#5a2a32', leg: '#23262c', shoe: '#15110e', skin: 3, h: 1.7 })
        : person('guard', {
            top: '#8f7d55',
            leg: '#6a5d3e',
            shoe: '#15110e',
            skin: 1 + (i % 3),
            h: 1.7 + (i % 3) * 0.035,
          }),
      t = new T.Mesh(
        new T.CylinderGeometry(0.028, 0.02, 0.2, 14),
        new T.MeshStandardMaterial({ color: '#15181d', roughness: 0.35, metalness: 0.7 }),
      );
    t.position.set(0, -0.09, 0.01);
    f.hands[1].add(t);
    const b = new T.Mesh(new T.CylinderGeometry(0.024, 0.024, 0.006, 14), bas('#fffbe0'));
    b.material.color.multiplyScalar(3);
    b.position.set(0, -0.195, 0.01);
    f.hands[1].add(b);
    if (!w) {
      const q = new T.Mesh(new T.CylinderGeometry(0.013, 0.017, 0.95, 9), lam('#5a3a20'));
      q.position.set(0, -0.02, 0.05);
      q.rotation.x = 1.35;
      f.hands[0].add(q);
    }
    const e = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, map: null }));
    e.scale.set(0.75, 0.75, 1);
    e.position.y = 2.25;
    e.visible = false;
    f.g.add(e);
    return {
      f,
      e,
      b,
      c: cone(),
      pts: p.p.map((q) => {
        const o = W2(q);
        push(o, 0.8);
        return o;
      }),
      v: p.v,
      w,
    };
  });
  /* students out for a walk, only in free roam */
  [
    [
      'girl',
      '#7a5a2a',
      [
        [609, 560],
        [609, 512],
        [640, 505],
      ],
    ],
    [
      'boy',
      '#5a5f66',
      [
        [575, 498],
        [549, 484],
        [600, 484],
      ],
    ],
    [
      'girl',
      '#8a3a4a',
      [
        [549, 485],
        [538, 480],
        [556, 486],
      ],
    ],
    [
      'boy',
      '#2f4a3a',
      [
        [640, 480],
        [667, 497],
        [660, 478],
      ],
    ],
    [
      'girl',
      '#3a4f7a',
      [
        [742, 512],
        [757, 524],
        [800, 564],
      ],
    ],
    [
      'boy',
      '#8a4a2a',
      [
        [800, 566],
        [770, 540],
        [742, 512],
      ],
    ],
  ].forEach(([k, c, p], i) => {
    const f = person(k, { top: c, leg: i % 2 ? '#2a2e38' : '#3f3a36', pack: k === 'boy' && i % 4 === 1 });
    walkers.push({
      f,
      pts: p.map((q) => {
        const o = W2(q);
        push(o, 0.8);
        return o;
      }),
      i: 1,
      x: 0,
      z: 0,
      a: 0,
      v: 1.25 + rnd() * 0.35,
      sp: 0,
      wait: 0,
    });
    const w = walkers[i];
    w.x = w.pts[0].x;
    w.z = w.pts[0].z;
  });
  for (let i = 0; i < 2; i++) {
    const s = new T.SpotLight('#ffe9c0', 110, 36, 0.46, 0.7, 1.35);
    sc.add(s, s.target);
    spots.push(s);
  }
  cam.updateMatrixWorld();
  {
    const N = 7,
      M = 170,
      p = new Float32Array(N * M * 3),
      c = new Float32Array(N * M * 3),
      b = new Float32Array(N * M),
      f = W2(FIRE),
      cs = ['#ff5a4a', '#ffd34d', '#5ad0ff', '#ff8ad0', '#8aff9a', '#ffb060', '#b090ff'].map(
        (x) => new T.Color(x),
      );
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const k = i * M + j,
          u = rnd() * 2 - 1,
          a = rnd() * 6.283,
          r = 0.75 + rnd() * 0.25,
          s = Math.sqrt(1 - u * u);
        p.set([s * Math.cos(a) * r, u * r, s * Math.sin(a) * r], k * 3);
        c.set(cs[i].toArray(), k * 3);
        b[k] = i;
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('col', new T.BufferAttribute(c, 3));
    g.setAttribute('b', new T.BufferAttribute(b, 1));
    fwk = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { q: { value: 9 } },
        vertexShader:
          'attribute vec3 col;attribute float b;uniform float q;varying vec3 c;varying float a;void main(){float t=q-.25-b*.42;float k=1.-exp(-t*2.6);vec3 o=vec3(sin(b*2.4)*26.,26.+mod(b*7.,13.),8.+cos(b*1.7)*16.);vec3 p=o+position*13.*k-vec3(0.,1.9*t*t,0.);a=step(0.,t)*max(0.,1.-t/2.1);c=mix(vec3(1.),col,min(1.,t*3.))*2.6;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(14.,300./-m.z)*step(.01,a);}',
        fragmentShader:
          'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,a*a*smoothstep(.5,.05,d));}',
      }),
    );
    fwk.position.set(f.x + 12, 0, f.z - 4);
    fwk.frustumCulled = false;
    fwk.visible = false;
    sc.add(fwk);
    const gf = person('boy', { hood: 1 }),
      gm = new T.MeshBasicMaterial({
        color: '#6fc8ff',
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
    gf.g.traverse((o) => {
      if (o.isMesh) {
        o.material = gm;
        o.castShadow = false;
      }
    });
    gf.g.visible = false;
    const tg = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false }));
    tg.scale.set(2.6, 0.58, 1);
    tg.visible = false;
    sc.add(tg);
    ghost = { f: gf, tag: tg, d: null, a: 0 };
  }
  DO = DOGS.map((p, i) => {
    const g = new T.Group(),
      m = lam(i ? '#8a6444' : '#d8b98a'),
      a = (w, h, d, x, y, z) => {
        const q = new T.Mesh(new T.BoxGeometry(w, h, d), m);
        q.position.set(x, y, z);
        q.castShadow = true;
        g.add(q);
        return q;
      };
    a(0.42, 0.42, 1.05, 0, 0.62, 0);
    const hd = a(0.36, 0.36, 0.42, 0, 0.95, 0.62);
    a(0.2, 0.16, 0.26, 0, 0.88, 0.92);
    a(0.1, 0.18, 0.08, -0.14, 1.2, 0.56);
    a(0.1, 0.18, 0.08, 0.14, 1.2, 0.56);
    const tl = a(0.08, 0.08, 0.5, 0, 0.85, -0.7);
    tl.rotation.x = 0.7;
    for (const x of [-0.15, 0.15]) for (const z of [-0.38, 0.38]) a(0.12, 0.5, 0.12, x, 0.25, z);
    const q = W2(p);
    g.position.set(q.x, 0, q.z);
    g.rotation.y = i * 2 + 1;
    sc.add(g);
    return { g, tl, hd, x: q.x, z: q.z };
  });
  stone = new T.Mesh(new T.IcosahedronGeometry(0.18, 0), lam('#cfd3e0'));
  stone.visible = false;
  sc.add(stone);
  MK = { '?': mark('?', '#ffd34d'), '!': mark('!', '#ff4a4a') };
}
let stone, MK;
const mark = (t, c) =>
  cvs(64, 64, (g) => {
    g.font = '600 54px Poppins';
    g.textAlign = 'center';
    g.lineWidth = 9;
    g.strokeStyle = '#0a1030';
    g.strokeText(t, 32, 52);
    g.fillStyle = c;
    g.fillText(t, 32, 52);
  });
