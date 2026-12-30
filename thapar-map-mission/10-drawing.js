/* ---------- drawing a frame ---------- */
let post = true,
  QL = 3,
  qt0 = 0;
const quality = (l) => {
    QL = l;
    post = l > 1;
    scenePass.ao = l > 2;
    tufts.geometry.instanceCount = [0, 3500, 8000, 15000][l];
    lodX = 1e9;
  },
  setLow = () => {
    const l = cfg.fx === 'low';
    ql = l ? 0.75 : 1;
    R.shadowMap.enabled = moon.castShadow = !l;
    sc.traverse((o) => {
      if (o.material) o.material.needsUpdate = true;
    });
  };
let pv = 0,
  slow = 16,
  ql = 1,
  qa = 0;
function draw(now, dt) {
  const w = innerWidth,
    h = innerHeight,
    D = Math.min(devicePixelRatio || 1, 1.5) * ql,
    cv = $('w');
  if (R.getPixelRatio() !== D || cv.dataset.s !== w + 'x' + h) {
    R.setPixelRatio(D);
    R.setSize(w, h, false);
    composer.setPixelRatio(D);
    composer.setSize(w, h);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    cv.dataset.s = w + 'x' + h;
  }
  const t = now / 1000,
    play = mode === 'play' || mode === 'map';
  hero.g.position.set(G.x, G.y || 0, G.z);
  stride(hero, G.ride ? 0 : G.v, dt, G.cr);
  hero.g.rotation.set(0, G.a, 0);
  if (G.ride) {
    const ph = (hero.ph = (hero.ph || 0) + G.v * dt * 0.55);
    hero.g.position.y = 0.05 + (G.y || 0);
    hero.g.position.x -= Math.sin(G.a) * 0.2;
    hero.g.position.z -= Math.cos(G.a) * 0.2;
    hero.B.Spine.rotation.x = 0.32;
    hero.B.Neck.rotation.x = -0.25;
    for (const [s, q, o] of [
      ['Left', 0.1, 0],
      ['Right', -0.1, 3.1416],
    ]) {
      const k = Math.sin(ph + o),
        c = Math.cos(ph + o);
      aim(hero, s + 'UpLeg', s + 'Leg', q, -0.62 - k * 0.3, 0.8);
      aim(hero, s + 'Leg', s + 'Foot', 0, -1, -0.28 + c * 0.22);
      aim(hero, s + 'Arm', s + 'ForeArm', q * 2.2, -0.62, 0.72);
      aim(hero, s + 'ForeArm', s + 'Hand', q * 0.6, -0.3, 0.95);
    }
  }
  if (!G.ride && G.y) hero.g.position.y = (hero.g.position.y < G.y - 0.5 ? hero.g.position.y : 0) + G.y;
  bagel.visible = G.done > 0 && !G.roam;
  hero.g.visible = play && !G.hide;
  jobAnim(t, play);
  if (G.res === 'win')
    for (const [s, q] of [
      ['Left', 0.35],
      ['Right', -0.35],
    ]) {
      aim(hero, s + 'Arm', s + 'ForeArm', q, 1, 0.1 + Math.sin(t * 10) * 0.15);
      aim(hero, s + 'ForeArm', s + 'Hand', -q * 0.4, 1, 0);
    }
  GA.forEach((g) => {
    g.f.g.position.x = g.x;
    g.f.g.position.z = g.z;
    stride(g.f, g.sp, dt, false);
    g.f.g.rotation.set(0, g.a, 0);
    aim(g.f, 'RightArm', 'RightForeArm', -0.22, -0.93, 0.28);
    aim(g.f, 'RightForeArm', 'RightHand', 0.08, -0.22, 1);
    g.c.visible = !G.roam && play;
    const m = G.roam ? null : g.st === 'chase' ? '!' : g.st === 'look' || g.see > 0.12 ? '?' : null;
    g.e.visible = !!m && play;
    if (m && g.e.material.map !== MK[m]) {
      g.e.material.map = MK[m];
      g.e.material.needsUpdate = true;
    }
    const p = g.c.geometry.attributes.position;
    for (let i = 0; i <= 16; i++) {
      const a = g.a + ((i / 16) * 2 - 1) * HALF,
        x = Math.sin(a) * REACH,
        z = Math.cos(a) * REACH,
        k = ray(g.x, g.z, g.x + x, g.z + z);
      p.setXYZ(i + 1, x * k, 0, z * k);
    }
    p.needsUpdate = true;
    g.c.position.x = g.x;
    g.c.position.z = g.z;
    const rr = G.cut ? 0.6 : 1;
    g.c.scale.set(rr, 1, rr);
    g.c.material.color.set(g.st === 'chase' ? '#ff5a4a' : g.st === 'look' ? '#ffb03a' : '#ffe08a');
  });
  [...GA]
    .sort((a, b) => Math.hypot(a.x - G.x, a.z - G.z) - Math.hypot(b.x - G.x, b.z - G.z))
    .slice(0, 2)
    .forEach((g, i) => {
      const s = spots[i],
        x = Math.sin(g.a),
        z = Math.cos(g.a);
      s.position.set(g.x + x * 0.62 - z * 0.2, 1.15, g.z + z * 0.62 + x * 0.2);
      s.target.position.set(g.x + x * 14, 0.1, g.z + z * 14);
      s.intensity = LV.lamp ? 110 : 0;
    });
  DO.forEach((d) => {
    d.tl.rotation.y = Math.sin(t * (d.bark > 0 ? 22 : 4)) * 0.6;
    d.hd.rotation.x = d.bark > 3.8 ? Math.sin(t * 30) * 0.3 - 0.2 : 0.25;
    if (d.bark > 0) d.g.rotation.y += angd(Math.atan2(G.x - d.x, G.z - d.z), d.g.rotation.y) * 0.15;
  });
  world(t, dt, play);
  friends.forEach((f, i) => {
    if (Math.hypot(f.g.position.x - cam.position.x, f.g.position.z - cam.position.z) > 90) {
      f.g.visible = false;
      return;
    }
    f.g.visible = !f.only || (play && !G.roam && G.jobs.includes(f.only));
    stride(f, 0, dt);
    if (f.sit) {
      f.g.position.y = -0.47;
      const w = G.res === 'win' && play ? 1 : 0;
      for (const [s, q] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        aim(f, s + 'UpLeg', s + 'Leg', q * 0.16, -0.02, 1);
        aim(f, s + 'Leg', s + 'Foot', q * 0.02, -1, 0.16);
        aim(f, s + 'Foot', s + 'ToeBase', q * 0.1, -0.35, 1);
        if (w) {
          aim(f, s + 'Arm', s + 'ForeArm', q * 0.4, 1, 0.1);
          aim(f, s + 'ForeArm', s + 'Hand', 0, 1, Math.sin(t * 9 + i) * 0.4);
        } else {
          aim(f, s + 'Arm', s + 'ForeArm', q * 0.18, -0.8, 0.6);
          aim(f, s + 'ForeArm', s + 'Hand', -q * 0.25, 0.12 + 0.04 * Math.sin(t * 1.7 + i), 1);
        }
      }
    } else {
      for (const [s, q] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        aim(f, s + 'Arm', s + 'ForeArm', q * 0.25, -0.9, 0.35);
        aim(f, s + 'ForeArm', s + 'Hand', -q * 0.2 + Math.sin(t * 3) * 0.12, -0.15, 1);
      }
    }
  });
  walkers.forEach((w) => {
    w.f.g.visible = G.roam && play;
    if (!w.f.g.visible) return;
    w.f.g.position.set(w.x, 0, w.z);
    w.f.g.rotation.y = w.a;
    stride(w.f, w.sp, dt);
  });
  if (G.res === 'caught' && G.end && play) {
    for (const [s, q] of [
      ['Left', 1],
      ['Right', -1],
    ]) {
      aim(hero, s + 'Arm', s + 'ForeArm', q * 0.75, 0.25, 0.25);
      aim(hero, s + 'ForeArm', s + 'Hand', q * 0.05, 1, 0.12);
    }
    const g = G.by;
    g.a += angd(Math.atan2(G.x - g.x, G.z - g.z), g.a) * 0.2;
    hero.g.rotation.y = Math.atan2(g.x - G.x, g.z - G.z);
  }
  {
    const u = fwk.material.uniforms,
      q = (now - winAt) / 1000;
    fwk.visible = q > 3 && q < 9;
    u.q.value = q - 3;
  }
  {
    const g = ghost,
      d = g.d;
    const on = play && !G.roam && !isEv() && d && !G.pre && !G.end;
    g.f.g.visible = !!on;
    g.tag.visible = !!on;
    if (on) {
      const i = G.t * 10,
        a = Math.min(d.p.length / 2 - 2, Math.floor(i)),
        k = clamp(i - a, 0, 1),
        x = lerp(d.p[a * 2], d.p[a * 2 + 2], k) / 10,
        z = lerp(d.p[a * 2 + 1], d.p[a * 2 + 3], k) / 10,
        dx = d.p[a * 2 + 2] - d.p[a * 2],
        dz = d.p[a * 2 + 3] - d.p[a * 2 + 1],
        v = Math.hypot(dx, dz);
      if (v > 1) g.a += angd(Math.atan2(dx, dz), g.a) * 0.3;
      g.f.g.position.set(x, 0, z);
      g.f.g.rotation.y = g.a;
      stride(g.f, v, dt);
      g.tag.position.set(x, 2.35, z);
      const n = Math.hypot(x - G.x, z - G.z) < 2.2;
      g.f.g.visible = !n;
    }
  }
  if (G.fly && !G.fly.hit) {
    const k = G.fly.t / 0.7;
    stone.visible = true;
    stone.position.set(
      lerp(G.fly.x0, G.fly.x1, k),
      1.5 + 4.2 * k * (1 - k) * 2 - 1.4 * k,
      lerp(G.fly.z0, G.fly.z1, k),
    );
  } else stone.visible = !!G.fly;
  const o = goal();
  beam.visible = play && !G.end && !G.roam;
  beam.position.x = o.x;
  beam.position.z = o.z;
  beam.material.opacity = 0.13 + 0.05 * Math.sin(t * 4);
  let cx, cz;
  if (play) {
    const cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    let d = G.ride ? 6.6 : G.roam ? 4.7 : 6;
    const hx = G.x,
      hz = G.z,
      k = ray(hx, hz, hx - Math.sin(yaw) * cp * d, hz - Math.cos(yaw) * cp * d, 0.45);
    d *= clamp(k, 0.2, 1);
    camD = d < camD ? lerp(camD, d, 0.5) : lerp(camD, d, 0.06);
    const q = camD;
    cam.position.set(
      hx - Math.sin(yaw) * cp * q,
      (G.y || 0) + 1.55 + sp * q + Math.max(0, 3 - q) * 0.2,
      hz - Math.cos(yaw) * cp * q,
    );
    if (
      (G.y || 0) < 1.5 &&
      inside(DK, cam.position.x, cam.position.z) &&
      deckY(cam.position.x) > 2.3 &&
      !inside(HOLE, cam.position.x, cam.position.z)
    )
      cam.position.y = Math.min(cam.position.y, deckY(cam.position.x) - 1.15);
    cam.lookAt(hx + Math.sin(yaw) * 2, (G.y || 0) + 1.55, hz + Math.cos(yaw) * 2);
    const f = G.chased ? 66 : G.ride && G.v > 12 ? 64 : 58;
    if (Math.abs(cam.fov - f) > 0.1) {
      cam.fov = lerp(cam.fov, f, 0.08);
      cam.updateProjectionMatrix();
    }
    cx = hx;
    cz = hz;
    if (G.pre > 0 && !G.roam) {
      const k = 1 - clamp(G.pre / 3, 0, 1),
        e = k * k * k * (k * (k * 6 - 15) + 10),
        c = W2(G.jobs[0].at),
        P = cam.position,
        l = (a, b) => a + (b - a) * e;
      const lx = l(c.x, hx + Math.sin(yaw) * 2),
        lz = l(c.z, hz + Math.cos(yaw) * 2);
      P.set(l(hx + 6, P.x), l(105, P.y), l(hz + 46, P.z));
      if (P.y > 34) P.z = Math.max(P.z, l(hz + 46, P.z));
      cam.lookAt(lx, l(0, 1.55), lz);
    }
    if (G.end && G.res && mode === 'play') {
      const T0 = G.res === 'win' ? 6.2 : G.res === 'caught' ? 2.4 : 1.7,
        k = clamp(1 - G.end / T0, 0, 1);
      let a,
        D,
        y,
        tx = hx,
        tz = hz,
        ty = 1.5,
        fv = 46;
      if (G.res === 'win') {
        const f = W2(FIRE);
        a = -0.9 + k * 0.45;
        D = 19 - k * 2;
        y = 2.4;
        tx = f.x;
        tz = f.z;
        ty = 2.6 + 8.6 * smooth(0.01, 0.2, k);
        fv = 66;
      } else if (G.res === 'caught') {
        const g = G.by;
        if (G.side === undefined) {
          const z = Math.atan2(g.x - hx, g.z - hz),
            mx = (hx + g.x) / 2,
            mz = (hz + g.z) / 2,
            c = (s) =>
              Math.min(
                ...[1.35, 1.1].map((q) => {
                  const a = z + s * q,
                    o = { x: mx + Math.sin(a) * 4, z: mz + Math.cos(a) * 4 },
                    e = { ...o };
                  push(e, 0.7);
                  return ray(mx, mz, o.x, o.z, 0.4) - (Math.hypot(e.x - o.x, e.z - o.z) > 0.05 ? 0.5 : 0);
                }),
              );
          G.side = c(1) >= c(-1) ? 1 : -1;
        }
        a = Math.atan2(g.x - hx, g.z - hz) + G.side * (1.35 - k * 0.35);
        D = 4.6 - k * 0.9;
        y = 1.75;
        tx = (hx + g.x) / 2;
        tz = (hz + g.z) / 2;
        ty = 1.35;
        fv = 42;
      } else {
        a = yaw + 3.14 + k * 0.5;
        D = 5.5 + k * 2;
        y = 3 + k * 2;
      }
      const w =
        G.res === 'win' ? 1 : clamp(ray(tx, tz, tx + Math.sin(a) * D, tz + Math.cos(a) * D, 0.4), 0.35, 1);
      cam.position.set(tx + Math.sin(a) * D * w, y, tz + Math.cos(a) * D * w);
      cam.lookAt(tx, ty, tz);
      cam.fov = fv;
      cam.updateProjectionMatrix();
    }
  } else {
    const f = W2(FIRE),
      a = calm ? 0.9 : 0.9 + Math.sin(t * 0.09) * 0.8;
    cx = f.x;
    cz = f.z;
    const b = mode === 'intro' ? -0.75 + Math.sin(t * 0.07) * 0.3 : a - 1.6;
    cam.position.set(f.x + Math.sin(b) * 17, 4.6, f.z + Math.cos(b) * 17);
    cam.lookAt(
      f.x - (mode === 'intro' ? Math.cos(b) * 5.5 : 0),
      6.9,
      f.z + (mode === 'intro' ? Math.sin(b) * 5.5 : 0),
    );
  }
  drawSky(t, play);
  // while choosing, the character stands beside the panel
  if (mode === 'name') {
    const d = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize(),
      r = new T.Vector3(-d.z, 0, d.x),
      w = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect,
      p = cam.position
        .clone()
        .addScaledVector(d, 3.6)
        .addScaledVector(r, 3.6 * w * 0.62),
      s = spots[0];
    cam.position.y = 1.5;
    cam.lookAt(cam.position.x + d.x, 1.42, cam.position.z + d.z);
    hero.g.visible = true;
    hero.g.position.set(p.x, 0, p.z);
    hero.g.rotation.set(0, Math.atan2(-d.x, -d.z) - 0.35 + (calm ? 0 : Math.sin(t * 0.7) * 0.5), 0);
    s.position.copy(cam.position).addScaledVector(r, 3.4).setY(3.2);
    s.target.position.set(p.x, 1.1, p.z);
    s.intensity = 17;
  }
  sc.userData.sky.position.copy(cam.position);
  if (sc.userData.shot) {
    const s = sc.userData.shot;
    cam.position.set(...s[0]);
    cam.lookAt(...s[1]);
    cx = s[1][0];
    cz = s[1][2];
    if (s[2]) hero.g.visible = false;
  }
  cam.updateMatrixWorld();
  cx = Math.round(cx / 2) * 2;
  cz = Math.round(cz / 2) * 2;
  const sd = U.sd.value;
  moon.position.set(cx + sd.x * 190, sd.y * 190, cz + sd.z * 190);
  moon.target.position.set(cx, 0, cz);
  cull(now);
  trees(cam.position.x, cam.position.z, QL >= 3 ? 46 : QL === 2 ? 30 : 16);
  post ? composer.render() : R.render(sc, cam);
}
/* lights, power cut, lamps near the player, jeep */
let ck = 1;
const lampC = new T.Color();
function world(t, dt, play) {
  U.t.value = t % 1000;
  const cut = play && G.cut ? 0 : 1,
    fk =
      play && !G.roam && G.cut === false && G.t > G.cutAt && G.t < G.cutAt + CUTLEN + 0.9
        ? Math.sin(t * 50) > 0
          ? 1
          : 0.25
        : 1;
  ck = lerp(ck, cut * fk, cut ? 0.5 : 0.4);
  const lit = ck * LV.lamp;
  U.cut.value = lit;
  for (const m of FACM) m.emissiveIntensity = 0.02 + (todK === 'night' ? 0.85 : 0.7) * lit;
  for (const m of sc.userData.boards) m.emissiveIntensity = 0.75 * lit;
  sc.userData.glow.material.color.setScalar(0.25 * (1 - LV.lamp) + 0.03 + lit * 1.9);
  sc.userData.pool.opacity = lit;
  sc.userData.halo.opacity = lit;
  flies.visible = !!LV.lamp;
  if (sc.userData.strip) sc.userData.strip.visible = !!LV.lamp && lit > 0.5;
  if (sc.userData.fnt)
    sc.userData.fnt.material.uniforms.c.value
      .set(LV.lamp ? '#ff5a60' : '#dfe8ee')
      .multiplyScalar(LV.lamp ? 0.25 + ck * 1.1 : 0.95);
  hemi.intensity = tod.hi * (LV.lamp ? 0.8 + 0.2 * ck : 1);
  U.pl.value.set(play ? G.x : cam.position.x, play ? G.z : cam.position.z);
  sc.userData.ground.wetk.value = todK === 'night' ? 1 : 0.25;
  const px = play ? G.x : cam.position.x,
    pz = play ? G.z : cam.position.z,
    L = [];
  for (const l of lampsAt) {
    const d = (l.x - px) ** 2 + (l.z - pz) ** 2;
    if (d < 3600) L.push([l, d]);
  }
  for (const l of SRC) L.push([l, ((l.x - px) ** 2 + (l.z - pz) ** 2) * 0.35]);
  L.sort((a, b) => a[1] - b[1]);
  const dn = Math.sqrt(L[4]?.[1] ?? 4e4);
  lampL.forEach((q, i) => {
    const e = L[i];
    if (!e) {
      q.intensity = 0;
      return;
    }
    const l = e[0],
      w = clamp((dn - Math.sqrt(e[1])) / 5, 0, 1);
    q.position.set(l.x, l.i ? l.y : l.h - 0.35, l.z);
    lampC.set(l.c || '#ffdcb6');
    q.color.copy(lampC);
    q.intensity = w * (l.fire ? l.i * l.k * (LV.lamp ? 1 : 0.35) : (l.i || (l.h > 7 ? 120 : 78)) * lit);
  });
  const g = tufts.material.uniforms;
  [g.L0, g.L1].forEach((u, i) => {
    const q = lampL[i];
    u.value.set(q.position.x, q.position.y, q.position.z, q.intensity * 0.55);
  });
  const j = G.jeep;
  if (!play && G.res == null && mode !== 'over') {
    jeepG.visible = true;
  }
  jeepG.position.set(j.x, calm ? 0 : Math.sin(t * 19) * 0.012, j.z);
  jeepG.rotation.y = j.a;
  const on = Math.sin(t * 9) > 0;
  jeepG.userData.r.material.color.set(on ? '#ff4030' : '#3a0a08');
  jeepG.userData.b.material.color.set(on ? '#080f3a' : '#4070ff');
}
let mapC;
const mapPic = () => {
  if (mapC) return mapC;
  mapC = document.createElement('canvas');
  mapC.width = mw;
  mapC.height = mh;
  const g = mapC.getContext('2d'),
    im = g.createImageData(mw, mh);
  for (let i = 0; i < mw * mh; i++) {
    const o = i * 4,
      c =
        mk2[o + 2] > 128
          ? [63, 134, 216]
          : mk1[o + 2] > 126
            ? [104, 116, 156]
            : mk1[o + 1] > 124
              ? [188, 138, 112]
              : mk2[o] > 128
                ? [70, 78, 108]
                : mk2[o + 1] > 128
                  ? [74, 128, 92]
                  : mk1[o] > 128
                    ? [47, 110, 74]
                    : [34, 54, 82];
    im.data.set([...c, 255], o);
  }
  g.putImageData(im, 0, 0);
  return mapC;
};
/* map in the corner: north up, guards and their light */
function mini() {
  const cv = $('mm'),
    dp = Math.min(devicePixelRatio || 1, 2),
    s = Math.round(cv.clientWidth * dp);
  if (!s) return;
  if (cv.width !== s) cv.width = cv.height = s;
  const g = cv.getContext('2d'),
    k = s / 150;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#22345a';
  g.fillRect(0, 0, s, s);
  g.setTransform(k, 0, 0, k, 0, 0);
  g.setTransform(1, 0, 0, 1, s / 2, s / 2);
  g.rotate(yaw - Math.PI);
  g.scale(k, k);
  g.translate(-G.x, -G.z);
  g.drawImage(mapPic(), MX0, MZ0, MXW, MZW);
  if (G.roam) for (const q of GA) q.st = 'walk';
  for (const b of PB) {
    if (Math.hypot(b.x - G.x, b.z - G.z) > b.r + 110) continue;
    g.fillStyle = ST[styleOf(b)].f.wall;
    g.beginPath();
    for (const q of [b.p, ...b.hs]) {
      q.forEach((a, i) => (i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])));
      g.closePath();
    }
    g.fill();
  }
  {
    const j = G.jeep;
    g.save();
    g.translate(j.x, j.z);
    g.rotate(-j.a);
    g.fillStyle = '#ffe08a77';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(8, 30);
    g.lineTo(-8, 30);
    g.fill();
    g.fillStyle = Math.sin(performance.now() / 110) > 0 ? '#ff4a4a' : '#4a7aff';
    g.fillRect(-2.2, -3.6, 4.4, 7.2);
    g.restore();
  }
  g.fillStyle = '#ffd34d';
  for (const c of cyc)
    if (c !== G.ride) {
      g.beginPath();
      g.arc(c.x, c.z, 2, 0, 7);
      g.fill();
    }
  g.fillStyle = '#5fcf78';
  for (const b of bushes) {
    g.beginPath();
    g.arc(b.x, b.z, 2.6, 0, 7);
    g.fill();
  }
  for (const q of GA) {
    g.fillStyle = q.st === 'chase' ? '#ff5a4acc' : '#ffe08a99';
    g.beginPath();
    g.moveTo(q.x, q.z);
    for (let i = 0; i <= 8; i++) {
      const a = q.a + (i / 4 - 1) * HALF;
      g.lineTo(q.x + Math.sin(a) * REACH, q.z + Math.cos(a) * REACH);
    }
    g.fill();
    g.fillStyle = '#ff4a4a';
    g.beginPath();
    g.arc(q.x, q.z, 2.8, 0, 7);
    g.fill();
  }
  g.fillStyle = '#4fd0ff';
  for (const h of HP) {
    g.fillRect(h.x - 2.2, h.z - 2.2, 4.4, 4.4);
  }
  g.fillStyle = '#d8b98a';
  for (const d of DO) {
    g.beginPath();
    g.arc(d.x, d.z, 2.2, 0, 7);
    g.fill();
  }
  const o = goal();
  let dx = o.x - G.x,
    dz = o.z - G.z;
  const m = Math.max(Math.abs(dx), Math.abs(dz)),
    q = m > 66 ? 66 / m : 1;
  g.fillStyle = '#ffd34d';
  g.strokeStyle = '#0a1030';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(G.x + dx * q, G.z + dz * q, 5, 0, 7);
  g.fill();
  g.stroke();
  g.translate(G.x, G.z);
  g.rotate(-G.a);
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(0, 6.5);
  g.lineTo(4, -4);
  g.lineTo(-4, -4);
  g.fill();
  g.stroke();
}
function hud() {
  $('hud').classList.toggle('free', !!G.roam);
  const l = ROUND - G.t;
  $('clk').textContent = l < 10 ? l.toFixed(1) : Math.ceil(l);
  $('clk').className = l < 10 ? 'hot' : '';
  const o = goal(),
    dx = o.x - G.x,
    dz = o.z - G.z;
  jobHud();
  $('dst').textContent = Math.round(Math.hypot(dx, dz)) + ' m';
  $('arw').style.transform = `rotate(${-angd(Math.atan2(dx, dz), yaw)}rad)`;
  $('sto').textContent = 'Stones: ' + G.stones;
  $('see').firstChild.style.width = clamp(G.see, 0, 1) * 100 + '%';
  $('see').className = G.chased ? 'hot' : '';
  $('cut').hidden = !G.cut;
  $('hid').textContent =
    G.chased && !G.hide
      ? 'They see you. Run or hide!'
      : G.hide || G.bush
        ? 'Hidden'
        : G.cr
          ? 'Quiet'
          : G.v > 7
            ? 'Loud'
            : '';
  const e = $('msg');
  document.body.classList.toggle('cine', !!(G.pre > 0 || G.end));
  e.textContent =
    G.pre > 0
      ? Math.ceil(G.pre)
      : G.end
        ? { win: 'NIRVANA!', caught: 'CAUGHT!', late: 'TIME UP!' }[G.res]
        : G.msgT > 0
          ? G.msg
          : '';
  e.className = G.end || G.pre > 0 ? 'big' : '';
  $('hit').style.opacity = G.chased ? 0.55 + 0.25 * Math.sin(performance.now() / 90) : 0;
  mini();
}
function frame(now) {
  requestAnimationFrame(frame);
  if (window.__t.off) {
    pv = now;
    return;
  }
  const dt = Math.min(0.1, (now - pv) / 1000);
  slow += (Math.min(200, now - pv) - slow) * 0.04;
  pv = now;
  if (cfg.fx === 'auto' && slow > 25 && now - qa > 2400 && now - qt0 > 5000) {
    qa = now;
    if (QL > 1) quality(QL - 1);
    else if (ql > 0.5) ql *= 0.84;
    if (QL === 1 && ql < 0.62 && R.shadowMap.enabled) {
      R.shadowMap.enabled = false;
      moon.castShadow = false;
      sc.traverse((o) => {
        if (o.material) o.material.needsUpdate = true;
      });
    }
  }
  if (mode === 'play') {
    let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0),
      s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      ix = sy * f - cy * s,
      iz = cy * f + sy * s;
    let r = dt;
    while (r > 0 && mode === 'play') {
      step(Math.min(r, 1 / 60), ix, iz, !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyC));
      r -= 1 / 60;
    }
    if (now - mouseAt > 700 && G.v > 1 && f >= 0) yaw += angd(G.a, yaw) * Math.min(1, dt * (f ? 1.9 : 1.2));
    if (G.v > 2 && now - G.stepAt > (G.cr ? 420 : 240)) {
      G.stepAt = now;
      if (!G.cr && !G.pre) foot();
    }
    if (mode === 'play') hud();
  } else if (mode !== 'set' && mode !== 'map') {
    for (const g of GA) if (g.st !== 'walk') g.st = 'walk';
  }
  if (mode === 'over' && now - idle > 45000) board();
  draw(now, dt);
  music();
  amb(now);
}
