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
/* every result has a score out of 1000 (see points in 01-settings.js): the higher score wins, then the earlier try */
const mid = (o) => o.m ?? 'hostel',
  board1 = (list) => {
    const m = new Map();
    for (const a of list) {
      const k = key(a.n),
        q = points(a).all,
        o = m.get(k);
      if (!o) m.set(k, { ...a, k, q, g: 1 });
      else {
        const g = o.g + 1;
        if (q > o.q) Object.assign(o, a, { q });
        o.g = g;
      }
    }
    return [...m.values()].sort((a, b) => b.q - a.q || a.id - b.id);
  };
const evBest = () => board1(evs.filter((a) => a.r === ev.r)),
  left = (k) =>
    cfg.tries === '0' || ev.r === 'f'
      ? (ev.r === 'f' ? 1 : 99) - evs.filter((a) => a.r === ev.r && a.k === k).length
      : +cfg.tries - evs.filter((a) => a.r === ev.r && a.k === k).length,
  evRes = (o) =>
    o.res === 'win'
      ? fm(o.t)
      : o.d + ` of ${msOf(mid(o)).jobs.length} jobs` + (o.d ? ', last at ' + fm(o.jt) : '');
let evCur = null;
const best = (ms) => board1(wins.filter((w) => !ms || mid(w) === ms).map((w) => ({ ...w, w: true })));
function scoreLine(r) {
  const p = points({ m: MS.id, w: r === 'win', d: G.done, t: G.t, sp: G.sp, ht: G.ht }),
    n = Math.round;
  $('os').textContent = `Score ${p.all}`;
  $('osb').textContent =
    `Tasks ${n(p.task)}/500, speed ${n(p.fast)}/300, not seen ${n(p.quiet)}/200` +
    (r === 'win' ? `. Time ${G.t.toFixed(2)} sec` : '');
}
function finishEv(r) {
  Object.assign(evCur, {
    res: r,
    d: r === 'win' ? NJ : G.done,
    t: +G.t.toFixed(2),
    jt: +G.jt.toFixed(1),
    sp: G.sp,
    ht: +G.ht.toFixed(2),
  });
  store.set('evs', evs);
  const B = evBest(),
    i = B.findIndex((o) => o.k === lastK),
    n = left(lastK);
  $('ot').textContent = r === 'win' ? 'You made it!' : r === 'caught' ? 'Caught!' : 'Too late!';
  $('ot').className = r === 'win' ? '' : 'bad';
  $('ol').textContent =
    r === 'win'
      ? 'Every job done and the skyshot is up.'
      : `${G.done} of ${NJ} jobs done. Your best try is the one that counts.`;
  scoreLine(r);
  $('or').textContent =
    `${name}, you are number ${i + 1} of ${B.length}${ev.r === 'f' ? ' in the final' : ''}. ${ev.r === 'f' ? '' : n > 0 ? n + (n === 1 ? ' try' : ' tries') + ' left.' : 'No tries left.'}`;
  $('ore').hidden = n < 1;
  $('oms').hidden = n < 1 || ev.r === 'f';
  idle = performance.now();
}
function finish() {
  if (mode !== 'play') return;
  const r = G.res;
  $('ore').hidden = $('oms').hidden = false;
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
    wins.push({ id: Date.now(), m: MS.id, n: name, t: +G.t.toFixed(2), sp: G.sp, ht: +G.ht.toFixed(2) });
    store.set('wins', wins);
    const B = best(),
      i = B.findIndex((o) => o.k === lastK);
    $('ot').textContent = 'You made it!';
    $('ol').textContent = 'Every job done, and Makeathon 9.0 is up in the sky.';
    scoreLine(r);
    $('or').textContent =
      i === 0
        ? `${name}, you have the highest score so far.`
        : `${name}, you are number ${i + 1} of ${B.length} . Top score: ${B[0].n}, ${B[0].q.toFixed(1)}.`;
  } else {
    const f = W2(FIRE),
      d = Math.round(Math.hypot(f.x - G.x, f.z - G.z));
    $('ot').textContent = r === 'caught' ? 'Caught!' : 'Too late!';
    $('ol').textContent =
      r === 'caught'
        ? '"Give me your ID card. We are calling your parents."'
        : `${G.done} of ${NJ} jobs done when the time ran out.`;
    scoreLine(r);
    $('or').textContent = 'Only those who finish go on the Winners board. Try again?';
  }
  idle = performance.now();
}
function boardEv() {
  show('lead');
  $('lh').textContent = ev.r === 'f' ? 'The final' : 'Leaderboard';
  const B = evBest();
  $('tb').textContent = '';
  if (!B.length) $('tb').append(el('p', 'Nobody has played yet.'));
  else {
    const T = el('table'),
      h = el('tr');
    for (const x of ['Rank', 'Player', 'Score', 'Mission', 'Best try', 'Tries']) h.append(el('th', x));
    T.append(h);
    B.forEach((o, i) => {
      const r = el('tr', null, o.k === lastK ? 'new' : i < (ev.r === 'f' ? 1 : 8) ? 'top' : '');
      for (const x of [i + 1, o.n, o.q.toFixed(1), msOf(mid(o)).n, evRes(o), o.g]) r.append(el('td', x));
      T.append(r);
    });
    $('tb').append(T);
    T.querySelector('.new')?.scrollIntoView({ block: 'center' });
  }
  $('lct').textContent =
    ev.r === 'f'
      ? 'Highest score wins'
      : `${B.length} ${B.length === 1 ? 'player' : 'players'} so far. The top 8 go to the final`;
}
function board() {
  if (isEv()) return boardEv();
  $('lh').textContent = 'Winners';
  show('lead');
  const B = best();
  $('tb').textContent = '';
  if (!B.length) $('tb').append(el('p', 'Nobody has finished yet.'));
  else {
    const T = el('table'),
      h = el('tr');
    for (const x of ['Rank', 'Player', 'Score', 'Mission', 'Time', 'Wins']) h.append(el('th', x));
    T.append(h);
    B.forEach((o, i) => {
      const r = el('tr', null, o.k === lastK ? 'new' : i < 3 ? 'top' : '');
      for (const x of [i + 1, o.n, o.q.toFixed(1), msOf(mid(o)).n, fm(o.t), o.g]) r.append(el('td', x));
      T.append(r);
    });
    $('tb').append(T);
    T.querySelector('.new')?.scrollIntoView({ block: 'center' });
  }
  $('lct').textContent =
    `${B.length} ${B.length === 1 ? 'winner' : 'winners'} from ${tries} ${tries === 1 ? 'try' : 'tries'}`;
}
