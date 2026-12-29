'use strict';
// The Schedule tab is in schedule.js and schedule.json. If this file is rebuilt elsewhere, keep every line that mentions schedule.
// Newest numbers live on their own branch (updated a few times an hour); the copy beside this page is the fallback.
const LIVE = 'https://raw.githubusercontent.com/idontreallyknow-20/idontreallyknow-20.github.io/nerfchess-stats-data/data.json';
const $ = i => document.getElementById(i), n0 = n => Math.round(n).toLocaleString('en-CA'), NB = '\u00a0';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const APPS = [['yt', 'YouTube'], ['ig', 'Instagram'], ['tt', 'TikTok']], LAB = { ...Object.fromEntries(APPS), keep: 'Still watching', all: 'All apps' };
const when = (t, o) => new Date(t * 1e3).toLocaleString('en-US', { timeZone: 'America/Toronto', ...o });
const full = t => when(t, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }), dayOf = t => when(t, { month: 'short', day: 'numeric' });
const name = v => v.name.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').trim(), plus = n => (n > 0 ? '+' : '') + n0(n), pc = p => (p < 10 || p > 99 && p < 100 ? +p.toFixed(1) : Math.round(p)) + '%';
const dur = s => s >= 36e3 ? n0(s / 3600) + ' h' : s >= 3600 ? (s / 3600).toFixed(1) + ' h' : s >= 60 ? Math.round(s / 60) + ' min' : s > 0 ? Math.round(s) + ' s' : 'Under 3 min';
const secs = s => (s >= 10 || s % 1 === 0 ? Math.round(s) : s.toFixed(1)) + ' s';
const S = { met: 'views', range: 'all', per: 'total', sort: 'new', q: '', all: false, who: 'yt' };
let D, F, V, at0 = 0;

/* ---------- one number from one video on one app. null means nobody has read it, never zero ---------- */
const on = (v, a) => !!v[a] && !(a === 'yt' && v.noyt), box = z => z && typeof z === 'object' ? z.v : z ?? null;
const get = (v, a, k) => {
  if (!on(v, a)) return null; const x = v[a], o = x.own || {};
  if (k === 'gain') return v.g[a];
  if (k === 'watch') return a === 'yt' ? o.hours == null ? x.est ?? null : o.hours * 3600 : a === 'ig' ? x.watch ?? x.est ?? null : o.playsec ?? x.est ?? null;
  if (k === 'people') return a === 'yt' ? v.deep.yt?.people ?? null : a === 'ig' ? x.viewers : v.deep.tt?.people ?? null;
  return box(x[k]) ?? o[k] ?? null;
};
const guess = (v, a) => on(v, a) && v[a].est != null;
const use = a => a === 'all' ? APPS.map(z => z[0]) : [a];
const sum = (v, a, k) => { const l = use(a).map(z => get(v, z, k)).filter(x => x != null); return l.length ? l.reduce((s, x) => s + x, 0) : null };
const til = (v, a) => use(a).some(z => guess(v, z)) ? '~' : '', least = (v, a) => use(a).includes('yt') && v.yt?.min ? '+' : '';
const pic = (v, w, h, lazy = 1) => v.art ? `<img class="th" src="art/${v.id}.webp" alt="" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}>` : `<span class="th" style="width:${w}px;height:${h}px"></span>`;
const href = (v, a = 'all') => `#/video/${v.id}${a === 'all' ? '' : '/' + a}`;

