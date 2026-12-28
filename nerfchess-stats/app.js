'use strict';
// Newest numbers live on their own branch (updated hourly); the copy beside this page is the fallback.
const LIVE = 'https://raw.githubusercontent.com/idontreallyknow-20/idontreallyknow-20.github.io/nerfchess-stats-data/data.json';
const $ = i => document.getElementById(i);
const n0 = n => Math.round(n).toLocaleString('en-CA');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const APPS = [['yt', 'YouTube'], ['ig', 'Instagram'], ['tt', 'TikTok']];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const views = (v, a) => (a === 'ig' ? v.ig?.views : v[a]?.views?.v) ?? null;
const name = v => v.name.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').trim();
const pic = v => v.art ? `<img class="pic" src="art/${v.id}.webp" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<span class="pic"></span>';
let D, F, V, byId;

/* ---------- the dots: each one is a fixed number of views ---------- */
const cv = $('cv'), cx = cv.getContext('2d', { alpha: false });
let W, H, R, N, PER, app, vid, T, S, rnd, size = 2, size2 = 2, t0 = 0, prog = -1, raf = 0, dirty = true;
const mouse = { x: 0, y: 0, tx: 0, ty: 0, k: 0, tk: 0 };
const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
function seed(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const GA = Math.PI * (3 - Math.sqrt(5));

function build() {
  W = cv.clientWidth; H = cv.clientHeight; R = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * R; cv.height = H * R;
  const phone = W < 1000, cap = phone ? 5000 : 21000;
  PER = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find(p => F.total / p <= cap) || 10000;
  const list = [...V].sort((a, b) => b.total - a.total), A = [], B = [], cnt = {};
  list.forEach((v, i) => APPS.forEach(([a], k) => { const c = Math.round((views(v, a) || 0) / PER); cnt[i + a] = c; for (let j = 0; j < c; j++) { A.push(k); B.push(i) } }));
  N = A.length; app = Uint8Array.from(A); vid = Uint8Array.from(B);
  const r = seed(7); rnd = Float32Array.from({ length: N }, () => r());
  T = [0, 1, 2].map(() => new Float32Array(N * 2)); S = new Float32Array(N * 2);

  // 1. the total, written out of its own views. Apps run left to right, so the number is also the split.
  const txt = n0(F.total).replace(/\s/g, ','), pad = phone ? 20 : Math.max(20, Math.min(64, W * .045)), top = 60, bot = phone ? 200 : 190;
  const oc = document.createElement('canvas'), Q = 2, o = oc.getContext('2d', { willReadFrequently: true });
  let fs = 400; const font = () => o.font = `700 ${fs}px "Host Grotesk"`;
  o.letterSpacing = '0px'; font(); fs *= (W - pad * 2) / o.measureText(txt).width; fs = Math.min(fs, (H - top - bot) * 1.25);
  oc.width = W * Q; oc.height = H * Q; o.scale(Q, Q); font(); o.textBaseline = 'alphabetic';
  const m = o.measureText(txt), hh = m.actualBoundingBoxAscent, y0 = top + (H - top - bot + hh) / 2;
  o.fillStyle = '#fff'; o.fillText(txt, pad - (m.actualBoundingBoxLeft > 0 ? 0 : -m.actualBoundingBoxLeft), y0);
  const px = o.getImageData(0, 0, W * Q, H * Q).data;
  const on = (x, y) => { const i = ((y * Q | 0) * W * Q + (x * Q | 0)) * 4 + 3; return px[i] > 127 };
  let ink = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 127) ink++;
  let step = Math.sqrt(ink / Q / Q / N), P;
  const grid = s => { const p = []; for (let x = pad - 4 + s / 2; x < W; x += s) for (let y = s / 2; y < H; y += s) if (on(x, y)) p.push([x, y]); return p };
  for (let k = 0; k < 14; k++) { P = grid(step); if (P.length >= N && P.length < N * 1.012) break; step *= Math.sqrt(P.length / (N * 1.005)) }
  while (P.length < N) { step *= .996; P = grid(step) }
  if (P.length > N) { // too many spots: give up the ones on the outline with the fewest neighbours, so no holes show
    const at = new Set(P.map(p => Math.round(p[0] / step) + '|' + Math.round(p[1] / step)));
    const near = P.map((p, i) => { const a = Math.round(p[0] / step), b = Math.round(p[1] / step); let k = 0; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) k += at.has((a + u) + '|' + (b + w)); return [k + rnd[i % N] * .5, i] }).sort((a, b) => a[0] - b[0]);
    const drop = new Set(near.slice(0, P.length - N).map(z => z[1])); P = P.filter((_, i) => !drop.has(i));
  }
  size = Math.max(1, Math.round(step * (phone ? .82 : .74) * R)) / R;
  const byApp = [0, 1, 2].map(k => { const a = []; for (let i = 0; i < N; i++) if (app[i] === k) a.push(i); a.sort((x, y) => rnd[x] - rnd[y]); return a });
  [].concat(...byApp).forEach((i, j) => { T[0][i * 2] = P[j][0]; T[0][i * 2 + 1] = P[j][1] });
  for (let i = 0; i < N; i++) { S[i * 2] = T[0][i * 2] + (rnd[i] - .5) * 40; S[i * 2 + 1] = -20 - rnd[i] * H * .9 }

  // 2. one disc per app
  const discs = byApp.map(a => a.length), capH = $('c1').offsetHeight + 84 + 16;
  let c, spots;
  if (phone) {
    const sum = Math.sqrt(discs[0]) + Math.sqrt(discs[1]) + Math.sqrt(discs[2]);
    c = Math.min((H - capH - 24) / (2 * sum + 0), (W * .5) / (2 * Math.sqrt(discs[0])), 3.4); c = Math.min(c, 3.4);
    let y = capH; spots = discs.map(d => { const r = c * Math.sqrt(d); y += r; const s = [pad + c * Math.sqrt(discs[0]), y, r]; y += r + 12; return s });
  } else {
    const sum = discs.reduce((s, d) => s + Math.sqrt(d), 0), gap = Math.min(110, W * .07);
    c = Math.min((H - capH - 90) / (2 * Math.sqrt(discs[0])), (W - pad * 2 - gap * 2) / (2 * sum), 3.3);
    const full = 2 * c * sum + gap * 2, base = capH + (H - capH - 84) / 2 + c * Math.sqrt(discs[0]); let x = (W - full) / 2;
    spots = discs.map(d => { const r = c * Math.sqrt(d); x += r; const s = [x, base - r, r]; x += r + gap; return s });
  }
  byApp.forEach((a, k) => a.forEach((i, j) => { const q = c * Math.sqrt(j + .5), t = j * GA; T[1][i * 2] = spots[k][0] + q * Math.cos(t); T[1][i * 2 + 1] = spots[k][1] + q * Math.sin(t) }));
  $('tags1').innerHTML = APPS.map(([a, l], k) => { const [x, y, r] = spots[k], pc = Math.round(100 * F[a + 'sum'] / F.total); return phone ? `<div class="tag" style="left:${pad + 2 * c * Math.sqrt(discs[0]) + 24}px;top:${y - 26}px;transform:none;text-align:left"><strong>${n0(F[a + 'sum'])}</strong>${l}, ${pc}%</div>` : `<div class="tag" style="left:${x}px;top:${y + r + 16}px"><strong>${n0(F[a + 'sum'])}</strong>${l}, ${pc}%</div>` }).join('');

  // 3. one disc per video, biggest first
  const num = list.map((_, i) => APPS.reduce((s, [a]) => s + cnt[i + a], 0)), capT = $('c2').offsetHeight + 84 + 12;
  const lab = phone ? 16 : 22, g = phone ? 7 : 16, big = 2, z = phone ? 11 : 17;
  function pack(c) {
    const out = [], rr = i => Math.max(c * Math.sqrt(num[i]), z); let x0 = pad, y1 = capT;
    if (phone) { let x = pad; for (let i = 0; i < big; i++) { out[i] = [x + rr(i), 0]; x += 2 * rr(i) + 22 } const b = capT + 2 * rr(0); for (let i = 0; i < big; i++) out[i][1] = b - rr(i); y1 = b + 50; if (x > W + 22 - pad) return null }
    else { let x = pad; for (let i = 0; i < big; i++) { out[i] = [x + rr(i), 0]; x += 2 * rr(i) + 34 } x0 = x + 26 }
    let i = big, y = y1; const x1 = W - pad; if (x1 - x0 < (phone ? 200 : 260)) return null;
    while (i < num.length) { let x = x0, j = i, h = 0; while (j < num.length && x + 2 * rr(j) <= x1) { h = Math.max(h, 2 * rr(j)); x += 2 * rr(j) + g; j++ } if (j === i) return null; const left = x1 - (x - g), extra = j < num.length ? left / Math.max(1, j - i - 1) : g * 0; x = x0; for (let k = i; k < j; k++) { out[k] = [x + rr(k), y + h - rr(k)]; x += 2 * rr(k) + g + extra } y += h + lab + g; i = j }
    y -= g; if (y > H - (phone ? 26 : 34) || (!phone && capT + 2 * rr(0) + 62 > H - 24)) return null;
    if (!phone) { const mid = (H - 30 + capT) / 2, hb = 2 * rr(0) + 62, hs = y - capT, sh = (H - 34 - capT - hs) / 2; for (let k = big; k < num.length; k++) out[k][1] += sh; for (let k = 0; k < big; k++) out[k][1] = mid - hb / 2 + 2 * rr(0) - rr(k) }
    return out.map((p, i) => [...p, rr(i)]);
  }
  let c2 = 3.4, place = null; while (c2 > .6 && !(place = pack(c2))) c2 -= .04;
  size2 = Math.max(1, Math.round(Math.min(c, c2) * 1.18 * R)) / R;
  const seen = new Int32Array(num.length), order = [...byApp[0], ...byApp[1], ...byApp[2]];
  for (const i of order) { const k = vid[i], j = seen[k]++, q = c2 * Math.sqrt(j + .5), t = j * GA; T[2][i * 2] = place[k][0] + q * Math.cos(t); T[2][i * 2 + 1] = place[k][1] + q * Math.sin(t) }
  const kf = n => n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : n;
  $('tags2').innerHTML = list.map((v, i) => { const [x, y, r] = place[i]; return i < big ? `<div class="tag" style="left:${x}px;top:${y + r + 12}px"><strong>${n0(v.total)}</strong><span style="display:block;max-width:${Math.max(2 * r, 120)}px;overflow:hidden;text-overflow:ellipsis;font-size:14px">${esc(short(v))}</span></div>` : `<div class="tag s" style="left:${x}px;top:${y + r + 3}px"><strong>${kf(v.total)}</strong></div>` }).join('');
  $('hits').innerHTML = list.map((v, i) => { const [x, y, r] = place[i], q = r + 5; return `<button data-v="${v.id}" style="left:${x - q}px;top:${y - q}px;width:${2 * q}px;height:${2 * q}px" aria-label="${esc(name(v))}, ${n0(v.total)} views"></button>` }).join('');
  dirty = true; tick();
}
const short = v => F.topids.includes(v.id) ? (/horse/.test(v.name) ? 'the horse' : /checkers/.test(v.name) ? 'checkers' : name(v)) : name(v);

function scenePos() { const r = $('story').getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))) * 2.6 }
function tick() { if (!raf) raf = requestAnimationFrame(draw) }
function draw(now) {
  raf = 0; if (!N) return;
  const s = scenePos(), a = Math.max(0, Math.min(1, (s - .15) / .7)), b = Math.max(0, Math.min(1, (s - 1.2) / .75));
  const intro = still ? 1 : Math.min(1, (now - t0) / 2300);
  mouse.x += (mouse.tx - mouse.x) * .22; mouse.y += (mouse.ty - mouse.y) * .22; mouse.k += (mouse.tk - mouse.k) * .12;
  const moving = Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > .4 || Math.abs(mouse.tk - mouse.k) > .01;
  if (dirty || s !== prog || intro < 1 || moving || mouse.k > .01 && moving) {
    dirty = false; prog = s;
    const sc = s < .5 ? 0 : s < 1.58 ? 1 : 2; [0, 1, 2].forEach(i => $('c' + i).classList.toggle('on', sc === i && (i !== 0 || s < .4)));
    $('tags1').classList.toggle('on', a === 1 && b < .12); $('tags2').classList.toggle('on', b > .93); $('hits').classList.toggle('on', b > .93); $('go').style.display = s > .02 ? 'none' : '';
    if (b <= .93) $('tip').style.opacity = 0;
    if ($('stage').getBoundingClientRect().bottom > 0) paint(a, b, intro);
  }
  if (intro < 1 || moving) tick();
}
function paint(a, b, intro) {
  cx.fillStyle = '#171615'; cx.fillRect(0, 0, cv.width, cv.height);
  const A = b > 0 ? T[1] : T[0], B = b > 0 ? T[2] : T[1], p = b > 0 ? b : a, z = (b > 0 ? size2 : size + (size2 - size) * a), d = Math.max(1, Math.round(z * R));
  const col = ['#f4c451', '#efece6', '#b58863'], mk = mouse.k * (1 - ease(p < .5 ? p * 2 : (1 - p) * 2)), rad = 74;
  let i = 0;
  for (let k = 0; k < 3; k++) {
    cx.fillStyle = col[k];
    for (i = 0; i < N; i++) {
      if (app[i] !== k) continue;
      const j = i * 2; let x = A[j], y = A[j + 1];
      if (p > 0) { const t = ease((p - rnd[i] * .38) / .62), dx = B[j] - x, dy = B[j + 1] - y, w = Math.sin(t * Math.PI) * (rnd[i] - .5) * .34; x += dx * t - dy * w; y += dy * t + dx * w }
      if (intro < 1) { const t = Math.max(0, Math.min(1, (intro - x / W * .3 - rnd[i] * .22) / .48)), q = 1 - Math.pow(1 - t, 3); x = S[j] + (x - S[j]) * q; y = S[j + 1] + (y - S[j + 1]) * q }
      if (mk > .01) { const dx = x - mouse.x, dy = y - mouse.y, q = dx * dx + dy * dy; if (q < rad * rad && q > .01) { const l = Math.sqrt(q), f = (1 - l / rad); x += dx / l * f * f * 30 * mk; y += dy / l * f * f * 30 * mk } }
      if (R < 1.5) cx.fillRect(Math.round(x * R - d / 2), Math.round(y * R - d / 2), d, d); else cx.fillRect(x * R - d / 2, y * R - d / 2, d, d); // sharp screens: exact spots, no banding
    }
  }
}
addEventListener('scroll', tick, { passive: true });
$('stage').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || still) return; mouse.tx = e.clientX; mouse.ty = e.clientY; if (mouse.k < .02) { mouse.x = e.clientX; mouse.y = e.clientY } mouse.tk = 1; tick() });
$('stage').addEventListener('pointerleave', () => { mouse.tk = 0; tick() });
function tip(btn) {
  const v = byId[btn.dataset.v], t = $('tip'), l = parseFloat(btn.style.left), y = parseFloat(btn.style.top), w = parseFloat(btn.style.width);
  t.innerHTML = `<b>${esc(name(v))}</b>` + APPS.filter(([a]) => views(v, a) != null).map(([a, n]) => `<div class="${a}"><span><i class="key"></i>${n}</span><span>${n0(views(v, a))}</span></div>`).join('');
  const h = t.offsetHeight; t.style.left = Math.max(12, Math.min(W - 262, l + w / 2 - 125)) + 'px'; t.style.top = (y - h - 8 > 60 ? y - h - 8 : y + w + 26) + 'px'; t.style.opacity = 1;
}
$('hits').addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && e.pointerType === 'mouse') tip(b) });
$('hits').addEventListener('pointerout', () => $('tip').style.opacity = 0);
$('hits').addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) tip(e.target) });
$('hits').addEventListener('focusout', () => $('tip').style.opacity = 0);

/* ---------- the race ---------- */
let runners = [], hour = 0, playing = 0, last = 0;
function at(p, h) { if (h <= 0) return 0; let q = [0, 0]; for (const z of p) { if (z[0] >= h) return q[1] + (z[1] - q[1]) * (h - q[0]) / Math.max(.001, z[0] - q[0]); q = z } return q[1] }
function setRace() {
  runners = V.filter(v => v.new && v.yt?.pts?.length > 1 && v.yt.pts[0][0] < 3).map(v => ({ v, p: v.yt.pts.map(q => [q[0], q[1]]), end: v.yt.pts.at(-1)[0] }));
  const max = Math.max(24, Math.min(168, Math.floor(Math.max(...runners.map(r => r.end))))); $('hr').max = max;
  $('lanes').innerHTML = runners.map(r => `<div class="lane">${pic(r.v)}<span>${esc(name(r.v))}</span><div><i></i><b></b></div></div>`).join('');
  runners.forEach((r, i) => { const el = $('lanes').children[i]; Object.assign(r, { el, bar: el.querySelector('i'), num: el.querySelector('b') }) });
  frame(+$('hr').value);
}
function frame(h) {
  hour = h; const max = +$('hr').max, lane = innerWidth <= 760 ? 62 : 60;
  $('hr').value = h; $('hr').style.setProperty('--p', 100 * h / max + '%'); $('hr').setAttribute('aria-valuetext', Math.round(h) + ' hours');
  $('clock').innerHTML = `${Math.floor(h)}<small>${Math.floor(h) === 1 ? 'hour in' : 'hours in'}</small>`;
  runners.forEach(r => { r.now = at(r.p, h) }); const o = [...runners].sort((a, b) => b.now - a.now), top = Math.max(400, o[0]?.now || 0);
  o.forEach((r, i) => { r.el.style.transform = `translateY(${Math.min(i, 8) * lane}px)`; r.el.style.opacity = i < 8 ? 1 : 0; r.el.classList.toggle('done', h > r.end + 1); r.bar.style.width = `calc((100% - 74px) * ${(r.now / top).toFixed(4)})`; r.num.textContent = n0(r.now) });
}
function run(now) { if (!playing) return; const dt = Math.min(60, now - last); last = now; const max = +$('hr').max, h = Math.min(max, hour + dt / 1000 * (hour < 6 ? 2.2 : max / 11)); frame(h); if (h >= max) return stop(); playing = requestAnimationFrame(run) }
function start() { if (hour >= +$('hr').max - .05) hour = 0; last = performance.now(); playing = requestAnimationFrame(run); $('play').textContent = 'Pause' }
function stop() { cancelAnimationFrame(playing); playing = 0; $('play').textContent = hour >= +$('hr').max - .05 ? 'Again' : 'Play' }
$('play').onclick = () => playing ? stop() : start();
$('hr').oninput = e => { if (playing) stop(); frame(+e.target.value); $('play').textContent = 'Play' };

/* ---------- everything else ---------- */
let sort = 'most';
const SORTS = [['most', 'Most views'], ['new', 'Newest'], ['yt', 'YouTube'], ['ig', 'Instagram'], ['tt', 'TikTok']];
function wall() {
  $('sort').innerHTML = SORTS.map(([k, l]) => `<button data-s="${k}" aria-pressed="${k === sort}">${l}</button>`).join('');
  const val = v => sort === 'most' || sort === 'new' ? v.total : views(v, sort);
  const l = V.filter(v => val(v) != null); if (sort !== 'new') l.sort((a, b) => val(b) - val(a));
  $('wall').innerHTML = l.map(v => `<button class="card" data-v="${v.id}"><span class="clip">${pic(v)}</span><strong>${n0(val(v))}</strong><h3>${esc(name(v))}</h3><span class="split" aria-hidden="true">${APPS.map(([a]) => views(v, a) ? `<i class="${a}" style="flex:${views(v, a)}"></i>` : '').join('')}</span></button>`).join('');
}
$('sort').onclick = e => { const b = e.target.closest('button'); if (b) { sort = b.dataset.s; wall(); $('sort').querySelector('[aria-pressed=true]').focus() } };
const pl = (n, s, p) => n == null ? '' : `${n0(n)} ${n === 1 ? s : p || s + 's'}`;
function show(id) {
  const v = byId[id]; if (!v) return; const g = x => x && typeof x === 'object' ? x.v : x;
  const link = { yt: v.noyt ? null : `https://www.youtube.com/shorts/${v.id}`, tt: v.tt && `https://www.tiktok.com/@nerfchess/video/${v.tt.id}`, ig: v.ig && `https://www.instagram.com/reel/${v.ig.id}/` };
  const rows = APPS.map(([a, l]) => {
    const n = views(v, a), x = v[a]; if (n == null) return `<div class="app ${a}"><p><span><i class="key"></i>${l}</span><small>${v.noyt && a === 'yt' ? 'Not posted here, or not found' : 'No count yet'}</small></p></div>`;
    const o = x.own || {}, bits = [pl(g(x.likes), 'like'), pl(g(x.comments) ?? o.comments, 'comment'), pl(g(x.shares) ?? o.shares, 'share'), pl(g(x.saves), 'save')];
    if (a === 'yt' && o.stayed != null) bits.push(`${o.stayed}% stayed`); if (a === 'tt' && o.full != null) bits.push(`${o.full}% watched it all`);
    return `<div class="app ${a}"><p><a href="${link[a]}" target="_blank" rel="noopener"><i class="key"></i>${l}</a><b>${n0(n)}</b></p><small>${bits.filter(Boolean).join(', ')}</small></div>`
  }).join('');
  $('d').innerHTML = `<button id="x" aria-label="Close">×</button><div class="v">${pic(v)}<div><h3>${esc(name(v))}</h3><p class="when">Posted ${esc(v.posted)}${v.secs ? `, ${v.secs} seconds long` : ''}</p><p class="tot">${n0(v.total)}<small>views</small></p>${rows}</div></div>`;
  $('d').showModal();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) return show(b.dataset.v); if (e.target === $('d') || e.target.id === 'x') $('d').close() });

