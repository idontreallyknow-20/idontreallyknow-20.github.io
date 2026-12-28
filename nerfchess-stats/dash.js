'use strict';
// Newest numbers live on their own branch (updated hourly); the copy beside this page is the fallback.
const LIVE = 'https://raw.githubusercontent.com/idontreallyknow-20/idontreallyknow-20.github.io/nerfchess-stats-data/data.json';
const $ = i => document.getElementById(i);
const n0 = n => Math.round(n).toLocaleString('en-CA');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const APPS = [['yt', 'YouTube'], ['ig', 'Instagram'], ['tt', 'TikTok']], LAB = Object.fromEntries(APPS);
const when = (t, o) => new Date(t * 1e3).toLocaleString('en-US', { timeZone: 'America/Toronto', ...o });
const full = t => when(t, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const name = v => v.name.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').trim();
const NONE = '<span class="none" title="Not known">–</span>';
const S = { what: 'total', range: 'all', app: 'all', sort: 'total', dir: -1, q: '', open: null, who: 'yt', allv: false, allk: false };
let D, F, V;

/* ---------- one number from one video. null means nobody knows it, never zero ---------- */
const raw = (v, a, k) => {
  const x = v[a]; if (!x || (a === 'yt' && v.noyt)) return null; const o = x.own || {}, b = z => z && typeof z === 'object' ? z.v : z ?? null;
  if (k === 'views' || k === 'likes') return b(x[k]);
  if (k === 'gain') return v.g[a];
  if (k === 'subs') return a === 'ig' ? x.subs ?? null : o.subs ?? null;
  if (k === 'hours') return a === 'yt' ? o.hours ?? null : a === 'tt' && o.playsec != null ? o.playsec / 3600 : null;
  if (['comments', 'shares', 'saves'].includes(k)) return b(x[k]) ?? o[k] ?? null;
  return o[k] ?? x[k] ?? null;
};
const HAS = { likes: ['yt', 'ig', 'tt'], comments: ['yt', 'ig', 'tt'], shares: ['yt', 'ig', 'tt'], saves: ['ig', 'tt'], hours: ['yt', 'tt'], subs: ['yt', 'ig', 'tt'] };
// across apps: the sum of what is known, and whether an app the video is on is still missing
function sum(v, k) {
  if (k === 'gain') { const on = APPS.filter(([a]) => D.day[a] != null && raw(v, a, 'views') != null).map(([a]) => v.g[a]), l = on.filter(x => x != null), t = l.reduce((s, x) => s + x, 0); return l.length && (t || l.length === on.length) ? [t, false] : [null, false] }
  const on = HAS[k].filter(a => v[a] && !(a === 'yt' && v.noyt)), l = on.map(a => raw(v, a, k)), ok = l.filter(x => x != null);
  return ok.length ? [ok.reduce((s, x) => s + x, 0), ok.length < on.length] : [null, false];
}
const hrs = h => h >= 10 ? n0(h) + '\u00a0h' : h >= 1 ? h.toFixed(1) + '\u00a0h' : Math.round(h * 60) + '\u00a0min', pct = p => p.toFixed(1) + '%', sec = s => (s % 1 ? s.toFixed(1) : s) + '\u00a0s', plus = n => (n > 0 ? '+' : '') + n0(n);
const low = (v, a) => a === 'yt' && !!v.yt?.min;
const A = (k, l, f = n0, t = '') => ({ k, l, f, t, g: (v, a) => [raw(v, a, k), k === 'views' && low(v, a)] }), X = (k, l, f = n0, t = '') => ({ k, l, f, t, g: v => sum(v, k) });
const per = v => v.ig?.viewers ? v.ig.views / v.ig.viewers : null, likeRate = v => v.ig?.viewers ? 100 * v.ig.likes / v.ig.viewers : null;
const base = [{ k: 'at', l: 'Posted', f: t => when(t, { month: 'short', day: 'numeric' }), g: v => [v.at, false] }, { k: 'secs', l: 'Length', f: sec, g: v => [v.secs, false] }];
const COLS = {
  all: [{ k: 'total', l: 'Total views', f: n0, main: 1, g: v => [v.total, low(v, 'yt')] }, ...APPS.map(([a, l]) => ({ k: a, l, f: n0, g: v => [raw(v, a, 'views'), low(v, a)] })),
    X('gain', 'Last 24 h', plus), ...base, X('likes', 'Likes'), X('comments', 'Comments'), X('shares', 'Shares'), X('saves', 'Saves', n0, 'TikTok and Instagram'), X('hours', 'Watch time', hrs, 'YouTube and TikTok'),
    { k: 'stayed', l: 'Stayed', f: pct, t: 'YouTube: people who watched instead of swiping past', g: v => [raw(v, 'yt', 'stayed'), false] }, { k: 'full', l: 'Finished', f: pct, t: 'TikTok: people who watched to the end', g: v => [raw(v, 'tt', 'full'), false] }],
  yt: [{ ...A('views', 'Views'), main: 1 }, A('gain', 'Last 24 h', plus), ...base, A('stayed', 'Stayed', pct, 'People who watched instead of swiping past'), A('avgsec', 'Avg watch', sec), A('avgpct', 'Avg watched', pct, 'Over 100% means people looped it'), A('hours', 'Watch time', hrs), A('likes', 'Likes'), A('comments', 'Comments'), A('shares', 'Shares'), A('subs', 'New subs')],
  ig: [{ ...A('views', 'Views'), main: 1 }, A('gain', 'Last 24 h', plus), ...base, A('viewers', 'People'), { k: 'per', l: 'Views each', f: x => x.toFixed(1), t: 'How many times each person watched, on average', g: v => [per(v), false] }, { k: 'lp', l: 'Likes per 100', t: 'Likes for every 100 people who saw it', f: x => x.toFixed(1), g: v => [likeRate(v), false] }, A('likes', 'Likes'), A('comments', 'Comments'), A('shares', 'Shares'), A('saves', 'Saves'), A('subs', 'Follows')],
  tt: [{ ...A('views', 'Views'), main: 1 }, A('gain', 'Last 24 h', plus), ...base, A('full', 'Finished', pct, 'People who watched to the end'), A('avgsec', 'Avg watch', sec), A('hours', 'Watch time', hrs), A('likes', 'Likes'), A('comments', 'Comments'), A('shares', 'Shares'), A('saves', 'Saves'), A('subs', 'New followers')]
};
const val = (c, v) => c.g(v, S.app), pic = v => v.art ? `<img src="art/${v.id}.webp" alt="" loading="lazy" width="30" height="40">` : '<img alt="" width="30" height="40">';

function seg(id, list, key, then) {
  const el = $(id), draw = () => el.innerHTML = list.map(([k, l]) => `<button data-k="${k}" aria-pressed="${S[key] === k}">${l}</button>`).join('');
  draw(); el.onclick = e => { const b = e.target.closest('button'); if (!b) return; S[key] = b.dataset.k; draw(); el.querySelector(`[data-k="${S[key]}"]`).focus({ preventScroll: true }); then() };
}

/* ---------- charts ---------- */
const nice = m => { const u = 10 ** Math.floor(Math.log10(m)); return [.1, .2, .25, .5, 1, 2, 5].map(k => k * u).find(k => k >= 1 && m / k <= 4.2) || 5 * u };
const kf = n => n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1000 ? +(n / 1000).toFixed(1) + 'k' : n;
// series: [{a, pts:[[x, y]]}], x in seconds; fx labels the x axis, ft the tooltip
function lines(box, series, { x0, x1, ticks, ft, vals = n0 }) {
  const W = box.clientWidth, H = box.clientHeight, L = 44, R = 12, B = 24, T = 8, top = Math.max(1, ...series.flatMap(s => s.pts.map(p => p[1]))), st = nice(top), mx = Math.max(top * 1.04, st);
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => T + (1 - y / mx) * (H - T - B); let o = '';
  for (let y = 0; y <= mx; y += st) o += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="#38342f"/><text x="${L - 9}" y="${Y(y) + 4}" text-anchor="end">${kf(y)}</text>`;
  let last = -99; for (const [x, l] of ticks) { const h = l.length * 3.4, p = Math.max(L - 8 + h, Math.min(W - h, X(x))); if (p - h < last + 8) continue; last = p + h; o += `<text x="${p}" y="${H - 4}" text-anchor="middle">${l}</text>` }
  for (const s of series) { o += `<path d="${s.pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join('')}" fill="none" stroke="var(--${s.a})" stroke-width="2" stroke-linejoin="round"/>`; const e = s.pts.at(-1); o += `<circle cx="${X(e[0])}" cy="${Y(e[1])}" r="3.5" fill="var(--${s.a})"/>` }
  box.innerHTML = `<svg role="img" aria-label="Views over time">${o}<g class="x"></g></svg><div class="tip"></div>`;
  const tip = box.querySelector('.tip'), g = box.querySelector('.x'), xs = [...new Set(series.flatMap(s => s.pts.map(p => p[0])))].sort((a, b) => a - b);
  const move = e => { const px = e.clientX - box.getBoundingClientRect().left, x = xs.reduce((b, c) => Math.abs(X(c) - px) < Math.abs(X(b) - px) ? c : b, xs[0]);
    const at = s => { let r = null; for (const p of s.pts) { if (p[0] > x + 1) { if (r) r = r[1] + (p[1] - r[1]) * (x - r[0]) / (p[0] - r[0]); break } r = p } return Array.isArray(r) ? r[1] : r };
    const vs = series.map(s => [s.a, at(s)]).filter(z => z[1] != null);
    g.innerHTML = `<line x1="${X(x)}" x2="${X(x)}" y1="${T}" y2="${H - B}" stroke="#7d766c"/>` + vs.map(([a, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="var(--${a})" stroke="#1f1d1b" stroke-width="2"/>`).join('');
    tip.innerHTML = `<b>${ft(x)}</b>` + vs.map(([a, y]) => `<p class="${a}"><span><i class="k"></i>${LAB[a]}</span><span>${vals(y)}</span></p>`).join('');
    tip.style.display = 'block'; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, X(x) + (X(x) > W / 2 ? -tip.offsetWidth - 14 : 14))) + 'px'; tip.style.top = '10px' };
  box.onpointermove = box.onpointerdown = move; box.onpointerleave = () => { tip.style.display = 'none'; g.innerHTML = '' };
}
function bars(box, days, apps) {
  const W = box.clientWidth, H = box.clientHeight, L = 44, R = 12, B = 24, T = 20, tot = d => apps.reduce((s, a) => s + d[a], 0), top = Math.max(1, ...days.map(tot)), st = nice(top), mx = Math.max(top * 1.04, st), w = (W - L - R) / days.length, bw = Math.min(72, w * .62), Y = y => T + (1 - y / mx) * (H - T - B); let o = '';
  for (let y = 0; y <= mx; y += st) o += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="#38342f"/><text x="${L - 9}" y="${Y(y) + 4}" text-anchor="end">${kf(y)}</text>`;
  const every = Math.ceil(days.length / ((W - 50) / 50));
  days.forEach((d, i) => { const x = L + w * i + (w - bw) / 2; let b = 0; for (const a of apps) { if (!d[a]) continue; const y = Y(b + d[a]), h = Y(b) - y; o += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(1, h - (b ? 2 : 0))}" fill="var(--${a})"/>`; b += d[a] }
    if (w > 46) o += `<text x="${x + bw / 2}" y="${Y(b) - 6}" text-anchor="middle" style="fill:var(--ink)">${n0(b)}</text>`; if (i % every === 0) o += `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${d.l}</text>` });
  box.innerHTML = `<svg role="img" aria-label="New views each day">${o}</svg><div class="tip"></div>`; const tip = box.querySelector('.tip');
  box.onpointermove = box.onpointerdown = e => { const i = Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - box.getBoundingClientRect().left - L) / w))), d = days[i]; tip.innerHTML = `<b>${d.l}${d.part ? ', so far' : ''}</b>` + apps.map(a => `<p class="${a}"><span><i class="k"></i>${LAB[a]}</span><span>${n0(d[a])}</span></p>`).join(''); tip.style.display = 'block'; const x = L + w * i + w / 2; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x + (x > W / 2 ? -tip.offsetWidth - bw / 2 - 8 : bw / 2 + 8))) + 'px'; tip.style.top = '26px' };
  box.onpointerleave = () => tip.style.display = 'none';
}
function midnights(x0, x1) { const o = []; for (let t = Math.ceil(x0 / 3600) * 3600; t <= x1; t += 3600) if (+when(t, { hour: 'numeric', hourCycle: 'h23' }) === 0) o.push([t, when(t, { month: 'short', day: 'numeric' })]); const c = Math.ceil(o.length / 8); return o.filter((_, i) => i % c === 0) }
function chart() {
  const apps = S.app === 'all' ? APPS.map(a => a[0]) : [S.app], end = Math.max(F.ts.yt, F.ts.tt), span = { d1: 864e2, d3: 3 * 864e2, d7: 7 * 864e2, all: 1e12 }[S.range]; let note = [];
  $('ch').textContent = (S.what === 'total' ? 'Total views' : 'New views each day') + (S.app === 'all' ? '' : ' on ' + LAB[S.app]);
  if (S.what === 'day') {
    const use = apps.filter(a => a !== 'ig'), n = { d1: 1, d3: 3, d7: 7, all: 999 }[S.range];
    if (!use.length) { $('chart').innerHTML = `<p class="mid" style="padding:20px 0">Instagram counts by day aren't there yet. They were first read on ${full(D.since.igt)}.</p>`; $('leg').innerHTML = ''; return }
    const days = D.days.map(([l, yt, tt, part]) => ({ l, yt, tt, part })).slice(-n); bars($('chart'), days, use);
    note.push('Each day is worked out from the checks closest to midnight, so it can be off by a little.'); if (S.app === 'all') note.push('Instagram has no daily counts yet.');
  } else {
    const x0 = Math.max(D.since.t, end - span), ser = apps.map(a => { const l = D.line[a]; let i = l.findIndex(p => p[0] >= x0); if (i < 0) i = l.length - 1; const pts = l.slice(i); if (i > 0 && pts[0][0] > x0) { const p = l[i - 1], q = l[i]; pts.unshift([x0, p[1] + (q[1] - p[1]) * (x0 - p[0]) / (q[0] - p[0])]) } return { a, pts } });
    const hoursTicks = () => { const o = [], s = $('chart').clientWidth < 500 ? 6 : 3; for (let t = Math.ceil(x0 / 3600) * 3600; t <= end; t += 3600) if (+when(t, { hour: 'numeric', hourCycle: 'h23' }) % s === 0) o.push([t, when(t, { hour: 'numeric' })]); return o };
    lines($('chart'), ser, { x0, x1: end, ticks: end - x0 < 1.6 * 864e2 ? hoursTicks() : midnights(x0, end), ft: full });
    if (apps.includes('ig')) note.push(`Instagram starts ${full(D.since.igt)}, when its views were first read.`);
  }
  $('leg').innerHTML = (S.what === 'day' ? apps.filter(a => a !== 'ig') : apps).map(a => `<span class="${a}"><i class="k"></i>${LAB[a]}</span>`).join('') + note.map(n => `<span>${n}</span>`).join('');
}

