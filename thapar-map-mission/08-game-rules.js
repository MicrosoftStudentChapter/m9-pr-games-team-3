/* ---------- one night, sixty seconds ---------- */
/* in Event mode every player gets the same jobs, guards, jeep and power cut */
let evs = store.get('evs', []),
  ev = store.get('ev', { r: 'q', names: [] });
const isEv = () => cfg.ev === 'on';
function reset(roam) {
  const same = isEv() && !roam;
  let sd = ev.r === 'f' ? 771 : 4177;
  const rr = same ? () => (sd = (sd * 16807) % 2147483647) / 2147483647 : Math.random;
  for (let i = 0; i < 5; i++) rr();
  const s = W2(roam ? START : MS.from),
    lk = W2(roam ? [609, 540] : MS.look),
    fa = Math.atan2(lk.x - s.x, lk.z - s.z);
  G = {
    pre: 0,
    rec: [],
    rt: 0,
    jt: 0,
    roam: !!roam,
    t: 0,
    x: s.x,
    z: s.z,
    v: 0,
    y: roam ? 0 : Math.max(...floors(s.x, s.z)),
    a: fa,
    cr: false,
    done: 0,
    jobs: MS.jobs.map((a) => JOB[a[(rr() * a.length) | 0]]),
    work: 0,
    hide: null,
    see: 0,
    sp: 0,
    ht: 0,
    stones: STONES,
    end: 0,
    res: null,
    chased: false,
    fly: null,
    bush: false,
    ride: null,
    cutAt: CUT[0] + rr() * (CUT[1] - CUT[0]),
    cut: false,
    jeep: { s: MLEN * (0.2 + rr() * 0.5), d: rr() < 0.5 ? 1 : -1, see: 0, x: 0, z: 0, a: 0, v: 13 },
    stepAt: 0,
    msg: '',
    msgT: 0,
  };
  NJ = G.jobs.length;
  GA.forEach((g, i) => {
    g.pts = (MS.guards[i] ?? PATROL[i].p).map(W2);
    const k = (rr() * g.pts.length) | 0;
    g.i = (k + 1) % g.pts.length;
    const a = g.pts[k],
      b = g.pts[g.i],
      q = i === 0 ? 0.95 : rr();
    g.x = lerp(a.x, b.x, q);
    g.z = lerp(a.z, b.z, q);
    g.a = Math.atan2(b.x - g.x, b.z - g.z);
    g.st = 'walk';
    g.t = 0;
    g.see = 0;
    g.wait = 0;
    g.sp = 0;
  });
  DO.forEach((d) => (d.bark = 0));
  for (const c of cyc) {
    c.x = c.x0;
    c.z = c.z0;
  }
  if (jobM.length) jobM.forEach((j) => (j.g.visible = G.jobs.includes(j.j)));
  yaw = fa;
  pitch = 0.3;
}
const say = (t) => {
  G.msg = t;
  G.msgT = 3;
};
function hear(x, z, r, why) {
  for (const g of GA) {
    if (g.st === 'chase' || Math.hypot(g.x - x, g.z - z) > r) continue;
    if (g.st !== 'look') sfx.huh();
    g.st = 'look';
    g.tx = x;
    g.tz = z;
    g.t = why ? 4.2 : 2.6;
  }
}
/* ix, iz: where the player wants to go, in world directions */
const wet = (o, q) => {
  if (surf(o.x, o.z, 5) < -0.5) return;
  if (surf(o.x, q.z, 5) < -0.5) o.z = q.z;
  else if (surf(q.x, o.z, 5) < -0.5) o.x = q.x;
  else {
    o.x = q.x;
    o.z = q.z;
  }
};
/* the security jeep drives up and down the main road; its headlights give you away */
function jeep(dt, D) {
  const j = G.jeep,
    lo = MLEN * 0.14,
    hi = MLEN * 0.72;
  j.s += j.v * j.d * dt;
  if (j.s > hi) {
    j.s = hi;
    j.d = -1;
  }
  if (j.s < lo) {
    j.s = lo;
    j.d = 1;
  }
  const p = mainC.getPointAt(j.s / MLEN),
    t = mainC.getTangentAt(j.s / MLEN),
    ta = Math.atan2(t.x * j.d, t.z * j.d);
  if (j.a === 0) j.a = ta;
  j.a += angd(ta, j.a) * (1 - Math.exp(-dt * 3));
  const tx = p.x + t.z * j.d * 5.5,
    tz = p.z - t.x * j.d * 5.5,
    k = j.x ? 1 - Math.exp(-dt * 4) : 1;
  j.x += (tx - j.x) * k;
  j.z += (tz - j.z) * k;
  if (G.roam) {
    j.see = 0;
    return;
  }
  const dx = G.x - j.x,
    dz = G.z - j.z,
    d = Math.hypot(dx, dz),
    an = Math.abs(angd(Math.atan2(dx, dz), j.a));
  if (j.see < 0) j.see = Math.min(0, j.see + dt);
  else if (!G.hide && !G.bush && d < 30 && an < 0.27 && ray(j.x, j.z, G.x, G.z) >= 1) {
    j.see += dt * 2.6 * D;
    if (j.see >= 1) {
      j.see = -7;
      sfx.siren();
      say('The jeep saw you! Guards are coming!');
      hear(G.x, G.z, 55, 1);
    }
  } else j.see = Math.max(0, j.see - dt);
  if (!G.hide && d < 2.3) {
    end('caught');
    return true;
  }
}
/* free roam: no clock, no jobs, nobody chases you */
const stroll = (g, dt) => {
  const p = g.pts[g.i];
  let sp = g.v;
  if (g.wait > 0) {
    g.wait -= dt;
    sp = 0;
  } else if (Math.hypot(p.x - g.x, p.z - g.z) < 1) {
    g.i = (g.i + 1) % g.pts.length;
    g.wait = 1.5 + Math.random() * 3;
  }
  const ta = Math.atan2(p.x - g.x, p.z - g.z);
  if (sp) g.a += clamp(angd(ta, g.a), -dt * 3, dt * 3);
  g.sp += (sp - g.sp) * (1 - Math.exp(-dt * 6));
  const q = { x: g.x + Math.sin(g.a) * g.sp * dt, z: g.z + Math.cos(g.a) * g.sp * dt };
  push(q, 0.4);
  wet(q, g);
  g.x = q.x;
  g.z = q.z;
};
function roamStep(dt, ix, iz, fast) {
  G.t += dt;
  const m = Math.hypot(ix, iz),
    mv = m > 0.1,
    tv = mv ? (G.ride ? (fast ? 17 : 9) : fast ? 8.5 : 3.1) : 0;
  G.v += (tv - G.v) * (1 - Math.exp(-dt * (G.ride ? 2.2 : 7)));
  if (mv) G.a += angd(Math.atan2(ix, iz), G.a) * (1 - Math.exp(-dt * (G.ride ? 5 : 10)));
  const d = G.ride ? [Math.sin(G.a), Math.cos(G.a)] : mv ? [ix / m, iz / m] : [0, 0],
    o = { x: G.x + d[0] * G.v * dt, z: G.z + d[1] * G.v * dt };
  push(o, 0.5);
  wet(o, G);
  deckGo(o, G);
  const go = Math.hypot(o.x - G.x, o.z - G.z) / dt;
  if (G.ride && go < G.v * 0.45) G.v *= 0.8;
  G.x = clamp(o.x, MX0 + 6, MX0 + MXW - 6);
  G.z = clamp(o.z, MZ0 + 6, MZ0 + MZW - 6);
  G.cr = false;
  for (const g of GA) {
    g.st = 'walk';
    g.see = 0;
    stroll(g, dt);
  }
  for (const w of walkers) stroll(w, dt);
  jeep(dt, 1);
  G.msgT -= dt;
}
const NAMES = [
  ...PB.filter((b) => b.n).map((b) => [b.n, b.x, b.z, b.r + 22]),
  ...[
    ['Anantam Hall', [363, 598], 75],
    ['Main Building', [1227, 575], 60],
    ['Old Main Gate', [1372, 628], 45],
    ['Main Gate', [1306, 311], 40],
    ['Western Gate', [288, 547], 40],
    ['Auditorium', [1148, 637], 55],
    ['Nirvana', [838, 575], 62],
    ['Nirvana lake', [850, 570], 40],
    ['Fete Area', [676, 456], 48],
    ['Running track', [450, 433], 60],
    ['OAT', [540, 412], 34],
    ['Tennis courts', [675, 362], 30],
    ['Basketball court', [727, 360], 20],
    ['COS', [549, 478], 34],
    ['Shiv Mandir', [1095 + (753 - 1830) * 0.5033, 452 + (955 - 699) * 0.5033], 22],
  ].map(([n, p, r]) => [n, W2(p).x, W2(p).z, r]),
];
const place = () => {
  let b = 1,
    n = 'Thapar campus';
  for (const [k, x, z, r] of NAMES) {
    const d = Math.hypot(x - G.x, z - G.z) / r;
    if (d < b) {
      b = d;
      n = k;
    }
  }
  return n;
};
function step(dt, ix, iz, cr) {
  if (G.roam) return roamStep(dt, ix, iz, cr);
  if (G.pre > 0) {
    const a = Math.ceil(G.pre);
    G.pre -= dt;
    if (Math.ceil(G.pre) !== a) tone(G.pre > 0 ? 440 : 880, G.pre > 0 ? 0.12 : 0.4, 'triangle', 0.25);
    if (G.pre <= 0) say(target().t + ' at ' + target().w);
    return;
  }
  if (!G.end) {
    G.rt += dt;
    if (G.rt >= 0.1) {
      G.rt -= 0.1;
      G.rec.push(Math.round(G.x * 10), Math.round(G.z * 10));
    }
  }
  const D = isEv() ? (ev.r === 'f' ? 1.4 : 1.2) : +cfg.hard;
  if (G.end) {
    G.end -= dt;
    if (G.end <= 0) finish();
    return;
  }
  G.t += dt;
  if (G.hide) {
    if (Math.hypot(ix, iz) > 0.1 && G.hideT > 0.25) unhide();
    else {
      ix = iz = 0;
    }
    G.hideT += dt;
  }
  const J = target(),
    jd = J ? Math.hypot(W2(J.at).x - G.x, W2(J.at).z - G.z) : 9e9;
  if (J && useKey && jd < 3.4 && !G.hide) {
    if (G.ride) off2();
    ix = iz = 0;
    G.work += dt;
    if (G.work >= J.s) {
      G.work = 0;
      G.done++;
      G.jt = G.t;
      if (J === FINALE) {
        G.done = NJ;
        end('win');
        return;
      }
      sfx.pick();
      if (J.k !== 'notice') jobM.find((j) => j.j === J).g.visible = false;
      say(G.done < NJ ? target().t + ' at ' + target().w : 'All set! Burst the skyshot at Nirvana!');
    }
  } else G.work = 0;
  const m = Math.hypot(ix, iz),
    mv = m > 0.1;
  G.cr = cr;
  const tv = mv ? (cr ? CREEP : G.ride ? RIDE : RUN) : 0;
  G.v += (tv - G.v) * (1 - Math.exp(-dt * (G.ride ? 3.2 : 11)));
  if (mv) G.a += angd(Math.atan2(ix, iz), G.a) * (1 - Math.exp(-dt * (G.ride ? 7 : 14)));
  const o = { x: G.x + (mv ? ix / m : 0) * G.v * dt, z: G.z + (mv ? iz / m : 0) * G.v * dt };
  push(o, 0.5);
  wet(o, G);
  deckGo(o, G);
  const go = Math.hypot(o.x - G.x, o.z - G.z) / dt;
  if (G.ride && mv && go < G.v * 0.45) G.v *= 0.8;
  G.x = o.x;
  G.z = o.z;
  const wasCut = G.cut;
  G.cut = G.t > G.cutAt && G.t < G.cutAt + CUTLEN;
  if (G.cut && !wasCut) {
    sfx.cut();
    say('POWER CUT! Guards can barely see. Run!');
  }
  if (!G.cut && wasCut) {
    sfx.huh();
    say('The lights are back.');
  }
  if (jeep(dt, D)) return;
  G.bush = bushes.some((b) => Math.hypot(b.x - G.x, b.z - G.z) < b.r);
  const lit = !G.cut && lampsAt.some((l) => Math.hypot(l.x - G.x, l.z - G.z) < 5.5),
    loud = !cr && G.v > 7,
    far = G.ride ? 1.5 : 1;
  G.chased = false;
  let top = 0;
  for (const g of GA) {
    const dx = G.x - g.x,
      dz = G.z - g.z,
      d = Math.hypot(dx, dz),
      ang = Math.abs(angd(Math.atan2(dx, dz), g.a)),
      R0 = REACH * (cr ? 0.45 : 1) * (lit ? 1.15 : 1) * (G.cut ? 0.6 : 1) * Math.sqrt(D),
      sees =
        !G.hide &&
        !(G.bush && g.st !== 'chase') &&
        ((d < R0 && ang < HALF) || d < 2.6) &&
        ray(g.x, g.z, G.x, G.z) >= 1;
    if (sees) g.see = Math.min(1.2, g.see + dt * D * (d < 8 ? 3.8 : lerp(2.4, 1.1, d / R0)));
    else g.see = Math.max(0, g.see - dt * (G.hide ? 1.1 : g.st === 'chase' ? 0.42 : 0.8));
    if (loud && d < 10.5 * D * far && g.st === 'walk') hear(G.x, G.z, 10.6 * D * far);
    if (g.see >= 1 && g.st !== 'chase') {
      g.st = 'chase';
      G.sp++;
      sfx.spot();
      say('SPOTTED! RUN!');
      for (const h of GA)
        if (h !== g && h.st !== 'chase' && Math.hypot(h.x - g.x, h.z - g.z) < 34) {
          h.st = 'look';
          h.tx = G.x;
          h.tz = G.z;
          h.t = 4;
        }
    }
    if (g.st === 'chase' && g.see <= 0) {
      g.st = 'look';
      g.tx = G.x;
      g.tz = G.z;
      g.t = G.hide ? 1 : 2;
    }
    let tx, tz, sp;
    if (g.st === 'chase') {
      tx = G.x;
      tz = G.z;
      sp = Math.min(CHASE * Math.sqrt(D), RUN * 1.02);
      G.chased = true;
    } else if (g.st === 'look') {
      tx = g.tx;
      tz = g.tz;
      g.t -= dt;
      sp = Math.hypot(tx - g.x, tz - g.z) < 1.6 ? 0 : 5.2;
      if (g.t <= 0) g.st = 'walk';
    } else {
      const p = g.pts[g.i];
      tx = p.x;
      tz = p.z;
      sp = g.v;
      if (g.wait > 0) {
        g.wait -= dt;
        sp = 0;
      } else if (Math.hypot(tx - g.x, tz - g.z) < 1) {
        g.i = (g.i + 1) % g.pts.length;
        g.wait = 0.55;
      }
    }
    const ta = Math.atan2(tx - g.x, tz - g.z);
    if (g.st === 'look' && sp === 0) g.a += Math.sin(G.t * 3) * dt * 1.2;
    else if (!(g.wait > 0))
      g.a += clamp(angd(ta, g.a), -dt * (g.st === 'chase' ? 9 : 3.4), dt * (g.st === 'chase' ? 9 : 3.4));
    g.sp += (sp - g.sp) * (1 - Math.exp(-dt * 8));
    if (g.st !== 'walk' || Math.abs(angd(ta, g.a)) < 0.9) {
      const q = { x: g.x + Math.sin(g.a) * g.sp * dt, z: g.z + Math.cos(g.a) * g.sp * dt };
      push(q, 0.5);
      wet(q, g);
      g.x = q.x;
      g.z = q.z;
    }
    top = Math.max(top, g.see);
    if (!G.hide && d < 1.5 && (g.st === 'chase' || sees)) {
      end('caught');
      return;
    }
  }
  G.see = top;
  if (top > 0.25) G.ht += dt;
  for (const d of DO) {
    d.bark -= dt;
    if (loud && !G.jobs.some((j) => j.k === 'dog') && d.bark <= 0 && Math.hypot(d.x - G.x, d.z - G.z) < 8.5) {
      d.bark = 5;
      sfx.bark();
      say('The dog gave you away!');
      hear(G.x, G.z, 46, 1);
    }
  }
  if (G.fly) {
    const f = G.fly;
    f.t += dt;
    if (f.t >= 0.7 && !f.hit) {
      f.hit = true;
      sfx.stone();
      hear(f.x1, f.z1, 25, 1);
    }
    if (f.t > 3) G.fly = null;
  }
  if (G.done < NJ && G.msgT <= 0) {
    const f = W2(FIRE);
    if (Math.hypot(f.x - G.x, f.z - G.z) < 6) say(`Not yet! Finish your ${NJ} jobs first.`);
  }
  G.msgT -= dt;
  if (G.t >= ROUND) {
    G.t = ROUND;
    end('late');
  }
}
let winAt = -1e9;
function end(r) {
  G.res = r;
  G.end = mode === 'sim' ? 0.1 : r === 'win' ? 6.2 : r === 'caught' ? 2.4 : 1.7;
  G.v = 0;
  if (r === 'win') {
    winAt = performance.now();
    sfx.launch();
    setTimeout(() => sfx.win(), 1300);
    nzAt(1.1, 0.9, 120, SKY.burst);
    nzAt(0.5, 0.35, 900, SKY.burst + 0.03);
    for (let i = 0; i < 16; i++)
      nzAt(0.08, 0.12 + Math.random() * 0.12, 3200, SKY.burst + 0.4 + Math.random() * 1.6);
    for (let i = 0; i < 5; i++) nzAt(0.6, 0.3, 160, 3.1 + i * 0.42);
  } else sfx.lose();
  G.by = [...GA].sort((a, b) => Math.hypot(a.x - G.x, a.z - G.z) - Math.hypot(b.x - G.x, b.z - G.z))[0];
  if (G.ride && r !== 'win') off2();
}
const nzAt = (d, v, f, at) => setTimeout(() => nz(d, v, f), at * 1000);
function toss() {
  if (!G || mode !== 'play' || G.end || G.stones < 1 || G.fly) return;
  G.stones--;
  const x = Math.sin(G.a),
    z = Math.cos(G.a),
    k = ray(G.x, G.z, G.x + x * 21, G.z + z * 21);
  G.fly = { t: 0, x0: G.x, z0: G.z, x1: G.x + x * 21 * k * 0.96, z1: G.z + z * 21 * k * 0.96 };
}
