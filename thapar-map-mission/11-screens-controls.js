/* ---------- screens and controls ---------- */
const SC = ['intro', 'name', 'pick', 'how', 'over', 'lead', 'set', 'map'];
function show(m) {
  mode = m;
  if (m !== 'play') document.body.classList.remove('cine');
  for (const s of SC) $(s).hidden = s !== m;
  $('hud').hidden = m !== 'play';
  if (m === 'intro' && G && G.roam) {
    reset();
    if (todK !== 'night') setTime('night');
  }
}
let mouseAt = -1e9,
  drag = false;
const lock = () => {
  try {
    const p = $('w').requestPointerLock?.();
    p?.catch?.(() => {});
  } catch {}
};
/* free roam */
function roam() {
  audio();
  for (const k in keys) keys[k] = false;
  reset(true);
  document.activeElement?.blur();
  show('play');
  say('Free roam. Go anywhere!');
  lock();
}
const TN = { day: 'Day', evening: 'Evening', night: 'Night' };
function nextTime() {
  const k = Object.keys(TN);
  const n = k[(k.indexOf(todK) + 1) % 3];
  setTime(n);
  say(TN[n]);
}
function callCycle() {
  if (!G.roam || G.ride) return;
  const c = cyc[0];
  c.x = G.x;
  c.z = G.z;
  c.y = G.y || 0;
  G.ride = c;
  tone(1700, 0.1, 'triangle', 0.2);
  tone(1700, 0.3, 'triangle', 0.2, 0, 0.13);
}
function bigMap() {
  document.exitPointerLock?.();
  show('map');
  const cv = $('bm'),
    dp = Math.min(devicePixelRatio || 1, 2),
    W = cv.clientWidth,
    k0 = W / MXW,
    H = Math.round(MZW * k0);
  cv.style.height = H + 'px';
  cv.width = W * dp;
  cv.height = H * dp;
  const g = cv.getContext('2d');
  g.scale(dp, dp);
  g.drawImage(mapPic(), 0, 0, W, H);
  const px = (x) => (x - MX0) * k0,
    pz = (z) => (z - MZ0) * k0;
  for (const b of PB) {
    g.fillStyle = real(ST[styleOf(b)].f.wall);
    g.beginPath();
    for (const q of [b.p, ...b.hs]) {
      q.forEach((a, i) => (i ? g.lineTo(px(a[0]), pz(a[1])) : g.moveTo(px(a[0]), pz(a[1]))));
      g.closePath();
    }
    g.fill();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const used = [];
  const fs = Math.max(16, W * 0.0145);
  g.font = `${fs}px VT323`;
  for (const [n, x, z] of [...NAMES].sort((a, b) => b[3] - a[3])) {
    if (n === 'Nirvana lake' || used.some((u) => u[3] === n)) continue;
    const w = g.measureText(n).width + 8,
      X1 = clamp(px(x), w / 2 + 4, W - w / 2 - 4),
      Y = pz(z);
    if (used.some((u) => Math.abs(u[0] - X1) < (u[2] + w) / 2 && Math.abs(u[1] - Y) < fs * 1.3)) continue;
    used.push([X1, Y, w, n]);
    g.lineWidth = 4;
    g.strokeStyle = '#0c0f18';
    g.strokeText(n, X1, Y);
    g.fillStyle = '#fff';
    g.fillText(n, X1, Y);
  }
  g.save();
  g.translate(px(G.x), pz(G.z));
  g.rotate(-G.a);
  g.fillStyle = '#ffd34d';
  g.strokeStyle = '#0c0f18';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, 13);
  g.lineTo(8, -8);
  g.lineTo(0, -3);
  g.lineTo(-8, -8);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
  for (const b of document.querySelectorAll('#tod button')) b.className = b.dataset.t === todK ? 'go' : '';
}
function travel(x, z) {
  const o = { x, z };
  for (let i = 0; i < 4; i++) push(o, 0.8);
  if (surf(o.x, o.z, 5) > -0.8) {
    for (let r = 2; r < 60; r += 2)
      for (let a = 0; a < 12; a++) {
        const q = { x: x + Math.sin(a / 2) * r, z: z + Math.cos(a / 2) * r };
        if (surf(q.x, q.z, 5) < -1 && !nearSol(q.x, q.z, 0.8)) {
          o.x = q.x;
          o.z = q.z;
          r = 99;
          break;
        }
      }
  }
  G.x = o.x;
  G.z = o.z;
  G.v = 0;
  G.y = Math.max(...floors(o.x, o.z));
}
const audio = () => {
  ac ??= new (window.AudioContext || webkitAudioContext)();
  ac.resume();
  if (!nzb) {
    nzb = ac.createBuffer(1, 8000, ac.sampleRate);
    const d = nzb.getChannelData(0);
    for (let i = 0; i < 8000; i++) d[i] = Math.random() * 2 - 1;
  }
};
function go() {
  if (isEv()) {
    const k = key(name);
    if (left(k) < 1) return;
    evCur = { id: Date.now(), m: MS.id, n: name, k, r: ev.r, res: 'late', d: 0, t: 0, jt: 0 };
    evs.push(evCur);
    store.set('evs', evs);
  }
  if (todK !== 'night') setTime('night');
  CUL = null;
  ac ??= new (window.AudioContext || webkitAudioContext)();
  ac.resume();
  if (!nzb) {
    nzb = ac.createBuffer(1, 8000, ac.sampleRate);
    const d = nzb.getChannelData(0);
    for (let i = 0; i < 8000; i++) d[i] = Math.random() * 2 - 1;
  }
  for (const k in keys) keys[k] = false;
  useKey = false;
  reset();
  G.pre = 3;
  tone(440, 0.12, 'triangle', 0.25);
  {
    const d = store.get('gh.' + G.jobs.map((j) => j.k).join(), null);
    ghost.d = d;
    ghost.a = 3.14;
    if (d) {
      ghost.tag.material.map?.dispose();
      ghost.tag.material.map = cvs(512, 114, (g) => {
        g.font = '68px VT323';
        g.textAlign = 'center';
        g.fillStyle = '#9fdcff';
        g.shadowColor = '#000';
        g.shadowBlur = 10;
        g.fillText(d.n + ' ' + d.t + ' sec', 256, 74, 500);
      });
      ghost.tag.material.needsUpdate = true;
    }
  }
  document.activeElement?.blur();
  show('play');
  lock();
}
addEventListener('mousemove', (e) => {
  if (mode !== 'play' || !(document.pointerLockElement || drag)) return;
  const k = 0.0024 * +cfg.sens;
  yaw -= e.movementX * k;
  pitch = clamp(pitch + e.movementY * k * 0.7, 0.06, 0.95);
  if (Math.abs(e.movementX) > 0) mouseAt = performance.now();
});
addEventListener('mousedown', (e) => {
  if (mode !== 'play') return;
  if (!document.pointerLockElement) {
    drag = true;
    lock();
  } else if (!G.roam) toss();
});
addEventListener('mouseup', () => (drag = false));
addEventListener('keydown', (e) => {
  if (e.target.matches('input,select,button') && mode !== 'play') return;
  if (mode === 'play') {
    keys[e.code] = true;
    if (/Arrow|Space/.test(e.code)) e.preventDefault();
    if (e.code === 'Space' && !e.repeat && !G.roam) toss();
    if (G.roam && !e.repeat) {
      if (e.code === 'KeyM') return bigMap();
      if (e.code === 'KeyT') nextTime();
      if (e.code === 'KeyB') callCycle();
    }
    if (e.code === 'KeyE') {
      useKey = true;
      if (!e.repeat) tryHide();
    }
  } else if (mode === 'map' && (e.code === 'KeyM' || e.code === 'Escape')) {
    show('play');
    lock();
  } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
    e.preventDefault();
    if (mode === 'how' || mode === 'over') go();
  } else if (mode === 'pick' && /^Digit[1-9]$/.test(e.code)) {
    const m = MISSIONS[+e.code.slice(5) - 1];
    if (m) pickMission(m);
  }
  if (e.code === 'KeyF' && !e.repeat)
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyE') useKey = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
});
const ask = () => {
  show('name');
  const fin = isEv() && ev.r === 'f';
  $('nh').textContent = fin ? 'The final: who is next?' : "Who's sneaking out?";
  $('fn').textContent = '';
  if (fin)
    for (const f of ev.names) {
      const b = el('button', f.n);
      b.type = 'button';
      b.disabled = left(f.k) < 1;
      b.onclick = () => {
        $('i1').value = f.n;
        $('nf').requestSubmit();
      };
      $('fn').append(b);
    }
  $('i1').value = '';
  $('nt').textContent = '';
  $('i1').focus();
};
$('play').onclick = $('onew').onclick = $('lnew').onclick = ask;
$('i1').oninput = () => {
  if (isEv()) {
    const n = left(key($('i1').value));
    $('nt').textContent = !$('i1').value.trim()
      ? ''
      : n < 1
        ? 'No tries left for this name.'
        : evs.some((a) => a.r === ev.r && a.k === key($('i1').value))
          ? `Welcome back. ${n} ${n === 1 ? 'try' : 'tries'} left.`
          : '';
    return;
  }
  $('nt').textContent = '';
};
for (const b of document.querySelectorAll('#who button'))
  b.onclick = () => {
    setHero(b.dataset.k);
    $('i1').focus();
  };