function words() {
  const tot = n0(F.total), when = F.read.yt; document.title = `${tot} views, NerfChess`;
  $('when').textContent = `Counted ${when}`; $('h1').textContent = `NerfChess has ${tot} views`;
  $('p0').textContent = `views on ${V.length} NerfChess videos. Every dot is ${n0(PER)} of them.`;
  $('legend').innerHTML = APPS.map(([a, l]) => `<div class="${a}"><strong>${n0(F[a + 'sum'])}</strong><i class="key"></i>${l}</div>`).join('');
}
function fill() {
  const L = [...V].sort((a, b) => b.total - a.total), top = L[0].total + L[1].total, sh = Math.round(100 * top / F.total);
  const best = APPS.map(([a, l]) => [F[a + 'sum'], l]).sort((a, b) => b[0] - a[0])[0];
  $('t1').textContent = `${best[1]} brings in ${Math.round(100 * best[0] / F.total)}% of it`;
  $('t2').textContent = sh >= 48 && sh <= 52 ? 'Two videos are half of everything' : `Two videos are ${sh}% of everything`;
  const gain = F.today.yt + F.today.tt, mx = Math.max(...F.up.map(u => u[1] + u[2]));
  $('nowh').textContent = `${n0(gain)} new views in a day`; $('nows').textContent = 'On YouTube and TikTok, over the last 24 hours. These videos picked up the most.';
  $('nowl').innerHTML = F.up.map(([id, y, t], i) => { const v = byId[id]; return `<li class="rise" style="--i:${i}"><button data-v="${id}">${pic(v)}<h3>${esc(name(v))}</h3><span class="track"><i class="yt" style="--w:${100 * y / mx}%"></i><i class="tt" style="--w:${100 * t / mx}%"></i></span><strong>+${n0(y + t)}</strong></button></li>` }).join('');
  const hot = F.stay.filter(s => s[1] >= 60), cold = F.stay.filter(s => s[1] < 60);
  $('stayh').textContent = 'Who stopped scrolling';
  $('stays').textContent = `The share of people on YouTube who stayed to watch instead of swiping past.` + (hot.length && cold.length ? ` ${hot.length === 1 ? 'One' : hot.length === 2 ? 'Two' : hot.length} got past 60%. The other ${cold.length} sit between ${Math.round(cold.at(-1)[1])}% and ${Math.round(cold[0][1])}%.` : '');
  $('stayl').innerHTML = F.stay.map(([id, p], i) => `<li class="rise ${p >= 60 ? 'hot' : ''}" style="--i:${i / 2}"><button data-v="${id}">${esc(p >= 60 ? short(byId[id]) : name(byId[id]))}</button><span class="track"><i style="--w:${p}%"></i></span><b>${p.toFixed(1)}%</b></li>`).join('');
  $('cols').innerHTML = [...F.teach.filter(t => t.main)].map((t, i) => `<article class="rise" style="--i:${i % 3}">${t.kind === 'early' ? '<small>Early sign, needs more videos</small>' : ''}<h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></article>`).join('');
  $('allh').textContent = `All ${V.length} videos`;
  $('foot').textContent = `YouTube and TikTok counted ${F.read.yt}, Instagram ${F.igread}, Toronto time. Likes, stays and watch-throughs come from the accounts' own stats and can run a day or two behind. Instagram counts a view each time a reel plays.`;
  wall(); setRace();
}
function use(d) { D = d; F = d.F; V = d.videos; byId = Object.fromEntries(V.map(v => [v.id, v])); fill(); PER = 10; words(); build(); words() }
const see = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; e.target.classList.add('in'); see.unobserve(e.target) }), { rootMargin: '0px 0px -18% 0px' });
const once = new IntersectionObserver(es => { if (es[0].isIntersecting) { once.disconnect(); still ? frame(+$('hr').max) : start() } }, { threshold: .5 });
const get = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw 0; return r.json() };
async function newest() {
  const all = (await Promise.allSettled([get(LIVE), get('data.json')])).filter(r => r.status === 'fulfilled' && r.value?.F?.total).map(r => r.value);
  return all.sort((a, b) => b.F.ts.yt - a.F.ts.yt)[0];
}
(async () => {
  const [d] = await Promise.all([newest(), document.fonts.load('700 100px "Host Grotesk"')]);
  if (!d) { $('p0').textContent = "The numbers didn't load. Check your connection, then refresh."; return }
  t0 = performance.now(); use(d);
  document.querySelectorAll('section').forEach(s => see.observe(s)); once.observe($('lanes'));
  let w = innerWidth, h = innerHeight, to; addEventListener('resize', () => { if (innerWidth === w && Math.abs(innerHeight - h) < 120) return; w = innerWidth; h = innerHeight; clearTimeout(to); to = setTimeout(() => { build(); words(); frame(hour) }, 120) });
  setInterval(async () => { if (document.hidden || playing || $('d').open) return; const n = await newest(); if (n && n.F.ts.yt > F.ts.yt) { if (scenePos() < .15) t0 = performance.now(); use(n) } }, 5 * 60e3);
})();
