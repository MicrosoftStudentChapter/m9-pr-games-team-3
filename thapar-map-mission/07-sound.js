/* ---------- sound ---------- */
let ac, nzb;
function tone(f, t = 0.1, ty = 'triangle', v = 0.16, to, at = 0) {
  if (!ac || cfg.snd === 'off') return;
  const o = ac.createOscillator(),
    a = ac.createGain(),
    n = ac.currentTime + at;
  o.type = ty;
  o.frequency.setValueAtTime(f, n);
  if (to) o.frequency.exponentialRampToValueAtTime(to, n + t);
  a.gain.setValueAtTime(v, n);
  a.gain.exponentialRampToValueAtTime(0.001, n + t);
  o.connect(a).connect(ac.destination);
  o.start(n);
  o.stop(n + t);
}
function nz(d, v, f) {
  if (!ac || cfg.snd === 'off') return;
  const s = ac.createBufferSource(),
    a = ac.createGain(),
    l = ac.createBiquadFilter(),
    n = ac.currentTime;
  l.type = 'bandpass';
  l.frequency.value = f;
  s.buffer = nzb;
  a.gain.setValueAtTime(v, n);
  a.gain.exponentialRampToValueAtTime(0.001, n + d);
  s.connect(l).connect(a).connect(ac.destination);
  s.start(n);
  s.stop(n + d);
}
const sfx = {
  spot() {
    tone(2100, 0.12, 'square', 0.08);
    tone(2100, 0.4, 'square', 0.09, 2300, 0.16);
  },
  huh() {
    tone(330, 0.12, 'triangle', 0.18, 440);
  },
  bark() {
    for (const a of [0, 0.2]) tone(420, 0.12, 'sawtooth', 0.16, 180, a);
  },
  pick() {
    [523, 659, 880].forEach((f, i) => tone(f, 0.18, 'triangle', 0.2, 0, i * 0.08));
  },
  stone() {
    nz(0.12, 0.7, 2400);
  },
  win() {
    [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.2, 0, i * 0.1));
  },
  lose() {
    [330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.12, f * 0.8, i * 0.22));
  },
  step() {
    nz(0.05, 0.16, 500);
  },
  cut() {
    tone(220, 0.9, 'sawtooth', 0.16, 30);
    nz(0.25, 0.5, 300);
  },
  siren() {
    for (let i = 0; i < 4; i++) tone(i % 2 ? 620 : 880, 0.2, 'square', 0.07, 0, i * 0.2);
  },
};
let AM = null,
  hb = 0,
  bird = 0;
