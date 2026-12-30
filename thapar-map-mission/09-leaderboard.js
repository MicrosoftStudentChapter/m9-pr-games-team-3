/* ---------- winners ---------- */
const key = (n) => n.trim().toLowerCase().replace(/\s+/g, ' '),
  el = (t, x, c) => {
    const e = document.createElement(t);
    if (x != null) e.textContent = x;
    if (c) e.className = c;
    return e;
  },
  fm = (t) => t.toFixed(1) + ' sec';
let idle = 0,
  lastK = '';
const evBest = () => {
    const m = new Map();
    for (const a of evs) {
      if (a.r !== ev.r) continue;
      const o = m.get(a.k),
        w = a.res === 'win' ? 1 : 0;
      if (!o) {
        m.set(a.k, { ...a, w, g: 1 });
        continue;
      }
      o.g++;
      if (w > o.w || (w === o.w && (w ? a.t < o.t : a.d > o.d || (a.d === o.d && a.jt < o.jt)))) {
        const g = o.g;
        Object.assign(o, a, { w, g });
      }
    }
    return [...m.values()].sort(
      (a, b) => b.w - a.w || (a.w ? a.t - b.t : b.d - a.d || a.jt - b.jt) || a.id - b.id,
    );
  },
  left = (k) =>
    cfg.tries === '0' || ev.r === 'f'
      ? (ev.r === 'f' ? 1 : 99) - evs.filter((a) => a.r === ev.r && a.k === k).length
      : +cfg.tries - evs.filter((a) => a.r === ev.r && a.k === k).length,
  evRes = (o) => (o.w ? fm(o.t) : o.d + ' of 3 jobs' + (o.d ? ', last at ' + fm(o.jt) : ''));
let evCur = null;
const best = () => {
  const m = new Map();
  for (const w of wins) {
    const k = key(w.n),
      o = m.get(k);
    if (!o) m.set(k, { ...w, k, g: 1 });
    else {
      o.g++;
      if (w.t < o.t) Object.assign(o, { t: w.t, n: w.n, id: w.id });
    }
  }
  return [...m.values()].sort((a, b) => a.t - b.t || a.id - b.id);
};
function finishEv(r) {
  Object.assign(evCur, { res: r, d: r === 'win' ? 3 : G.done, t: +G.t.toFixed(1), jt: +G.jt.toFixed(1) });
  store.set('evs', evs);
  const B = evBest(),
    i = B.findIndex((o) => o.k === lastK),
    n = left(lastK);
  $('ot').textContent = r === 'win' ? 'You made it!' : r === 'caught' ? 'Caught!' : 'Too late!';
  $('ot').className = r === 'win' ? '' : 'bad';
  $('ol').textContent =
    r === 'win' ? 'All 3 jobs done.' : G.done + ' of 3 jobs done. Your best try is the one that counts.';
  $('os').textContent = r === 'win' ? fm(G.t) : G.done + ' of 3 jobs';
  $('or').textContent =
    `${name}, you are number ${i + 1} of ${B.length}${ev.r === 'f' ? ' in the final' : ''}. ${ev.r === 'f' ? '' : n > 0 ? n + (n === 1 ? ' try' : ' tries') + ' left.' : 'No tries left.'}`;
  $('ore').hidden = n < 1;
  idle = performance.now();
}
function finish() {
  if (mode !== 'play') return;
  const r = G.res;
  $('ore').hidden = false;
  if (isEv()) {
    tries++;
    store.set('tries', tries);
    lastK = key(name);
    document.exitPointerLock?.();
    show('over');
    finishEv(r);
    return;
  }
  if (r === 'win') {
    const gk = 'gh.' + G.jobs.map((j) => j.k).join(),
      o = store.get(gk, null);
    if (!o || G.t < o.t) store.set(gk, { n: name, t: +G.t.toFixed(1), p: G.rec });
  }
  tries++;
  store.set('tries', tries);
  lastK = key(name);
  document.exitPointerLock?.();
  show('over');
  $('ot').className = r === 'win' ? '' : 'bad';
  if (r === 'win') {
    wins.push({ id: Date.now(), n: name, t: +G.t.toFixed(1) });
    store.set('wins', wins);
    const B = best(),
      i = B.findIndex((o) => o.k === lastK);
    $('ot').textContent = 'You made it!';
    $('ol').textContent = 'All 3 jobs done. Hot Maggi, warm fire, zero attendance.';
    $('os').textContent = fm(G.t);
    $('or').textContent =
      i === 0
        ? `${name}, you are the fastest winner so far.`
        : `${name}, you are winner number ${i + 1} of ${B.length}. Fastest: ${B[0].n}, ${fm(B[0].t)}.`;
  } else {
    const f = W2(FIRE),
      d = Math.round(Math.hypot(f.x - G.x, f.z - G.z));
    $('ot').textContent = r === 'caught' ? 'Caught!' : 'Too late!';
    $('ol').textContent =
      r === 'caught'
        ? '"Give me your ID card. We are calling your parents."'
        : G.done + ' of 3 jobs done when the time ran out.';
    $('os').textContent = G.done + ' of 3 jobs';
    $('or').textContent = 'Only those who make it go on the Winners board. Try again?';
  }
  idle = performance.now();
}
function boardEv() {
  show('lead');
  $('lh').textContent = ev.r === 'f' ? 'The final' : 'Leaderboard';
  const B = evBest();
  $('tb').textContent = '';
  if (!B.length) $('tb').append(el('p', 'Nobody has played this round yet.'));
  else {
    const T = el('table'),
      h = el('tr');
    for (const x of ['Rank', 'Player', 'Best try', 'Tries']) h.append(el('th', x));
    T.append(h);
    B.forEach((o, i) => {
      const r = el('tr', null, o.k === lastK ? 'new' : i < (ev.r === 'f' ? 1 : 8) ? 'top' : '');
      for (const x of [i + 1, o.n, evRes(o), o.g]) r.append(el('td', x));
      T.append(r);
    });
    $('tb').append(T);
    T.querySelector('.new')?.scrollIntoView({ block: 'center' });
  }
  $('lct').textContent =
    ev.r === 'f'
      ? 'Fastest player wins'
      : `${B.length} ${B.length === 1 ? 'player' : 'players'}. Top 8 go to the final`;
}
function board() {
  if (isEv()) return boardEv();
  $('lh').textContent = 'Winners';
  show('lead');
  const B = best();
  $('tb').textContent = '';
  if (!B.length) $('tb').append(el('p', 'Nobody has made it to Nirvana yet.'));
  else {
    const T = el('table'),
      h = el('tr');
    for (const x of ['Rank', 'Winner', 'Best time', 'Wins']) h.append(el('th', x));
    T.append(h);
    B.forEach((o, i) => {
      const r = el('tr', null, o.k === lastK ? 'new' : i < 3 ? 'top' : '');
      for (const x of [i + 1, o.n, fm(o.t), o.g]) r.append(el('td', x));
      T.append(r);
    });
    $('tb').append(T);
    T.querySelector('.new')?.scrollIntoView({ block: 'center' });
  }
  $('lct').textContent =
    `${B.length} ${B.length === 1 ? 'winner' : 'winners'} from ${tries} ${tries === 1 ? 'try' : 'tries'}`;
}