/* ---------- the table ---------- */
function table() {
  const cols = COLS[S.app]; if (!cols.some(c => c.k === S.sort)) { S.sort = cols[0].k; S.dir = -1 }
  const c0 = cols.find(c => c.k === S.sort), q = S.q.toLowerCase(), list = V.filter(v => (S.app === 'all' || raw(v, S.app, 'views') != null) && v.name.toLowerCase().includes(q));
  list.sort((a, b) => { const x = val(c0, a)[0], y = val(c0, b)[0]; return x == null ? y == null ? 0 : 1 : y == null ? -1 : (x - y) * S.dir || b.at - a.at });
  const cap = 12, cut = !S.allv && !q && list.length > cap + 3, rows = cut ? list.slice(0, cap) : list;
  $('vh').textContent = q ? `${list.length} ${list.length === 1 ? 'video' : 'videos'} found` : `All ${list.length} videos`;
  $('t').innerHTML = `<thead><tr><th scope="col"><span class="vn">Video</span></th>${cols.map(c => `<th scope="col"${c.k === S.sort ? ` aria-sort="${S.dir < 0 ? 'descending' : 'ascending'}"` : ''}><button data-s="${c.k}" title="${esc(c.t || 'Sort by ' + c.l.toLowerCase())}">${c.l}${c.k === S.sort ? S.dir < 0 ? ' ↓' : ' ↑' : ''}</button></th>`).join('')}</tr></thead><tbody>${rows.map(v => `<tr class="r${S.open === v.id ? ' open' : ''}" data-v="${v.id}"><td><button class="v" aria-expanded="${S.open === v.id}">${pic(v)}<span>${esc(name(v))}</span></button></td>${cols.map(c => { const [x, part] = val(c, v); return `<td${c.main ? ' class="main"' : ''}>${x == null ? NONE : c.f(x) + (part ? '<span class="mid" title="At least this many">+</span>' : '')}</td>` }).join('')}</tr>${S.open === v.id ? `<tr><td class="box" colspan="${cols.length + 1}"><div class="in" id="in"></div></td></tr>` : ''}`).join('') || `<tr><td colspan="${cols.length + 1}" class="mid" style="padding:24px 20px">No video has that in its name.</td></tr>`}</tbody>`;
  $('more').hidden = !!q || list.length <= cap + 3; $('more').textContent = cut ? `Show all ${list.length} videos` : 'Show fewer'; edge();
  $('tn').innerHTML = `Tap a video to see how it grew. A dash means the number isn't known, not zero. ${S.app === 'all' ? 'A + means at least that many: YouTube rounds some counts down, and some apps\' likes and shares haven\'t been read yet. Stayed is YouTube only, finished is TikTok only. ' : ''}${D.day.ig == null && S.app !== 'yt' && S.app !== 'tt' ? 'Last 24 h leaves out Instagram until it has a full day of counts. ' : ''}${S.app === 'ig' ? "Instagram's watch time and skip rate only show in its phone app. " : ''}`;
  if (S.open && $('in')) detail(V.find(v => v.id === S.open));
}
function detail(v) {
  $('tw').style.setProperty('--tw', $('tw').clientWidth + 'px');
  const link = { yt: `https://www.youtube.com/shorts/${v.id}`, tt: v.tt && `https://www.tiktok.com/@nerfchess/video/${v.tt.id}`, ig: v.ig && `https://www.instagram.com/reel/${v.ig.id}/` };
  const bit = (n, s, p) => n == null ? '' : `${n0(n)} ${n === 1 ? s : p}`;
  $('in').innerHTML = `<div><b>Views since it went up</b><div class="plot"></div><div class="legend"></div></div><dl>${APPS.map(([a, l]) => { const n = raw(v, a, 'views'), g = k => raw(v, a, k); if (n == null) return `<div class="${a}"><dt><span><i class="k"></i>${l}</span><span class="mid">Not found there</span></dt></div>`;
    const s = [g('gain') != null && g('gain') > 0 ? `+${n0(g('gain'))} in 24 h` : '', bit(g('likes'), 'like', 'likes'), bit(g('comments'), 'comment', 'comments'), bit(g('shares'), 'share', 'shares'), bit(g('saves'), 'save', 'saves'), g('hours') ? hrs(g('hours')) + ' watched' : '', g('stayed') != null ? pct(g('stayed')) + ' stayed' : '', g('full') != null ? pct(g('full')) + ' finished' : '', g('avgsec') != null ? sec(g('avgsec')) + ' average watch' : '', a === 'ig' && v.ig.viewers ? `${n0(v.ig.viewers)} people, ${per(v).toFixed(1)} views each` : ''].filter(Boolean).join(', ');
    return `<div class="${a}"><dt><a href="${link[a]}" target="_blank" rel="noopener"><i class="k"></i>${l}</a><span>${n0(n)}${low(v, a) ? '+' : ''}</span></dt><dd>${s || 'Nothing else read yet'}</dd></div>` }).join('')}</dl>`;
  const old = v.at < D.since.t - 3600, end = Math.max(F.ts.yt, F.ts.tt), box = $('in').querySelector('.plot'), leg = $('in').querySelector('.legend');
  const ser = APPS.filter(([a]) => v.h[a]?.length).map(([a]) => ({ a, pts: [...(old || (a === 'ig' && v.h.ig[0][0] - v.at > 7200) ? [] : [[v.at, 0]]), ...v.h[a].filter(p => p[0] > v.at)] })).filter(s => s.pts.length);
  if (!ser.length) return; if (old) $('in').querySelector('b').textContent = `Views since ${when(D.since.t, { month: 'short', day: 'numeric' })}, when counting started`;
  const x0 = old ? D.since.t : v.at, long = end - x0 > 1.6 * 864e2, t = []; if (!long) { const st = end - x0 > 12 * 3600 ? 6 : end - x0 > 5 * 3600 ? 2 : 1; for (let h = 0; h * 3600 <= end - x0; h += st) t.push([x0 + h * 3600, h ? h + ' h' : 'posted']) }
  lines(box, ser, { x0, x1: end, ticks: long ? midnights(x0, end) : t, ft: full }); leg.innerHTML = ser.map(({ a }) => `<span class="${a}"><i class="k"></i>${LAB[a]}</span>`).join('') + (ser.some(s => s.a === 'ig') ? `<span>Instagram was first read ${full(v.h.ig[0][0])}.</span>` : '');
}
$('t').onclick = e => {
  const s = e.target.closest('[data-s]'); if (s) { const k = s.dataset.s; if (S.sort === k) S.dir = -S.dir; else { S.sort = k; S.dir = -1 } table(); $('t').querySelector(`th[aria-sort] button`)?.focus({ preventScroll: true }); return }
  if (e.target.closest('a')) return; const r = e.target.closest('tr.r'); if (r) { S.open = S.open === r.dataset.v ? null : r.dataset.v; table(); $('t').querySelector(`[data-v="${r.dataset.v}"] button`).focus({ preventScroll: true }) }
};
$('more').onclick = () => { S.allv = !S.allv; if (!S.allv) S.open = null; table(); if (!S.allv) $('vids').scrollIntoView({ block: 'start' }) };
// fade the right edge while there are more columns to scroll to
function edge() { for (const e of [$('tw')]) e.classList.toggle('more', e.scrollWidth - e.clientWidth - e.scrollLeft > 4 && !S.open) }
$('tw').addEventListener('scroll', edge, { passive: true });
$('find').oninput = e => { S.q = e.target.value.trim(); table() };
function jump(id) { S.app = 'all'; S.q = ''; $('find').value = ''; S.open = id; S.allv = true; controls(); chart(); table(); $('t').querySelector(`[data-v="${id}"]`).scrollIntoView({ block: 'start' }) }