$('nf').onsubmit = (e) => {
  e.preventDefault();
  const a = $('i1').value.trim();
  if (!a) {
    $('nt').textContent = 'Type a nickname first.';
    return $('i1').focus();
  }
  if (isEv()) {
    const k = key(a);
    if (ev.r === 'f' && !ev.names.some((f) => f.k === k)) {
      $('nt').textContent = 'Only the 8 finalists can play now.';
      return;
    }
    if (left(k) < 1) {
      $('nt').textContent = 'No tries left for this name.';
      return;
    }
  }
  name = a;
  // everyone in the final plays the same mission
  if (isEv() && ev.r === 'f') pickMission(msOf('hostel'));
  else choose();
};
function choose() {
  const L = $('ms');
  L.textContent = '';
  MISSIONS.forEach((m, i) => {
    const b = el('button', null, 'card'),
      o = best(m.id)[0];
    b.type = 'button';
    b.append(
      el('b', 'MISSION ' + (i + 1), 'lbl'),
      el('h3', m.n),
      el('p', m.d),
      el('span', `Start: ${m.w}`),
      el('span', `${m.jobs.length + 1} tasks, 60 seconds`),
      el('em', o && !isEv() ? `Best: ${o.n}, ${o.q.toFixed(1)}` : 'No winner yet. Be the first!'),
    );
    if (isEv()) b.lastChild.remove();
    b.onclick = () => pickMission(m);
    L.append(b);
  });
  show('pick');
  document.activeElement?.blur();
}
function pickMission(m) {
  MS = m;
  $('hm').textContent = m.n;
  show('how');
  document.activeElement?.blur();
}
$('roam').onclick = roam;
$('msky').onclick = () => {
  const w = W2([1000, 437]),
    b = W2([1058, 398]);
  if (G.ride) G.ride = null;
  travel(w.x, w.z);
  G.a = yaw = Math.atan2(b.x - w.x, b.z - w.z);
  pitch = 0.12;
  show('play');
  lock();
};
$('mback').onclick = () => {
  show('play');
  lock();
};
$('mout').onclick = () => {
  show('intro');
};
for (const b of document.querySelectorAll('#tod button'))
  b.onclick = () => {
    setTime(b.dataset.t);
    show('play');
    lock();
  };
