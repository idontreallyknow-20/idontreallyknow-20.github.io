'use strict';
// The Schedule tab of /nerfchess-stats/ (#/schedule). Its only data is schedule.json beside this file, edited by hand.
// It lives outside nerfchess-stats because each view count update replaces that whole folder. One line in that folder's
// index.html loads this file, and .github/workflows/nerfchess-schedule.yml puts the line back when an update drops it.
// This page is public: put a video in "next" only once it's approved.
//   next:   [{ "date": "2026-12-30", "time": "11:00", "title": "", "caption": "", "comment": "", "ai": true }]  Toronto time, 24 hour clock
//   posted: [{ "title": "", "when": "Dec 29, 6:30 AM", "date": "2026-12-29", "links": { "yt": "", "ig": "", "tt": "" } }]
// "posted" is only for a video the counts haven't picked up yet. Once they list the same title, their row replaces it.
// "slots" are the usual times. Any without a video show as open, for today and the next two days.
const SCurl = new URL('schedule.json', document.currentScript.src).href;
let SC = null, SCbad = false;
document.head.insertAdjacentHTML('beforeend', `<style>
.sch{margin-top:32px;align-items:start}.sch h3{margin-top:22px}.sch ul{margin-top:8px}.sch li{border-top:1px solid var(--line);padding:12px 0}.sch ul li{display:grid;grid-template-columns:84px minmax(0,1fr);gap:14px}.sch li>b{font-weight:600}.sch .t{font-weight:600;line-height:1.35}.sch .t a{text-decoration:none}.sch .t a:hover{text-decoration:underline}
.sch ol{margin-top:14px}.sch ol li{display:grid;grid-template-columns:42px minmax(0,1fr);gap:14px}.sch .go{margin-top:6px}
.cp{display:flex;gap:14px;align-items:center;justify-content:space-between;margin-top:12px}.sch ul li>div>.cp:first-child{margin-top:0}.cp p{overflow-wrap:anywhere;white-space:pre-line}.cp .btn{margin:0;flex:none;height:44px}
@media(max-width:480px){.tabs{gap:0;justify-content:space-between}.tabs a{font-size:15px}}
</style>`);
const scNow = () => new Date().toLocaleString('sv-SE', { timeZone: 'America/Toronto' }).slice(0, 16);
const scDay = d => { const t = new Date(d + 'T12:00Z'), f = o => t.toLocaleDateString('en-US', { timeZone: 'UTC', ...o }), today = scNow().slice(0, 10), gap = Math.round((t - new Date(today + 'T12:00Z')) / 864e5); return (gap === 0 ? 'Today' : gap === 1 ? 'Tomorrow' : f({ weekday: 'long' })) + ', ' + f({ month: 'short', day: 'numeric' }) };
const scTime = h => { const [a, b] = h.split(':').map(Number); return `${a % 12 || 12}:${String(b).padStart(2, '0')} ${a < 12 ? 'AM' : 'PM'}` };
const scPlus = (d, n) => new Date(Date.parse(d + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
const scKey = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const scCopy = (l, t) => t ? `<div class="cp"><div><span class="mid sm">${l}</span><p>${esc(t)}</p></div><button class="btn" data-copy="${esc(t)}" aria-label="Copy the ${l.toLowerCase()}">Copy</button></div>` : '';
const scLinks = l => APPS.filter(([a]) => /^https:\/\//.test(l[a] || '')).map(([a, n]) => `<a class="${a}" href="${esc(l[a])}" target="_blank" rel="noopener"><i class="k"></i>${n}</a>`).join('');

function schedule() {
  const top = tabs('schedule', z => z === 'all' ? '#/' : '#/' + z);
  if (!SC) { $('m').innerHTML = top + `<h1>${SCbad ? "The schedule didn't load" : 'Loading the schedule'}</h1>${SCbad ? '<p class="mid" style="margin-top:8px">Reload the page to try again.</p>' : ''}`; return }
  const now = scNow(), today = now.slice(0, 10), up = new Set(V.map(v => scKey(name(v)))), next = SC.next.filter(p => !up.has(scKey(p.title))).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const days = {}; for (const p of next) (days[p.date] ||= []).push(p);
  for (let i = 0; i < 3; i++) { const d = scPlus(today, i); for (const t of SC.slots) if (`${d} ${t}` > now && !next.some(p => p.date === d && p.time === t)) (days[d] ||= []).push({ time: t }) }
  const list = Object.keys(days).sort().map(d => `<h3>${scDay(d)}</h3><ul>${days[d].sort((a, b) => a.time.localeCompare(b.time)).map(p => p.title ? `<li><b>${scTime(p.time)}</b><div>${`${d} ${p.time}` <= now ? '<p class="mid sm">Its time has passed. It moves to Posted once it\'s up.</p>' : ''}${scCopy('Title', p.title)}${scCopy('Caption', p.caption)}${scCopy('First comment', p.comment)}${p.ai ? '<p class="mid sm" style="margin-top:10px">Turn the AI label on.</p>' : ''}</div></li>` : `<li><b>${scTime(p.time)}</b><span class="mid">Open</span></li>`).join('')}</ul>`).join('');
  const hand = SC.posted.filter(p => !up.has(scKey(p.title))).map(p => ({ at: Date.parse(p.date + 'T23:59Z') / 1e3, title: p.title, when: p.when, pic: '<span class="th" style="width:42px;height:74px"></span>', links: scLinks(p.links || {}) || '<span class="mid">Links to come</span>' }));
  const done = [...hand, ...V.map(v => ({ at: v.at, title: name(v), when: v.posted, pic: pic(v, 42, 74), href: href(v), links: scLinks(Object.fromEntries(APPS.filter(([a]) => on(v, a) && !v[a].gone).map(([a]) => [a, out(v, a)]))) }))].sort((a, b) => b.at - a.at), cap = S.allPosted ? done.length : 10;
  const n = next[0], late = n && `${n.date} ${n.time}` <= now;
  $('m').innerHTML = top + `<h1>${!n ? 'No video is booked yet' : late ? `Ready to post: ${esc(n.title)}` : `Next up: ${esc(n.title)}`}</h1>${n && !late ? `<p class="mid" style="margin-top:4px">${scDay(n.date)}, ${scTime(n.time)}</p>` : ''}
<div class="half sch"><section><h2>Up next</h2>${SC.note ? `<p class="mid sm">${esc(SC.note)}</p>` : ''}${list}</section>
<section><h2>Posted</h2><p class="mid sm">Newest first.</p><ol>${done.slice(0, cap).map(p => `<li>${p.pic}<div><p class="t">${p.href ? `<a href="${p.href}">${esc(p.title)}</a>` : esc(p.title)}</p><p class="mid sm">${esc(p.when)}</p><p class="go">${p.links}</p></div></li>`).join('')}</ol>${done.length > cap ? `<button class="btn" id="morep">Show all ${done.length}</button>` : ''}</section></div>`;
  if ($('morep')) $('morep').onclick = () => { S.allPosted = true; schedule() };
  $('m').querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied' } catch { b.textContent = "Didn't copy" } setTimeout(() => b.textContent = 'Copy', 1600) });
}
async function loadSchedule() {
  try { const r = await fetch(SCurl, { cache: 'no-store' }); if (!r.ok) throw r.status; const s = await r.json(); if (JSON.stringify(s) === JSON.stringify(SC)) return; SC = { slots: [], next: [], posted: [], ...s }; SCbad = false } catch { if (SC) return; SCbad = true }
  if (D && location.hash === '#/schedule') { const y = scrollY; go(1); scrollTo(0, y) }
}

// Hooks into dash.js without changing it: go() draws every page, so the tab is added after it runs.
const scGo = go;
go = function (redraw) {
  if (location.hash !== '#/schedule') scGo(redraw);
  else { const swap = page === 'home'; document.title = 'Schedule · NerfChess stats'; schedule(); if (!swap && !redraw) scrollTo(0, spot); page = 'home' }
  const nav = document.querySelector('.tabs'); if (!nav || location.hash.startsWith('#/video')) return;
  nav.setAttribute('aria-label', 'Pages');
  nav.insertAdjacentHTML('beforeend', `<a href="#/schedule" data-swap${location.hash === '#/schedule' ? ' aria-current="page"' : ''}>Schedule</a>`);
};
if (D) go(1);
loadSchedule(); setInterval(() => document.hidden || loadSchedule(), 12e4); document.addEventListener('visibilitychange', () => document.hidden || loadSchedule());