function amb(now) {
  if (!ac) return;
  if (!AM) {
    const m = ac.createGain();
    m.gain.value = 0;
    m.connect(ac.destination);
    const L = ac.sampleRate * 2,
      b = ac.createBuffer(1, L, ac.sampleRate),
      d = b.getChannelData(0);
    let q = 0;
    for (let i = 0; i < L; i++) {
      q = q * 0.96 + (Math.random() * 2 - 1) * 0.04;
      d[i] = (Math.random() * 2 - 1) * 0.35 + q * 2.2;
    }
    const loop = (ty, f, Q) => {
        const s = ac.createBufferSource(),
          l = ac.createBiquadFilter(),
          g = ac.createGain();
        s.buffer = b;
        s.loop = true;
        l.type = ty;
        l.frequency.value = f;
        l.Q.value = Q || 0.7;
        g.gain.value = 0;
        s.connect(l).connect(g).connect(m);
        s.start(0, Math.random());
        return g;
      },
      osc = (ty, f, lp) => {
        const o = ac.createOscillator(),
          l = ac.createBiquadFilter(),
          g = ac.createGain();
        o.type = ty;
        o.frequency.value = f;
        l.type = 'lowpass';
        l.frequency.value = lp;
        g.gain.value = 0;
        o.connect(l).connect(g).connect(m);
        o.start();
        g.o = o;
        return g;
      };
    const ck = osc('sine', 4350, 9000),
      c2 = osc('sine', 3900, 9000);
    for (const [g, f, k] of [
      [ck, 17, 0.5],
      [c2, 13, 0.5],
    ]) {
      const lf = ac.createOscillator(),
        lg = ac.createGain(),
        tr = ac.createGain();
      lf.type = 'square';
      lf.frequency.value = f;
      lg.gain.value = k;
      tr.gain.value = 0.5;
      lf.connect(lg).connect(tr.gain);
      g.disconnect();
      g.connect(tr).connect(m);
      lf.start();
    }
    AM = {
      m,
      wind: loop('lowpass', 420),
      fire: loop('bandpass', 1100, 0.6),
      eng: osc('sawtooth', 46, 240),
      tyre: loop('bandpass', 500, 0.5),
      hum: osc('triangle', 100, 300),
      ck,
      c2,
    };
  }
  const play = mode === 'play' || mode === 'map',
    t = now / 1000,
    set = (g, v) => g.gain.setTargetAtTime(v, ac.currentTime, 0.12);
  set(AM.m, cfg.snd === 'off' ? 0 : 1);
  const nt = todK === 'night' ? 1 : todK === 'evening' ? 0.6 : 0,
    px = play ? G.x : fireM.position.x + 12,
    pz = play ? G.z : fireM.position.z + 10;
  set(AM.wind, 0.05 + 0.025 * Math.sin(t * 0.31) + (play && G.v > 12 ? 0.05 : 0));
  set(AM.ck, 0.01 * nt * (Math.sin(t * 0.9) > -0.4 ? 1 : 0.1));
  set(AM.c2, 0.007 * nt * (Math.sin(t * 0.53 + 2) > -0.1 ? 1 : 0.05));
  const df = Math.hypot(px - fireM.position.x, pz - fireM.position.z);
  set(AM.fire, 0.32 * Math.exp(-df / 13) * (0.5 + Math.random() * (Math.random() < 0.2 ? 2.2 : 0.7)));
  const dj = play ? Math.hypot(px - G.jeep.x, pz - G.jeep.z) : 200;
  set(AM.eng, 0.5 * Math.exp(-dj / 20));
  set(AM.tyre, 0.16 * Math.exp(-dj / 14));
  AM.eng.o.frequency.value = 44 + 5 * Math.sin(t * 2.1) + (dj < 30 ? 6 : 0);
  let dl = 99;
  if (play) for (const l of lampsAt) dl = Math.min(dl, Math.hypot(l.x - px, l.z - pz));
  set(AM.hum, play && LV.lamp && !G.cut ? 0.02 * Math.exp(-dl / 3) : 0);
  if (
    mode === 'play' &&
    (G.chased || (G.hide && GA.some((g) => g.st !== 'walk' && Math.hypot(g.x - G.x, g.z - G.z) < 16))) &&
    !G.end &&
    now - hb > (G.chased ? 430 : 640)
  ) {
    hb = now;
    tone(62, 0.13, 'sine', 0.5, 40);
    tone(54, 0.14, 'sine', 0.4, 36, 0.16);
  }
  if (!nt && play && now > bird) {
    bird = now + 900 + Math.random() * 3600;
    const f = 2300 + Math.random() * 1500;
    for (let i = 0; i < 2 + Math.random() * 3; i++)
      tone(f + Math.random() * 500, 0.07, 'sine', 0.03, f * 1.25, i * 0.11);
  }
}
const foot = () => {
  const a = Math.max(surf(G.x, G.z, 1), surf(G.x, G.z, 2), surf(G.x, G.z, 3));
  if (G.ride) return nz(0.03, 0.05, 3800);
  if (a > 0) {
    nz(0.045, 0.2, 900 + Math.random() * 300);
    nz(0.02, 0.1, 2600);
  } else {
    nz(0.1, 0.13, 2300 + Math.random() * 900);
    nz(0.05, 0.1, 380);
  }
};
let mS = 0,
  mN = 0;
function music() {
  if (!ac || cfg.snd === 'off' || mode !== 'play' || G.roam) return;
  const now = ac.currentTime,
    hot = G.chased || G.cut,
    st = 60 / (hot ? 168 : 112) / 2;
  if (mN < now) mN = now + 0.03;
  while (mN < now + 0.1) {
    const i = mS++ % 16,
      at = mN - now,
      n = [0, null, 3, null, 5, 6, 5, 3, 0, null, -2, null, -5, -4, -2, -1][i];
    if (n != null)
      tone(98 * 2 ** (n / 12), st * 1.4, hot ? 'sawtooth' : 'triangle', hot ? 0.09 : 0.15, 0, at);
    if (hot && i % 2 === 0) tone(140, 0.1, 'sine', 0.3, 45, at);
    if (!hot && i % 4 === 2) tone(1800, 0.03, 'square', 0.015, 0, at);
    mN += st;
  }
}