/* ---------- charts ---------- */
const nice = m => { const u = 10 ** Math.floor(Math.log10(m)); return [.1, .2, .25, .5, 1, 2, 5].map(k => k * u).find(k => k >= 1 && m / k <= 4.2) || 5 * u };
const kf = n => n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : n >= 1000 ? +(n / 1000).toFixed(1) + 'k' : n;
const grid = (W, H, L, R, B, mx, st, Y, fy) => { let o = ''; for (let y = 0; y <= mx; y += st) o += `<line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="#35312c"/><text x="${L - 9}" y="${Y(y) + 4}" text-anchor="end">${fy(y)}</text>`; return o };
// series: [{a, pts: [[x, y]], est}]; points before est are an estimate: same solid line, ~ in the tooltip. A dot marks the count on each side of a gap of over 3 hours
const gap = (a, b) => a && b && b[0] - a[0] > 10800 && a[1] !== b[1], gaps = p => p.filter((q, i) => gap(p[i - 1], q) || gap(q, p[i + 1])), GAP = 'Dots mark a gap: nothing was counted between them, so the line is just straight.';
function lines(el, series, { x0, x1, ticks, ft, fy = kf, fv = n0, label, dots = true }) {
  const W = el.clientWidth, H = el.clientHeight, L = 46, R = 12, B = 24, T = 8, top = Math.max(1, ...series.flatMap(s => s.pts.map(p => p[1]))), st = nice(top), mx = Math.max(top * 1.04, st);
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => T + (1 - y / mx) * (H - T - B); let o = grid(W, H, L, R, B, mx, st, Y, fy);
  let last = -99; for (const [x, l] of ticks) { const h = l.length * 3.4, p = Math.max(L - 8 + h, Math.min(W - h, X(x))); if (p - h < last + 8) continue; last = p + h; o += `<text x="${p}" y="${H - 4}" text-anchor="middle">${l}</text>` }
  const d = p => p.map((q, i) => `${i ? 'L' : 'M'}${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join('');
  for (const s of series) { const c = s.c || s.a, P = `fill="none" stroke="var(--${c})" stroke-width="2" stroke-linejoin="round"`;
    o += `<path d="${d(s.pts)}" ${P}/>`; if (dots) for (const p of gaps(s.pts)) o += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="var(--${c})"/>`; const e = s.pts.at(-1); o += `<circle cx="${X(e[0])}" cy="${Y(e[1])}" r="3.5" fill="var(--${c})"/>` }
  el.innerHTML = `<svg role="img" aria-label="${label}">${o}<g class="x"></g></svg><div class="tip"></div>`;
  const tip = el.querySelector('.tip'), g = el.querySelector('.x'), xs = [...new Set(series.flatMap(s => s.pts.map(p => p[0])))].sort((a, b) => a - b);
  const at = (s, x) => { let r = null; for (const p of s.pts) { if (p[0] > x + (x1 - x0) * 1e-6) return r ? r[1] + (p[1] - r[1]) * (x - r[0]) / (p[0] - r[0]) : null; r = p } return r[1] };
  el.onpointermove = el.onpointerdown = e => { const px = e.clientX - el.getBoundingClientRect().left, x = xs.reduce((b, c) => Math.abs(X(c) - px) < Math.abs(X(b) - px) ? c : b, xs[0]), vs = series.map(s => [s.a, at(s, x), s.est && x < s.est]).filter(z => z[1] != null);
    g.innerHTML = `<line x1="${X(x)}" x2="${X(x)}" y1="${T}" y2="${H - B}" stroke="#7d766c"/>` + vs.map(([a, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="var(--${a === 'keep' ? series[0].c : a})" stroke="#1e1c1a" stroke-width="2"/>`).join('');
    tip.innerHTML = `<b>${ft(x)}</b>` + vs.map(([a, y, q]) => `<p class="${a}"><span>${a === 'keep' ? '' : '<i class="k"></i>'}${LAB[a]}</span><span>${q ? '~' : ''}${fv(y)}</span></p>`).join('');
    tip.style.display = 'block'; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, X(x) + (X(x) > W / 2 ? -tip.offsetWidth - 14 : 14))) + 'px'; tip.style.top = '10px' };
  el.onpointerleave = () => { tip.style.display = 'none'; g.innerHTML = '' };
}
function columns(el, days, apps) {
  const W = el.clientWidth, H = el.clientHeight, L = 46, R = 12, B = 24, T = 20, tot = d => apps.reduce((s, a) => s + d[a], 0), top = Math.max(1, ...days.map(tot)), st = nice(top), mx = Math.max(top * 1.04, st), w = (W - L - R) / days.length, bw = Math.min(64, w * .6), Y = y => T + (1 - y / mx) * (H - T - B); let o = grid(W, H, L, R, B, mx, st, Y, kf);
  const every = Math.ceil(days.length / ((W - 50) / 50));
  days.forEach((d, i) => { const x = L + w * i + (w - bw) / 2; let b = 0; for (const a of apps) { if (!d[a]) continue; const y = Y(b + d[a]), h = Y(b) - y; o += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(1, h - (b ? 2 : 0))}" fill="var(--${a})"/>`; b += d[a] }
    if (w > 46) o += `<text x="${x + bw / 2}" y="${Y(b) - 6}" text-anchor="middle" style="fill:var(--ink)">${n0(b)}</text>`; if (i % every === 0) o += `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle">${d.l}</text>` });
  el.innerHTML = `<svg role="img" aria-label="New views each day">${o}</svg><div class="tip"></div>`; const tip = el.querySelector('.tip');
  el.onpointermove = el.onpointerdown = e => { const i = Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - el.getBoundingClientRect().left - L) / w))), d = days[i], x = L + w * i + w / 2; tip.innerHTML = `<b>${d.l}${d.part ? ', so far' : ''}</b>` + apps.map(a => `<p class="${a}"><span><i class="k"></i>${LAB[a]}</span><span>${n0(d[a])}</span></p>`).join(''); tip.style.display = 'block'; tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x + (x > W / 2 ? -tip.offsetWidth - bw / 2 - 8 : bw / 2 + 8))) + 'px'; tip.style.top = '26px' };
  el.onpointerleave = () => tip.style.display = 'none';
}
const hourOf = t => +when(t, { hour: 'numeric', hourCycle: 'h23' });
function ticks(x0, x1, w) { const o = [], span = x1 - x0; if (span < 1.6 * 864e2) { const s = span < 3 * 3600 ? 1 : span < 12 * 3600 ? 2 : w < 500 ? 6 : 3; for (let t = Math.ceil(x0 / 3600) * 3600; t <= x1; t += 3600) if (hourOf(t) % s === 0) o.push([t, when(t, { hour: 'numeric' })]); return o }
  for (let t = Math.ceil(x0 / 3600) * 3600; t <= x1; t += 3600) if (hourOf(t) === 0) o.push([t, dayOf(t)]); const c = Math.ceil(o.length / 8); return o.filter((_, i) => i % c === 0) }