/* ---------- the rest ---------- */
function controls() {
  seg('what', [['total', 'Total'], ['day', 'New each day']], 'what', chart);
  seg('range', [['d1', '24 h'], ['d3', '3 days'], ...(F.ts.yt - D.since.t > 7 * 864e2 ? [['d7', '7 days']] : []), ['all', 'All']], 'range', chart);
  seg('app', [['all', 'All apps'], ...APPS], 'app', () => { chart(); table() });
  seg('whoapp', APPS, 'who', who);
}
function page() {
  const day = Object.values(D.day).filter(x => x != null).reduce((s, x) => s + x, 0), igIn = D.day.ig != null, both = igIn ? 'All three apps' : 'YouTube and TikTok', d0 = when(D.since.t, { month: 'short', day: 'numeric' });
  const wk = D.week, wkn = wk ? Object.values(wk).reduce((s, x) => s + x, 0) : D.since.yt + D.since.tt, fans = D.fans.yt + D.fans.ig + D.fans.tt, f0 = D.fans0.yt + D.fans0.ig + D.fans0.tt, P = D.app, hours = P.yt.hours + P.tt.hours;
  fresh(); kept(); who();
  $('kpi').innerHTML = [['Total views', n0(F.total), `on ${V.length} videos`, `<ul>${APPS.map(([a, l]) => `<li class="${a}"><i class="k"></i>${l}<b>${n0(F[a + 'sum'])}</b></li>`).join('')}</ul>`], ['Last 24 hours', '+' + n0(day), both], [wk ? 'Last 7 days' : 'Since ' + d0, '+' + n0(wkn), wk && wk.ig != null ? 'All three apps' : 'YouTube and TikTok'], ['Followers', n0(fans), `+${fans - f0} since ${d0}`], ['Watch time', n0(hours) + ' h', 'YouTube and TikTok']].map(([a, b, c, d = '']) => `<div><p><span>${a}</span><strong>${b}</strong><span>${c}</span></p>${d}</div>`).join('');
  $('up').innerHTML = `<h2>Up the most in 24 hours</h2><p class="mid" style="font-size:14px">${both}</p><ol>${V.map(v => [v, sum(v, 'gain')[0]]).filter(z => z[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([v, n]) => `<li><button data-j="${v.id}">${pic(v)}<span>${esc(name(v))}</span><b>+${n0(n)}</b></button></li>`).join('')}</ol>`;
  $('up').onclick = e => { const b = e.target.closest('[data-j]'); if (b) jump(b.dataset.j) };
  $('tips').innerHTML = F.teach.filter(t => t.main).sort((a, b) => a.main - b.main).map(t => `<li><h3>${esc(t.title)}</h3><p>${esc(t.text)}${t.kind === 'early' ? ' (Early sign, needs more videos.)' : ''}</p></li>`).join('');
  $('foot').innerHTML = `All times are Toronto time. YouTube and TikTok views are counted every hour, day and night. Instagram only opens to the signed-in account, so it updates while that account is open. YouTube gives exact counts for its 15 newest videos and rounded ones for the rest, so their small gains can't be seen. Watch time, stayed, finished and some likes and comments come from the accounts' own stats, last read ${D.ownread.yt}, and YouTube's can run a day or two behind. Watch time covers ${P.yt.of} of ${F.nyt} YouTube videos so far. <a href="https://nerfchess.com">nerfchess.com</a>`;
  controls(); chart(); table(); apps();
}
// one row per app on a wide screen, one column per app on a narrow one, so nothing is ever cut off
function apps() {
  const P = D.app, c = (x, f = n0) => x == null ? NONE : f(x), inst = { yt: 'nyt', ig: 'nig', tt: 'ntt' };
  const R = [['Views', a => n0(F[a + 'sum'])], ['Share of views', a => Math.round(100 * F[a + 'sum'] / F.total) + '%'], ['Last 24 h', a => c(D.day[a], plus)], ['Videos', a => F[inst[a]]], ['Followers', a => `${D.fans[a]} <span class="mid">(+${D.fans[a] - D.fans0[a]})</span>`], ['Likes', a => c(P[a].likes)], ['Comments', a => c(P[a].comments)], ['Shares', a => c(P[a].shares)], ['Saves', a => c(P[a].saves)], ['Watch time', a => c(P[a].hours, hrs)], ['Account stats read', a => `<span class="mid">${D.ownread[a]}</span>`]];
  const th = (x, s) => `<th scope="${s}">${x}</th>`, app = ([a, l], s) => `<th scope="${s}" class="${a} ap"><i class="k"></i>${l}</th>`, tall = innerWidth < 1180;
  $('apps').className = 'card' + (tall ? ' tall' : '');
  $('apps').innerHTML = tall ? `<table><thead><tr>${th('App', 'col')}${APPS.map(x => app(x, 'col')).join('')}</tr></thead><tbody>${R.map(([l, f]) => `<tr>${th(l, 'row')}${APPS.map(([a]) => `<td>${f(a)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
    : `<table><thead><tr>${th('App', 'col')}${R.map(r => th(r[0], 'col')).join('')}</tr></thead><tbody>${APPS.map(x => `<tr>${app(x, 'row')}${R.map(r => `<td>${r[1](x[0])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
// how old each app's numbers are, kept current while the page is open
const ago = t => { const m = Math.max(0, Math.round((Date.now() / 1e3 - t) / 60)); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 48 * 60 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago' };
function fresh() { $('when').innerHTML = '<span>Counted</span>' + APPS.map(([a, l]) => `<span class="${a}" title="${full(F.ts[a])}"><i class="k"></i>${l} ${ago(F.ts[a])}</span>`).join('') }
// YouTube: how many people stayed on each December Short
function kept() {
  const l = V.filter(v => v.new && raw(v, 'yt', 'stayed') != null).sort((a, b) => raw(b, 'yt', 'stayed') - raw(a, 'yt', 'stayed'));
  const cap = innerWidth < 700 ? 8 : 18, cut = !S.allk && l.length > cap + 2, some = cut ? l.slice(0, cap) : l;
  $('kept').innerHTML = `<h2>Who stays to watch</h2><p class="mid">YouTube: out of everyone shown a Short, how many didn't swipe past. December videos.</p><ol class="bars">${some.map(v => { const s = raw(v, 'yt', 'stayed'); return `<li><button data-j="${v.id}"><span>${esc(name(v))}</span><i><u style="width:${s}%${s >= 70 ? '' : ';background:var(--dim)'}"></u></i><b>${pct(s)}</b><em>${n0(raw(v, 'yt', 'views'))}${low(v, 'yt') ? '+' : ''}</em></button></li>` }).join('')}</ol><p class="mid">Yellow is 70% or more. The number on the right is YouTube views.</p>${l.length > cap + 2 ? `<button class="btn" id="mk">${cut ? `Show all ${l.length}` : 'Show fewer'}</button>` : ''}`;
  $('kept').onclick = e => { if (e.target.id === 'mk') { S.allk = !S.allk; kept(); $('mk').focus({ preventScroll: true }); return } const b = e.target.closest('[data-j]'); if (b) jump(b.dataset.j) };
}
// who's watching
function who() {
  const A = D.aud, a = S.who, y = A[a], d = t => when(t, { month: 'short', day: 'numeric' });
  const block = (t, rows, one = rows.some(r => r[1] % 1)) => `<div><h3>${t}</h3><ol class="bars">${rows.map(([l, p]) => `<li><div><span>${l}</span><i><u style="width:${p}%"></u></i><b>${one ? p.toFixed(1) : p}%</b></div></li>`).join('')}</ol></div>`;
  const facts = l => `<div><h3>The people</h3><dl>${l.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
  $('aud').className = a === 'ig' ? 'few' : '';
  $('aud').innerHTML = a === 'yt' ? facts([['People, ' + y.span, n0(y.people)], ['New to NerfChess', y.new + '%'], ['Watch time from subscribers', y.subbed + '%'], ['Subscribers', n0(D.fans.yt)]]) + block('Where they find it', y.found) + block('What they watch on', y.device) + block('Age', y.age) + block('Top countries', y.country)
    : a === 'tt' ? facts([['Views, ' + y.span, n0(y.views)], ['Opened the profile', n0(y.profile)], ['New to NerfChess', y.who.new + '%'], ['Followers', n0(D.fans.tt)]]) + block('Where they find it', y.found) + block('Age', y.who.age) + block('Top countries', y.who.country)
    : facts([['People, ' + y.span, n0(y.people)], ['Not followers', y.nonfollow + '%'], ['Liked, commented or shared', n0(y.engaged)], ['Opened the profile', n0(y.profile)], ['Followers', n0(D.fans.ig)]]);
  $('audn').textContent = `Read ${d(y.at)}${y.through ? `, covers up to ${y.through}` : ''}. ${a === 'tt' ? `Age and countries are for ${y.who.video}. ` : a === 'ig' ? "Instagram isn't showing ages or countries for this account yet. " : ''}${a === 'ig' ? '' : `Comments: ${A.comments.text}`}`;
}
const get = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw 0; return r.json() };
async function load() {
  const a = (await Promise.allSettled([get(LIVE), get('data.json')])).filter(r => r.status === 'fulfilled' && r.value?.line).map(r => r.value).sort((x, y) => y.F.ts.yt - x.F.ts.yt)[0];
  if (a && (!D || a.F.ts.yt > F.ts.yt)) { D = a; F = a.F; V = a.videos; page() } else if (!D) $('when').textContent = "The numbers didn't load. Check your internet, then refresh.";
}
load(); setInterval(() => document.hidden || load().then(() => D && fresh()), 60e3 * 5);
let w = innerWidth, to; addEventListener('resize', () => { if (!D || innerWidth === w) return; w = innerWidth; clearTimeout(to); to = setTimeout(() => { chart(); table(); kept(); apps() }, 100) });