$('bm').onclick = (e) => {
  const r = $('bm').getBoundingClientRect();
  travel(MX0 + ((e.clientX - r.left) / r.width) * MXW, MZ0 + ((e.clientY - r.top) / r.height) * MZW);
  show('play');
  lock();
};
$('hgo').onclick = $('ore').onclick = go;
$('lb').onclick = $('olb').onclick = board;
$('oms').onclick = choose;
for (const b of document.querySelectorAll('.bk')) b.onclick = () => show('intro');
$('st').onclick = () => {
  $('ss').value = cfg.hard;
  $('sd').value = cfg.snd;
  $('sm').value = cfg.sens;
  $('sf').value = cfg.fx;
  $('se').value = cfg.ev;
  $('sy').value = cfg.tries;
  evUi();
  $('sr').textContent = '';
  $('sr').add(new Option('Choose a name', ''));
  for (const o of isEv() ? evBest() : best()) $('sr').add(new Option(o.n, o.k));
  show('set');
};
$('sok').onclick = () => {
  const rm = $('sr').value;
  if (rm) {
    if (isEv()) {
      evs = evs.filter((a) => a.k !== rm);
      store.set('evs', evs);
    } else {
      wins = wins.filter((w) => key(w.n) !== rm);
      store.set('wins', wins);
    }
  }
  cfg = {
    hard: $('ss').value,
    snd: $('sd').value,
    sens: $('sm').value,
    fx: $('sf').value,
    ev: $('se').value,
    tries: $('sy').value,
  };
  quality(+({ high: 3, medium: 2, low: 1 }[cfg.fx] || 3));
  setLow();
  store.set('cfg', cfg);
  show('intro');
};
let arm = 0;
$('srs').onclick = () => {
  if (Date.now() - arm < 4000) {
    if (isEv()) {
      evs = [];
      ev = { r: 'q', names: [] };
      store.set('evs', evs);
      store.set('ev', ev);
      evUi();
    } else {
      wins = [];
      tries = 0;
      store.set('wins', wins);
    }
    store.set('tries', 0);
    $('srs').textContent = 'Results cleared';
    arm = 0;
  } else {
    arm = Date.now();
    $('srs').textContent = 'Tap again to delete all';
    setTimeout(() => ($('srs').textContent = 'Reset results'), 4000);
  }
};
const evUi = () => {
  const n = evBest().length;
  $('sfin').textContent = ev.r === 'f' ? 'Back to qualifier' : 'Start the final (top 8)';
  $('sfin').disabled = ev.r !== 'f' && n < 2;
  $('evl').hidden = !isEv();
};
$('se').onchange = () => {
  cfg.ev = $('se').value;
  store.set('cfg', cfg);
  evUi();
};
$('sfin').onclick = () => {
  if (ev.r === 'f') {
    ev = { r: 'q', names: [] };
  } else {
    const T = evBest()
      .slice(0, 8)
      .map((o) => ({ n: o.n, k: o.k }));
    evs = evs.filter((a) => a.r !== 'f');
    ev = { r: 'f', names: T };
    store.set('evs', evs);
  }
  store.set('ev', ev);
  lastK = '';
  evUi();
  board();
};
const cq = (v) =>
    '"' +
    String(v)
      .replace(/^([=+\-@])/, "'$1")
      .replace(/"/g, '""') +
    '"',
  save = (t, n) => {
    const b = new Blob(['\ufeff' + t], { type: 'text/csv' }),
      a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = n;
    a.click();
  };
$('sin').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  let n = 0;
  for (const L of (await f.text())
    .replace(/^\ufeff/, '')
    .split(/\r?\n/)
    .slice(1)) {
    const c = [...L.matchAll(/"((?:[^"]|"")*)"/g)].map((m) => m[1].replace(/""/g, '"'));
    if (c.length < 7) continue;
    const [nm, r, res, d, t, jt, id, ms, sp, ht] = c,
      a = {
        id: +id,
        n: nm.replace(/^'(?=[=+\-@])/, '').slice(0, 14),
        r: r === 'Final' ? 'f' : 'q',
        res: res === 'Finished' ? 'win' : res === 'Caught' ? 'caught' : 'late',
        m: MISSIONS.find((m) => m.n === ms)?.id ?? 'hostel',
        d: clamp(+d || 0, 0, 9),
        t: +t || 0,
        sp: +sp || 0,
        ht: +ht || 0,
        jt: +jt || 0,
      };
    a.k = key(a.n);
    if (!a.k || !a.id || evs.some((b) => b.id === a.id && b.k === a.k)) continue;
    evs.push(a);
    n++;
  }
  store.set('evs', evs);
  $('sinl').textContent = n + (n === 1 ? ' try' : ' tries') + ' added';
  e.target.value = '';
  evUi();
};
$('scsv').onclick = () => {
  if (isEv())
    return save(
      'Player,Round,Result,Jobs done,Time (s),Last job at (s),Id,Mission,Times spotted,Seconds in view,Score\n' +
        evs
          .map((a) =>
            [
              a.n,
              a.r === 'f' ? 'Final' : 'Qualifier',
              a.res === 'win' ? 'Finished' : a.res === 'caught' ? 'Caught' : 'Too late',
              a.d,
              a.t,
              a.jt,
              a.id,
              msOf(mid(a)).n,
              a.sp ?? 0,
              a.ht ?? 0,
              points(a).all,
            ]
              .map(cq)
              .join(','),
          )
          .join('\n'),
      'thapar-map-mission-event-results.csv',
    );
  const q = (v) =>
      '"' +
      String(v)
        .replace(/^([=+\-@])/, "'$1")
        .replace(/"/g, '""') +
      '"',
    b = new Blob(
      [
        '\ufeffRank,Player,Score,Mission,Time (s),Wins,When\n' +
          best()
            .map((o, i) =>
              [i + 1, o.n, o.q, msOf(mid(o)).n, o.t, o.g, new Date(o.id).toLocaleString()].map(q).join(','),
            )
            .join('\n'),
      ],
      { type: 'text/csv' },
    ),
    a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = 'thapar-map-mission-winners.csv';
  a.click();
};
(async () => {
  try {
    await Promise.all([
      ...['600 20px Poppins', '20px VT323', '20px Sixtyfour'].map((f) => document.fonts.load(f)),
    ]);
  } catch {}
  try {
    await build();
    props();
    actors();
    reset();
    quality(+({ high: 3, medium: 2, low: 1 }[cfg.fx] || 3));
    if (cfg.fx === 'low') setLow();
    qt0 = performance.now();
    $('ld').hidden = true;
    $('play').disabled = $('roam').disabled = false;
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    $('tag').textContent =
      'This laptop cannot show 3D right now. In Chrome settings, turn on "Use graphics acceleration when available", then restart Chrome.';
    $('play').hidden = true;
  }
})();
window.__t = {
  sky: () => sky,
  MISSIONS,
  JOB,
  setMS: (m) => (MS = m),
  points,
  setHero,
  setEv: (o) => (ev = o),
  choose,
  setJobs(a) {
    G.jobs = a;
    NJ = a.length;
    jobM.forEach((j) => (j.g.visible = a.includes(j.j)));
  },
  deckGo,
  floors,
  deckY,
  DK,
  DPOST,
  TOW,
  evs: () => evs,
  ev: () => ev,
  evBest,
  board,
  go,
  ghost: () => ghost,
  setTime,
  travel,
  walkers,
  LODS,
  place,
  get todK() {
    return todK;
  },
  off: false,
  surf,
  SOL,
  push,
  PATROL,
  JOBS,
  WAY,
  HIDES,
  cyc,
  MLEN,
  step2: step,
  info: () => R.info.render,
  R: () => R,
  sc: () => sc,
  shot(p, l, cut, np) {
    this.off = true;
    const w = innerWidth,
      h = innerHeight;
    R.setPixelRatio(1);
    R.setSize(w, h, false);
    composer.setPixelRatio(1);
    composer.setSize(w, h);
    $('w').dataset.s = '';
    R.shadowMap.enabled = true;
    moon.castShadow = true;
    post = !np;
    QL = 3;
    scenePass.ao = !np;
    sc.userData.shot = p ? [p, l] : null;
    const q = G.cut;
    if (cut != null) G.cut = cut;
    for (let i = 0; i < 12; i++) world(performance.now() / 1000, 0.1, mode === 'play');
    for (let i = 0; i < 4; i++) draw(performance.now(), 0.016);
    G.cut = q;
    sc.userData.shot = null;
    return $('w').toDataURL('image/jpeg', 0.9);
  },
  topView: (x, z, h, f) => {
    const a = [cam.fov, cam.aspect, cam.far, sc.fog];
    sc.fog = null;
    cam.fov = f;
    cam.far = h + 300;
    cam.up.set(0, 0, -1);
    cam.position.set(X(x), h, Z(z));
    cam.lookAt(X(x), 0, Z(z));
    cam.updateProjectionMatrix();
    R.render(sc, cam);
    const u = $('w').toDataURL('image/jpeg', 0.92);
    cam.up.set(0, 1, 0);
    [cam.fov, cam.aspect, cam.far, sc.fog] = a;
    cam.updateProjectionMatrix();
    return u;
  },
  air: (x, z, h, dx, dz) => {
    cam.position.set(X(x), h, Z(z));
    cam.lookAt(X(x + dx), 0, Z(z + dz));
    moon.position.set(X(x) + 52, 100, Z(z) - 76);
    R.render(sc, cam);
  },
  HP: () => HP,
  target,
  tryHide,
  unhide,
  setUse: (v) => (useKey = v),
  get G() {
    return G;
  },
  set G(v) {
    G = v;
  },
  GA: () => GA,
  step,
  reset,
  W2,
  cfg,
  show,
  setMode: (m) => (mode = m),
  view: (y, p) => {
    yaw = y;
    pitch = p;
    mouseAt = 1e15;
  },
  START,
  COS,
  FIRE,
  ray,
  keys,
  bushes,
  angd,
  best,
};