const clip = (l, x0) => { let i = l.findIndex(p => p[0] >= x0); if (i < 0) i = l.length - 1; const p = l.slice(i); if (i > 0 && p[0][0] > x0) { const a = l[i - 1], b = l[i]; p.unshift([x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])]) } return p };
const legend = (apps, notes = []) => `<div class="legend">${apps.length > 1 ? apps.map(a => `<span class="${a}"><i class="k"></i>${LAB[a]}</span>`).join('') : ''}${notes.map(n => `<span>${n}</span>`).join('')}</div>`;
const pick = (id, list, key) => `<div class="pick" id="${id}">${list.map(([k, l]) => `<button data-k="${k}" aria-pressed="${S[key] === k}">${l}</button>`).join('')}</div>`;
const wire = (id, key, then) => { const el = $(id); if (el) el.onclick = e => { const b = e.target.closest('button'); if (!b) return; S[key] = b.dataset.k; el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); then() } };
const barlist = (l, cls = '', max = 100, f = pc) => `<ul class="bars ${cls}">${l.map(([n, x, link]) => `<li><span>${link ? `<a href="${link}">${esc(n)}</a>` : esc(n)}</span><i><u style="width:${Math.min(100, 100 * x / max)}%"></u></i><b>${f(x)}</b></li>`).join('')}</ul>`;
const tabs = (cur, link) => `<nav class="tabs" aria-label="${link('schedule') === '#/schedule' ? 'Pages' : 'App'}">${[['all', 'All apps'], ...APPS, ...(link('schedule') === '#/schedule' ? [['schedule', 'Schedule']] : [])].filter(([a]) => a === 'all' || link(a)).map(([a, l]) => `<a href="${link(a)}" data-swap${a === cur ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;

/* ---------- the overview ---------- */
const FANS = () => D.fans;
function overview(a) {
  const apps = use(a), has = V.filter(v => apps.some(z => on(v, z))), total = k => has.reduce((s, v) => s + (sum(v, a, k) || 0), 0), day = apps.reduce((s, z) => s + D.day[z], 0), fans = apps.reduce((s, z) => s + D.fans[z], 0), fans0 = apps.reduce((s, z) => s + D.fans0[z], 0);
  const est = has.some(v => til(v, a)) ? '~' : '', up = has.map(v => [v, sum(v, a, 'gain') || 0]).sort((x, y) => y[1] - x[1]).slice(0, 5).filter(z => z[1] > 0), M = [['views', 'Views', n0(total('views'))], ['watch', 'Watch time', est + dur(total('watch'))], ['fans', a === 'yt' ? 'Subscribers' : 'Followers', n0(fans)], ['likes', 'Likes', n0(total('likes'))]];
  $('m').innerHTML = tabs(a, z => z === 'all' ? '#/' : '#/' + z) + `<h1>NerfChess got ${n0(day)} views ${a === 'all' ? '' : `on ${LAB[a]} `}in the last 24 hours</h1>
<div class="cols"><div class="big"><div class="met" id="met">${M.map(([k, l, n]) => `<button data-k="${k}" aria-pressed="${S.met === k}"><span>${l}</span><b>${n}</b></button>`).join('')}</div><div class="body" id="cb"></div></div>
<aside class="side"><h2>Last 24 hours</h2><p class="mid sm">The videos that got the most views.${apps.includes('ig') && D.dayest ? ` Instagram's July videos count from ${full(D.since.igt)}, our first look.` : ''}</p><ol>${up.map(([v, n]) => `<li><a href="${href(v, a)}">${pic(v, 42, 74)}<span>${esc(name(v))}</span><b>${plus(n)}</b></a></li>`).join('') || '<li class="mid">Nothing moved.</li>'}</ol></aside></div>
<section class="s"><div class="bar"><h2>Videos</h2><div class="f"><input id="q" type="search" placeholder="Find a video" aria-label="Find a video" value="${esc(S.q)}"><select id="sort" aria-label="Sort">${[['new', 'Newest'], ['views', 'Most views'], ['gain', 'Most in 24 hours'], ['watch', 'Most watch time'], ['likes', 'Most likes']].map(([k, l]) => `<option value="${k}"${S.sort === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>
<div class="row hd"><span>Video</span><span>Views</span><span>Last 24 h</span><span>Watch time</span><span>${{ all: 'Stayed on YT', yt: 'Stayed', ig: 'Avg per person', tt: 'Finished' }[a]}</span><span>Likes</span></div><div id="list"></div></section>
<section class="s half"><div><h2>What the numbers say</h2><ul class="say">${F.teach.filter(t => t.main).sort((x, y) => x.main - y.main).slice(0, 5).map(t => `<li><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></li>`).join('')}</ul></div><div id="who"></div></section>`;
  wire('met', 'met', () => chart(a)); chart(a); list(a, has); who(a);
  $('q').oninput = e => { S.q = e.target.value; list(a, has) }; $('sort').onchange = e => { S.sort = e.target.value; list(a, has) };
}
function chart(a) {
  const apps = use(a), end = Math.max(F.ts.yt, F.ts.tt, F.ts.ig), x0 = Math.max(D.since.t, end - { d1: 864e2, d3: 3 * 864e2, all: 1e12 }[S.range]), R = [['d1', '24 hours'], ['d3', '3 days'], ['all', 'Since ' + dayOf(D.since.t)]], el = $('cb');
  if (S.met === 'views') {
    const d = S.per === 'day'; el.innerHTML = `<div class="bar">${pick('per', [['total', 'Total'], ['day', 'Per day']], 'per')}${d ? '' : pick('rng', R, 'range')}</div><div class="plot" id="p"></div>` + legend(apps, d ? ['Days are split at midnight, worked out from the closest checks.' + (apps.includes('ig') ? ` Instagram before ${full(D.igreal)} is an estimate from its own graph.` : '')] : [...(apps.includes('ig') && x0 < D.igreal ? [`Instagram before ${full(D.igreal)} is estimated from its own graph.`] : [])]);
    if (d) columns($('p'), D.days.map(([l, yt, tt, ig, part]) => ({ l, yt, tt, ig, part })), apps); else lines($('p'), apps.map(z => ({ a: z, pts: clip(D.line[z], x0), est: z === 'ig' ? D.igreal : 0 })), { x0, x1: end, ticks: ticks(x0, end, $('p').clientWidth), ft: full, label: 'Total views over time', dots: false });
    wire('per', 'per', () => chart(a)); wire('rng', 'range', () => chart(a));
  } else if (S.met === 'fans') {
    el.innerHTML = `<div class="bar"><p class="mid sm">${apps.map(z => `${LAB[z]} ${D.fans[z]}, was ${D.fans0[z]}`).join(' · ')} on ${dayOf(D.since.t)}</p></div><div class="plot" id="p"></div>` + legend(apps);
    const s0 = D.since.t; lines($('p'), apps.map(z => { const l = []; for (const p of D.fol[z]) { if (l.length) l.push([p[0] - 1, l.at(-1)[1]]); l.push(p) } if (l.at(-1)[0] < end) l.push([end, l.at(-1)[1]]); if (l[0][0] > s0) l.unshift([s0, l[0][1]]); return { a: z, pts: l } }), { x0: s0, x1: end, ticks: ticks(s0, end, $('p').clientWidth), ft: full, label: 'Followers over time' });
  } else {
    const w = S.met === 'watch', l = V.map(v => [name(v), sum(v, a, S.met) || 0, href(v, a), v]).filter(z => z[1] > 0).sort((p, q) => q[1] - p[1]).slice(0, 8);
    el.innerHTML = `<p class="mid sm" style="padding:6px 0 2px">${w ? 'Where the watch time came from.' + (V.some(v => til(v, a)) ? ' ~ means estimated from the views, because the app hasn\'t given it yet.' : '') : 'Where the likes came from.'}</p>` + barlist(l, 'wide', l[0]?.[1] || 1, x => w ? dur(x) : n0(x));
    if (w) el.querySelectorAll('.bars b').forEach((b, i) => { if (til(l[i][3], a)) b.prepend('~') });
  }
}
const side = (v, a) => a === 'ig' ? [get(v, 'ig', 'avgsec'), secs, 'Not read yet'] : a === 'tt' ? [get(v, 'tt', 'full'), pc, 'Not read yet'] : [get(v, 'yt', 'stayed'), pc, on(v, 'yt') ? 'Not read yet' : 'Not on YouTube'];
function list(a, has) {
  const q = S.q.trim().toLowerCase(), key = v => S.sort === 'new' ? v.at : sum(v, a, S.sort) ?? -1, l = has.filter(v => v.name.toLowerCase().includes(q)).sort((x, y) => key(y) - key(x) || y.at - x.at), cap = 10, cut = !S.all && !q && l.length > cap + 2, mx = Math.max(...has.map(v => sum(v, a, 'views')));
  $('list').innerHTML = (cut ? l.slice(0, cap) : l).map(v => { const g = sum(v, a, 'gain'), w = sum(v, a, 'watch'), [s, f, no] = side(v, a), n = sum(v, a, 'views'), lb = { all: 'Stayed on YT', yt: 'Stayed', ig: 'Avg per person', tt: 'Finished' }[a];
    return `<a class="row vid" href="${href(v, a)}"><span class="a">${pic(v, 54, 96)}<span><span class="t">${esc(name(v))}</span><span class="mid sm">${v.posted}${v.secs ? ` · ${v.secs} s` : ''}${use(a).some(z => on(v, z)) && use(a).every(z => !live(v, z)) ? ' · Taken down' : ''}</span></span></span><span class="vw"><span class="n">${n0(n)}${least(v, a)}</span><span class="split" style="width:${Math.max(3, 100 * n / mx)}%">${use(a).filter(z => get(v, z, 'views')).map(z => `<i class="${z}" style="flex:${get(v, z, 'views')}"></i>`).join('')}</span></span><span class="st"><span><span class="lb">Last 24 h</span>${g == null ? '<span class="mid sm">Too small to see</span>' : g ? plus(g) : 'None'}</span><span><span class="lb">Watch time</span>${w == null ? '<span class="mid sm">Not read yet</span>' : til(v, a) + dur(w)}</span><span><span class="lb">${lb}</span>${s == null ? `<span class="mid sm">${no}</span>` : f(s)}</span><span class="lk"><span class="lb">Likes</span>${n0(sum(v, a, 'likes') ?? 0)}</span></span></a>` }).join('') || '<p class="mid" style="padding:20px 0">No video has that in its name.</p>';
  if (cut) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = `Show all ${l.length} videos`; b.onclick = () => { S.all = true; list(a, has) }; $('list').append(b) }
}
function who(a) {
  const k = a === 'all' ? S.who : a, A = D.aud[k], w = k === 'tt' ? A.who : A; let o = '';
  if (k === 'ig') { // every reel's own age split, weighted by how many people saw it
    const l = V.filter(v => v.ig && v.deep.ig), n = l.reduce((s, v) => s + v.ig.viewers, 0), mix = key => l[0].deep.ig[key].map(([z], i) => [z, l.reduce((s, v) => s + v.deep.ig[key][i][1] * v.ig.viewers, 0) / n]);
    o = `<p class="mid sm">All ${l.length} reels together. ${n0(A.people)} people saw one in 30 days, and ${A.nonfollow}% of them don't follow NerfChess.</p>` + barlist([...mix('age'), ...mix('gender')], 'ig');
  } else o = `<p class="mid sm">${k === 'yt' ? `${n0(A.people)} people in the ${A.span}, ${A.new}% of them new.` : `${n0(w.people)} people on ${w.video}, ${w.new}% of them new.`} Read ${dayOf(A.at)}.</p>` + [['Age', w.age], ['Where', w.country], ['Found it through', A.found]].map(([t, l]) => `<h3 style="margin-top:20px">${t}</h3>${barlist(l, k)}`).join('');
  $('who').innerHTML = `<div class="bar"><h2>Who's watching</h2>${a === 'all' ? pick('wp', APPS, 'who') : ''}</div>` + o; wire('wp', 'who', () => who(a));
}

/* ---------- one video ---------- */
const ord = n => n + ([, 'st', 'nd', 'rd'][n % 100 >> 3 ^ 1 && n % 10] || 'th');
const out = (v, a) => a === 'yt' ? `https://www.youtube.com/shorts/${v.id}` : a === 'tt' ? `https://www.tiktok.com/@nerfchess/video/${v.tt.id}` : `https://www.instagram.com/reel/${v.ig.id}/`;
const live = (v, a) => on(v, a) && !v[a].gone, offs = v => APPS.filter(([z]) => on(v, z) && v[z].gone), both = l => l.length > 2 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l.join(' and ');
const WAIT = 'Not read yet. It fills in here when it is.';
function video(v, a) {
  const apps = use(a).filter(z => on(v, z)), n = sum(v, a, 'views'), pool = V.filter(x => sum(x, a, 'views') != null), rank = pool.filter(x => sum(x, a, 'views') > n).length + 1, w = sum(v, a, 'watch'), g = sum(v, a, 'gain'), fol = sum(v, a, 'subs');
  const M = [['Views', n0(n) + least(v, a)], ['Last 24 hours', g == null ? 'Too small' : g ? plus(g) : 'None'], ['Watch time', w == null ? 'Not yet' : til(v, a) + dur(w)], a === 'all' ? ['Likes', n0(sum(v, a, 'likes') ?? 0)] : ['Average watch', get(v, a, 'avgsec') == null ? 'Not yet' : secs(get(v, a, 'avgsec'))]];
  const place = pool.length > 1 ? `${rank === 1 ? 'The most watched' : ord(rank) + ' most watched'} of ${pool.length}${a === 'all' ? '' : ' on ' + LAB[a]}.` : '';
  $('m').innerHTML = `<p style="margin-top:22px"><a href="#/" id="back">← All videos</a></p><div class="vh">${pic(v, 96, 170, 0)}<div><h1>${esc(name(v))}</h1><p class="mid">Posted ${v.posted}${v.secs ? `, ${v.secs} seconds long` : ''}. ${place}</p><div class="go">${APPS.filter(([z]) => live(v, z)).map(([z, l]) => `<a class="${z}" href="${out(v, z)}" target="_blank" rel="noopener"><i class="k"></i>Open on ${l}</a>`).join('')}</div>${offs(v).length ? `<p class="mid sm" style="margin-top:12px">Taken down on ${both(offs(v).map(z => z[1]))}. Its views stay at the last count.</p>` : ''}</div></div>
${tabs(a, z => z === 'all' ? href(v) : on(v, z) ? href(v, z) : '')}<div class="big"><div class="met">${M.map(([l, x]) => `<div><span>${l}</span><b>${x}</b></div>`).join('')}</div><div class="body"><h3>Views since it went up</h3><div class="plot" id="p"></div><div id="pl"></div></div></div>${a === 'all' ? every(v) : { yt: ytube, ig: insta, tt: tik }[a](v)}`;
  $('back').onclick = e => { if (at0) { e.preventDefault(); history.back() } };
  grow(v, apps); if (a === 'yt' || a === 'tt') keep(v, a);
}
function grow(v, apps) {
  const old = v.at < D.since.t - 3600, end = Math.max(...apps.map(z => F.ts[z])), ser = apps.map(z => { let p = v.h[z] || []; p = old || !p.length || p[0][1] === 0 ? p : [[Math.min(v.at, p[0][0]), 0], ...p]; if (p.length && p.at(-1)[0] < F.ts[z]) p = [...p, [F.ts[z], p.at(-1)[1]]]; return { a: z, pts: p, est: z === 'ig' && v.h.ig?.[0][0] < v.igreal ? v.igreal : 0 } }).filter(s => s.pts.length);
  const x0 = Math.min(...ser.map(s => s.pts[0][0])); lines($('p'), ser, { x0, x1: end, ticks: ticks(x0, end, $('p').clientWidth), ft: full, label: 'Views since it went up' });
  const note = []; if (old) note.push(`Counted since ${dayOf(D.since.t)}. The apps don't show how July's views came in.`); if (ser.some(s => s.est)) note.push(`Instagram before ${full(v.igreal)} is estimated from its own graph.`); if (ser.some(s => gaps(s.pts).length)) note.push(GAP); $('pl').innerHTML = legend(apps, note);
}
const no = t => `<span class="no">${t}</span>`;
function every(v) {
  const A = APPS.filter(([z]) => on(v, z)).map(z => z[0]), fresh = F.ts.yt - v.at < 864e2 * 2, c = (z, k, f = n0, why = 'Not read yet') => { const x = get(v, z, k); return x == null ? no(why) : f(x) };
  const R = [['Views', z => c(z, 'views') + (z === 'yt' ? least(v, 'yt') : '')], ['Last 24 hours', z => c(z, 'gain', x => x ? plus(x) : 'None', 'Too small to see, the app rounds this count')], ['Watch time', z => (guess(v, z) ? '~' : '') + c(z, 'watch', dur)], ['Average watch', z => c(z, 'avgsec', secs) + (z === 'ig' && get(v, z, 'avgsec') != null ? no('per person, replays included') : '')],
    ['Kept watching', z => z === 'yt' ? c(z, 'stayed', x => pc(x) + no("didn't swipe away")) : z === 'tt' ? c(z, 'full', x => pc(x) + no('watched to the end')) : no('Only in its phone app')], ['Different people', z => c(z, 'people', n0, z === 'tt' ? (v.deep?.tt?.odd ? "TikTok's number doesn't add up" : "TikTok hasn't said yet") : z === 'yt' && young(v) ? 'Takes YouTube about 2 days' : 'Not read yet')], ['Likes', z => c(z, 'likes')], ['Comments', z => c(z, 'comments')], ['Shares', z => c(z, 'shares')], ['Saves', z => z === 'yt' ? no("YouTube doesn't say") : c(z, 'saves')], ['New followers', z => c(z, 'subs')]];
  return `<section class="s"><h2>App by app</h2><table class="stk"><thead><tr><th scope="col"><span class="mid" style="font-weight:400">What</span></th>${A.map(z => `<th scope="col" class="${z}"><i class="k"></i>${LAB[z]}</th>`).join('')}</tr></thead><tbody>${R.map(([l, f]) => `<tr><th scope="row">${l}</th>${A.map(z => `<td>${f(z)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="mid sm" style="margin-top:14px">Pick an app above for its own page: who watched, where they came from and how long they stayed.${til(v, 'all') ? ' ~ means estimated from the views.' : ''}</p></section>`;
}
const facts = l => `<section class="s"><h2>Everything else</h2><table><tbody>${l.map(([k, x]) => `<tr><th scope="row">${k}</th><td>${x == null ? no('Not read yet') : x}</td></tr>`).join('')}</tbody></table></section>`;
const block = (t, l, c, why = WAIT) => `<div><h2>${t}</h2>${l?.length ? barlist(l, c) : `<p class="why">${why}</p>`}</div>`;
const num = (v, a, k) => { const x = get(v, a, k); return x == null ? null : n0(x) };
function split(p, a, b) { return p == null ? `<p class="why">${WAIT}</p>` : `<div class="stay"><i style="flex:${p}"></i><i style="flex:${100 - p}"></i></div><div class="pair"><div><b>${p.toFixed(1)}%</b><span class="mid">${a}</span></div><div><b>${(100 - p).toFixed(1)}%</b><span class="mid">${b}</span></div></div>` }
const young = v => F.ts.yt - v.at < 2.5 * 864e2, SLOW = 'YouTube takes about 2 days to work this out for a new video.';
function ytube(v) {
  const d = v.deep.yt || {}, p = get(v, 'yt', 'avgpct');
  return `<section class="s half"><div><h2>How long people stayed</h2>${d.keep ? `<p class="mid sm">${p ? `On average they watched ${Math.round(p)}% of it. ` : ''}Over 100% means it was on its second loop or more.</p><div class="plot" id="kp" style="height:236px"></div>` : `<p class="why">${young(v) ? SLOW : WAIT}</p>`}</div><div><h2>Stopped or swiped past</h2>${split(get(v, 'yt', 'stayed'), 'stayed to watch', 'swiped away')}</div>
${block('How viewers found it', d.found, 'yt')}${block('What they watched on', d.device, 'yt')}${block('Where they live', d.country, 'yt', young(v) ? SLOW : WAIT)}${block('New or coming back', d.back, 'yt', young(v) ? SLOW : WAIT)}</section>` + facts([['Counted as really watching', num(v, 'yt', 'engaged')], ['Different people', num(v, 'yt', 'people')], ['Likes', num(v, 'yt', 'likes')], ['Comments', num(v, 'yt', 'comments')], ['Shares', num(v, 'yt', 'shares')], ['New subscribers', num(v, 'yt', 'subs')], ['Watch time from subscribers', d.subbed == null ? null : pc(d.subbed)]]);
}
function keep(v, a) { const k = v.deep[a]?.keep; if (!k) return; const L = v.secs || 10, m = k.length - 1, tk = []; for (let s = 0, st = L > 20 ? 5 : L > 10 ? 3 : 2; s <= L; s += st) tk.push([s, `0:${String(s).padStart(2, '0')}`]);
  lines($('kp'), [{ a: 'keep', c: a, pts: k.map((y, i) => [i * L / m, y]) }], { x0: 0, x1: L, ticks: tk, ft: x => `${x.toFixed(1)} s in`, fy: y => y + '%', fv: y => Math.round(y) + '%', label: 'How many people were still watching at each second' }) }
function insta(v) {
  const d = v.deep.ig || {}, x = v.ig, per = x.viewers ? x.views / x.viewers : null;
  return `<section class="s half">${block('Age', d.age, 'ig')}${block('Men and women', d.gender, 'ig')}</section>` + facts([['Different people', num(v, 'ig', 'people')], ['Views per person', per && per.toFixed(1)], ['Likes', num(v, 'ig', 'likes')], ['Likes per 100 people', x.viewers ? (100 * x.likes / x.viewers).toFixed(1) : null], ['Comments', num(v, 'ig', 'comments')], ['Shares', num(v, 'ig', 'shares')], ['Saves', num(v, 'ig', 'saves')], ['New followers', num(v, 'ig', 'subs')], ['Second by second, skips', no('Instagram only shows these in its phone app')], ['Where viewers came from', no("Instagram doesn't say for reels on its website")]]);
}
function tik(v) {
  const d = v.deep.tt || {}, stop = d.stop || D.aud.tt.stop[v.tt.id], few = get(v, 'tt', 'views') < 100, W = few ? 'TikTok needs about 100 views before it shows this.' : WAIT;
  return `<section class="s half"><div><h2>Watched to the end</h2>${split(get(v, 'tt', 'full'), 'finished it', 'left early')}</div>${d.keep ? `<div><h2>How long people stayed</h2><p class="mid sm">${stop ? `Most people who left did it ${+stop.split(':')[1]} second${+stop.split(':')[1] === 1 ? '' : 's'} in.` : 'Out of everyone who started it.'}</p><div class="plot" id="kp" style="height:236px"></div></div>` : `<div><h2>Where people leave</h2><p class="why">${stop ? `Most people who left did it ${+stop.split(':')[1]} second${+stop.split(':')[1] === 1 ? '' : 's'} in.` : W}</p></div>`}${block('How viewers found it', d.found, 'tt', W)}${block('Age', d.age, 'tt', W)}${block('Where they live', d.country, 'tt', W)}${block('Men and women', d.gender, 'tt', W)}</section>` + facts([['Likes', num(v, 'tt', 'likes')], ['Comments', num(v, 'tt', 'comments')], ['Shares', num(v, 'tt', 'shares')], ['Saves', num(v, 'tt', 'saves')], ['New followers', num(v, 'tt', 'subs')], ['New to NerfChess', d.new == null ? no(few ? W : 'Not read yet') : pc(d.new)], ['Different people', num(v, 'tt', 'people') ?? no(d.odd ? "TikTok's number doesn't add up" : "TikTok hasn't said yet")]]);
}

/* ---------- pages: #/ , #/ig , #/video/ID , #/video/ID/ig ---------- */
let page = '', spot = 0;
function go(redraw) {
  const [, a = '', b, c] = location.hash.split('/'), v = a === 'video' && V.find(x => x.id === b), key = v ? 'v' + b : 'home', swap = key === page;
  if (page === 'home' && v) { spot = scrollY; at0 = 1 }
  if (v) { const z = LAB[c] && c !== 'keep' && on(v, c) ? c : 'all'; document.title = name(v) + ' · NerfChess stats'; video(v, z) } else if (a === 'schedule') { document.title = 'Schedule · NerfChess stats'; schedule() } else { document.title = 'NerfChess stats'; overview(LAB[a] && a !== 'keep' && a !== 'all' ? a : 'all') }
  if (!swap && !redraw) scrollTo(0, v ? 0 : spot); page = key;
}
addEventListener('scroll', () => { if (page === 'home' && !location.hash.startsWith('#/video')) spot = scrollY }, { passive: true });
document.addEventListener('click', e => { const l = e.target.closest('a[data-swap]'); if (!l || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.replaceState(null, '', l.getAttribute('href')); const y = scrollY; go(1); scrollTo(0, y) });
addEventListener('hashchange', () => go());
history.scrollRestoration = 'manual';
let rw = innerWidth, rt; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(() => go(1), 120) });

async function load() {
  loadSchedule();
  const j = async u => { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw r.status; return r.json() }, l = (await Promise.allSettled([j(LIVE), j('data.json')])).filter(r => r.status === 'fulfilled' && r.value.igreal).map(r => r.value);
  if (!l.length) { $('when').textContent = "The numbers didn't load. Reload the page to try again."; return }
  const d = l.sort((a, b) => b.F.ts.yt - a.F.ts.yt)[0]; if (D && d.F.ts.yt <= F.ts.yt) return; const first = !D; D = d; F = d.F; V = d.videos;
  $('when').textContent = `Counted ${full(Math.max(F.ts.yt, F.ts.tt))}`;
  $('foot').innerHTML = `<p>YouTube and TikTok views are counted a few times an hour, everything else about once an hour. New Shorts use YouTube Studio's own count when it's ahead of the public one. Last looks: YouTube ${full(F.ts.yt)}, TikTok ${full(F.ts.tt)}, Instagram ${full(F.ts.ig)}. Times are Toronto time. A + means at least that many, because YouTube rounds some counts down. A ~ means estimated.</p>`;
  const y = scrollY; go(first ? 0 : 1); if (!first) scrollTo(0, y);
}
load(); setInterval(() => document.hidden || load(), 12e4); document.addEventListener('visibilitychange', () => document.hidden || load());
