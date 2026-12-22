// Runs the real app against a made-up squad held in memory. No account, no network, nothing kept.
// The app itself is unchanged: this file stands in for the database and for the browser's storage,
// so the sample can never touch the data of someone who is signed in to the real app.
(() => {
  const HOST = 'https://xszgupjdbvlzaaobehhs.supabase.co';
  const PREFIX = 'demo-';
  const DAY = 864e5, HOUR = 36e5;
  const day = (d) => {
    const x = new Date(Date.now() - d * DAY);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  };
  const ago = (h) => new Date(Date.now() - h * HOUR).toISOString();

  // ---- the squad ----
  const ids = [1, 2, 3, 4].map((n) => `${`${n}`.repeat(8)}-${`${n}`.repeat(4)}-4${`${n}`.repeat(3)}-8${`${n}`.repeat(3)}-${`${n}`.repeat(12)}`);
  const names = ['Alex', 'Maya', 'Daniel', 'Sam'];
  const squad = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const shared = [['h1', 'Pull-ups', 20], ['h2', 'Read 20 pages', 10], ['h3', 'No phone before 8', 10]];
  const done = [];
  ids.forEach((user, i) => {
    for (let d = 0; d < 7; d++) shared.forEach(([habit], k) => {
      const on = i === 0 && d === 0 ? k < 1 : i === 3 ? (d * 3 + k) % 4 === 0 && d > 0 : (d + k + i) % 5 !== 0 || d === 0;
      if (on) done.push({ team_id: squad, habit_id: habit, user_id: user, date_key: day(d), completed: true });
    });
  });
  const db = {
    users: ids.map((id, i) => ({ id, name: names[i], email: `${names[i].toLowerCase()}@example.com`, avatar_url: '', total_points: [640, 1240, 960, 410][i], team_id: squad })),
    teams: [{ id: squad, name: 'Bar Crew', created_by: ids[0], mode: 'sync', streak: 9, longest_streak: 14, weekly_points: 760, weekly_goal: 1000, level: 3, created_at: ago(900), invite_code: 'BARCRW', lifetime_points: 3250, weekly_window_start: ago(100), last_evaluated_date: day(1), last_nudge_at: ago(0) }],
    team_members: ids.map((user_id, i) => ({ team_id: squad, user_id, joined_at: ago(800 - i), weekly_points: [190, 260, 220, 90][i] })),
    team_habits: shared.map(([id, title, points], i) => ({ id, team_id: squad, title, name: title, points_per_completion: points, points, created_at: ago(700 - i), shared_with: ids, description: '' })),
    habit_completions: done,
    squad_challenges: [], squad_challenge_participants: [], squad_event_reactions: [], friend_requests: [], friendships: [], team_nudges: [],
    team_activity_events: [
      { id: 3, team_id: squad, event_type: 'habit_completed', message: 'Completed Pull-ups', member_id: ids[1], created_at: ago(0.4), metadata: {}, date_key: day(0) },
      { id: 2, team_id: squad, event_type: 'chat_message', message: '5 sets before school', member_id: ids[2], created_at: ago(3), metadata: {}, date_key: day(0) },
      { id: 1, team_id: squad, event_type: 'streak_milestone', message: 'Squad hit a 7-day streak milestone', member_id: null, created_at: ago(50), metadata: {}, date_key: day(2) },
    ],
  };

  const habit = (id, name, more, on) => {
    const completionByDate = {};
    for (let d = 0; d < 42; d++) if (on(d)) completionByDate[day(d)] = true;
    const first = completionByDate[day(0)] ? 0 : 1;
    let streak = 0;
    while (completionByDate[day(first + streak)]) streak++;
    return { schemaVersion: 3, id, name, habitType: 'daily', streak, bestStreak: Math.max(streak, 14), lastCompletedDate: day(first), completionByDate, progressByDate: {}, createdAt: day(45), targetValue: 1, weeklyDays: [], milestonesAwarded: [3, 7], ...more };
  };
  const habits = [
    habit('a', 'Pull-ups', { category: 'Fitness', difficulty: 3, iconCodePoint: 0xf767, colorValue: 0xffc57b2d }, (d) => d > 0 && (d < 12 || (d > 13 && d % 6))),
    habit('b', 'Read 20 pages', { category: 'Study', difficulty: 2, iconCodePoint: 0xf8b4, colorValue: 0xff465c83 }, (d) => d < 9 || d % 4),
    habit('c', 'Drink water', { category: 'Health', difficulty: 1, habitType: 'target', targetValue: 8, iconCodePoint: 0xf03b4, colorValue: 0xff2b7a6b, progressByDate: { [day(0)]: 5 } }, (d) => (d > 0 && d < 8) || d % 5 === 1),
    habit('d', 'No phone before 8', { category: 'Focus', difficulty: 2, iconCodePoint: 0xe42f, colorValue: 0xffb44e62 }, (d) => d > 0 && d % 3),
  ];

  // ---- signed in as the sample user ----
  const b64 = (o) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const user = { id: ids[0], aud: 'authenticated', role: 'authenticated', email: 'alex@example.com', email_confirmed_at: ago(999), created_at: ago(999), updated_at: ago(0), app_metadata: { provider: 'email' }, user_metadata: { display_name: 'Alex' }, identities: [] };
  const session = () => {
    const exp = Math.floor(Date.now() / 1000) + 36000;
    return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ids[0], exp, role: 'authenticated' })}.c2ln`, token_type: 'bearer', expires_in: 36000, expires_at: exp, refresh_token: 'sample', user };
  };

  // ---- storage that lives as long as the tab ----
  const kept = new Map();
  const memory = new Proxy({
    getItem: (k) => (kept.has(`${k}`) ? kept.get(`${k}`) : null),
    setItem: (k, v) => void kept.set(`${k}`, `${v}`),
    removeItem: (k) => void kept.delete(`${k}`),
    clear: () => kept.clear(),
    key: (i) => [...kept.keys()][i] ?? null,
  }, {
    get: (t, k) => (k === 'length' ? kept.size : k in t ? t[k] : kept.get(k)),
    set: (t, k, v) => (kept.set(`${k}`, `${v}`), true),
    deleteProperty: (t, k) => (kept.delete(k), true),
    has: (t, k) => k in t || kept.has(k),
    ownKeys: () => [...kept.keys()],
    getOwnPropertyDescriptor: (t, k) => (kept.has(k) ? { value: kept.get(k), enumerable: true, configurable: true, writable: true } : undefined),
  });
  Object.defineProperty(window, 'localStorage', { value: memory, configurable: true });
  const pref = (k, v) => memory.setItem(`flutter.${k}`, JSON.stringify(v));
  pref('light_intro_seen_v1', true);
  pref('onboarding_complete', true);
  pref('user_profile', JSON.stringify({ displayName: 'Alex' }));
  pref('habits', JSON.stringify(habits));
  memory.setItem('sb-xszgupjdbvlzaaobehhs-auth-token', JSON.stringify(session()));

  const idb = window.indexedDB, open = idb.open.bind(idb), drop = idb.deleteDatabase.bind(idb);
  IDBFactory.prototype.open = function (name, version) { return version === undefined ? open(PREFIX + name) : open(PREFIX + name, version); };
  IDBFactory.prototype.deleteDatabase = function (name) { return drop(PREFIX + name); };

  // ---- the database's web address, answered here ----
  const reply = (status, body) => new Response(status === 204 ? null : JSON.stringify(body ?? null), { status, headers: { 'content-type': 'application/json' } });
  const skip = new Set(['select', 'order', 'limit', 'or', 'on_conflict', 'columns', 'offset']);
  function answer(url, method, headers, body) {
    if (url.pathname.startsWith('/auth/v1/logout')) { location.href = new URL('../', document.baseURI); return reply(204); }
    if (url.pathname.startsWith('/auth/v1/token')) return reply(200, session());
    if (url.pathname.startsWith('/auth/v1/')) return reply(200, user);
    const table = url.pathname.match(/^\/rest\/v1\/(\w+)$/)?.[1], rows = db[table];
    if (!rows) return reply(200, []);
    const match = (row) => [...url.searchParams].every(([k, v]) => {
      if (skip.has(k)) return true;
      const eq = v.match(/^eq\.(.*)$/), some = v.match(/^in\.\((.*)\)$/), gte = v.match(/^gte\.(.*)$/);
      if (eq) return `${row[k]}` === eq[1];
      if (some) return some[1].split(',').map((s) => s.replace(/"/g, '')).includes(`${row[k]}`);
      if (gte) return `${row[k]}` >= gte[1];
      return true;
    });
    const single = (headers.get('accept') || '').includes('pgrst.object');
    let found = rows.filter(match);
    if (method === 'GET' || method === 'HEAD') {
      const order = url.searchParams.get('order'), limit = url.searchParams.get('limit');
      if (order) { const [k, dir] = order.split('.'); found = [...found].sort((a, b) => (a[k] < b[k] ? -1 : 1) * (dir === 'desc' ? -1 : 1)); }
      found = found.map((x) => ({ ...x, team: db.teams.find((t) => t.id === x.team_id), user: db.users.find((u) => u.id === x.user_id) }));
      if (limit) found = found.slice(0, +limit);
      if (single && !found.length) return reply(406, { code: 'PGRST116', message: 'No rows' });
      return reply(200, single ? found[0] : found);
    }
    if (method === 'PATCH') { found.forEach((x) => Object.assign(x, JSON.parse(body))); return reply(200, single ? found[0] : found); }
    if (method === 'DELETE') { db[table] = rows.filter((x) => !found.includes(x)); return reply(200, found); }
    if (method === 'POST') {
      const added = [].concat(JSON.parse(body)), keys = (url.searchParams.get('on_conflict') || '').split(',').filter(Boolean);
      const out = added.map((x) => {
        const old = keys.length && rows.find((r) => keys.every((k) => r[k] === x[k]));
        if (old) return Object.assign(old, x);
        const row = { id: `${Math.floor(Math.random() * 1e6)}`, created_at: ago(0), ...x };
        rows.push(row);
        return row;
      });
      return reply(201, single ? out[0] : out);
    }
    return reply(204);
  }
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const request = input instanceof Request ? input : null, url = new URL(request ? request.url : input, document.baseURI);
    if (url.origin !== HOST) return realFetch(input, init);
    const method = (init?.method || request?.method || 'GET').toUpperCase();
    let body = init?.body ?? (request && method !== 'GET' ? await request.text() : '');
    if (body && typeof body !== 'string') body = await new Response(body).text();
    return answer(url, method, new Headers(init?.headers || request?.headers), body);
  };
  // live updates have nobody on the other end here
  const RealSocket = window.WebSocket;
  window.WebSocket = class extends EventTarget {
    constructor(url, protocols) {
      super();
      if (!`${url}`.includes(new URL(HOST).host)) return new RealSocket(url, protocols);
      Object.assign(this, { url: `${url}`, readyState: 0, bufferedAmount: 0, extensions: '', protocol: '', binaryType: 'blob' });
    }
    send() {}
    close() { this.readyState = 3; }
  };

  // ---- start clean, then start the app ----
  const wipe = async () => {
    const all = (await idb.databases?.().catch(() => [])) || [];
    await Promise.all(all.filter((d) => d.name?.startsWith(PREFIX)).map((d) => new Promise((ok) => { const q = drop(d.name); q.onsuccess = q.onerror = q.onblocked = ok; })));
    await new Promise((ok) => {
      const q = open(`${PREFIX}progression_v3`, 1);
      q.onupgradeneeded = () => q.result.createObjectStore('box');
      q.onerror = ok;
      q.onsuccess = () => { const t = q.result.transaction('box', 'readwrite'); t.objectStore('box').put(JSON.stringify({ totalXp: 2140 }), 'state'); t.oncomplete = () => { q.result.close(); ok(); }; };
    });
  };
  wipe().finally(() => {
    window.habitSquadsHost = document.getElementById('app');
    const s = document.createElement('script');
    s.src = 'flutter_bootstrap.js';
    document.body.append(s);
  });
})();
