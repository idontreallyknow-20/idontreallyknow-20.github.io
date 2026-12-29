'use strict';
// The Schedule tab (#/schedule). Its only data is schedule.json, edited by hand: the view counts never write to it.
// This page is public: put a video in "next" only once it's approved.
//   next:   [{ "date": "2026-12-30", "time": "11:00", "title": "", "caption": "", "comment": "", "ai": true }]  Toronto time, 24 hour clock
//   posted: [{ "title": "", "when": "Dec 29, 6:30 AM", "date": "2026-12-29", "links": { "yt": "", "ig": "", "tt": "" } }]
// "posted" is only for a video the counts haven't picked up yet. Once they list the same title, their row replaces it.
// "slots" are the usual times. Any without a video show as open, for today and the next two days.
let SC = null, SCbad = false;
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
  const done = [...hand, ...V.map(v => ({ at: v.at, title: name(v), when: v.posted, pic: pic(v, 42, 74), href: href(v), links: scLinks(Object.fromEntries(APPS.filter(([a]) => on(v, a)).map(([a]) => [a, out(v, a)]))) }))].sort((a, b) => b.at - a.at), cap = S.allPosted ? done.length : 10;
  const n = next[0], late = n && `${n.date} ${n.time}` <= now;
  $('m').innerHTML = top + `<h1>${!n ? 'No video is booked yet' : late ? `Ready to post: ${esc(n.title)}` : `Next up: ${esc(n.title)}`}</h1>${n && !late ? `<p class="mid" style="margin-top:4px">${scDay(n.date)}, ${scTime(n.time)}</p>` : ''}
<div class="half sch"><section><h2>Up next</h2>${SC.note ? `<p class="mid sm">${esc(SC.note)}</p>` : ''}${list}</section>
<section><h2>Posted</h2><p class="mid sm">Newest first.</p><ol>${done.slice(0, cap).map(p => `<li>${p.pic}<div><p class="t">${p.href ? `<a href="${p.href}">${esc(p.title)}</a>` : esc(p.title)}</p><p class="mid sm">${esc(p.when)}</p><p class="go">${p.links}</p></div></li>`).join('')}</ol>${done.length > cap ? `<button class="btn" id="morep">Show all ${done.length}</button>` : ''}</section></div>`;
  if ($('morep')) $('morep').onclick = () => { S.allPosted = true; schedule() };
  $('m').querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied' } catch { b.textContent = "Didn't copy" } setTimeout(() => b.textContent = 'Copy', 1600) });
}
async function loadSchedule() {
  try { const r = await fetch('schedule.json', { cache: 'no-store' }); if (!r.ok) throw r.status; const s = await r.json(); if (JSON.stringify(s) === JSON.stringify(SC)) return; SC = { slots: [], next: [], posted: [], ...s }; SCbad = false } catch { if (SC) return; SCbad = true }
  if (D && location.hash === '#/schedule') { const y = scrollY; go(1); scrollTo(0, y) }
}
