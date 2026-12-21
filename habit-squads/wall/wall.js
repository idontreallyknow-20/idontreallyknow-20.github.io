// The squad wall. The page works without this file: the marks are plain HTML.
// Here they become pressable, and WebGL lights the painted blocks.
(function () {
  "use strict";
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var here = document.currentScript.src.replace(/[^/]*$/, "");

  /* ---------- the lit wall ---------- */

  var VERT = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FRAG = [
    "#version 300 es",
    "precision highp float;",
    "uniform vec2 uRes,uBlock,uOrigin,uDims,uLight,uShake;uniform float uDpr,uRadius,uAbove;",
    "uniform vec4 uCell[28];uniform vec4 uBig;uniform float uBigIn,uBigRot;",
    "uniform sampler2D uPaint,uPrints,uGrain;out vec4 o;",
    // presence, strength, hand, tilt -> chalk at an offset from the print's centre
    "float hand(vec2 q,float size,float id,float tilt,float lod,float inn,float n){",
    "  float c=cos(tilt),s=sin(tilt);q=mat2(c,-s,s,c)*q;",
    "  float grow=mix(1.13,1.,smoothstep(0.,.75,inn));vec2 u=q/(size*grow)+.5;",
    "  if(u.x<.004||u.y<.004||u.x>.996||u.y>.996)return 0.;",
    "  vec2 at=vec2(mod(id,2.),floor(id*.5));",
    "  float a=textureLod(uPrints,(u+at)*.5,lod).a;",
    "  return a*smoothstep(n-.12,n+.12,inn*1.24-.12);}",
    "void main(){",
    "  vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr+uShake;",
    "  vec3 g=texture(uGrain,p/440.).rgb;vec3 g2=texture(uGrain,p/163.+.37).rgb;",
    "  vec2 q=p-uOrigin;vec2 bl=uBlock*(q.y<0.?uAbove:1.);vec2 b=q/bl;vec2 id=floor(b);vec2 f=(b-id)*bl;",
    "  vec2 e=min(f,bl-f);",
    // tooled mortar joint, a shallow round groove with a wobble from the grain
    "  float w=3.4+(g.z-.5)*2.2;",
    "  vec2 slope=vec2(f.x<e.x+.01?1.:-1.,f.y<e.y+.01?1.:-1.)*(1.-smoothstep(vec2(.6),vec2(w),e))*smoothstep(0.,1.2,min(e.x,e.y)+.6);",
    "  float joint=1.-smoothstep(1.,w+1.,min(e.x,e.y));",
    "  float tone=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);",
    "  vec2 bump=(g.xy-.5)*1.25+(g2.xy-.5)*.45;",
    "  vec3 n=normalize(vec3(-bump-slope*.62,1.));",
    "  vec2 to=uLight-p;float d=length(to);",
    "  vec3 l=normalize(vec3(to,uRadius*.34));",
    "  float diff=max(dot(n,l),0.)/max(l.z,.35);",
    "  float fall=mix(.60,1.03,exp(-d*d/(uRadius*uRadius)));",
    "  vec3 base=vec3(.588,.165,.112)*(.955+.09*tone);",
    "  float k=clamp(.34+.66*diff,.2,1.32)*fall;",
    "  vec3 h=normalize(l+vec3(0.,0.,1.));",
    "  float gloss=pow(max(dot(n,h),0.),26.)*.085*fall;",
    "  vec3 c=base*k*(1.-.20*joint)+gloss*vec3(1.,.86,.8);",
    // lettering is brushed on, so the deepest pits stay red
    "  float ink=texture(uPaint,vec2(p.x/uRes.x,p.y/uRes.y)).a;",
    "  ink*=mix(1.,smoothstep(.10,.30,g.z),.22);",
    "  vec3 white=vec3(.957,.945,.933);",
    "  c=mix(c,white*clamp(.80+.20*diff,.72,1.05)*mix(.93,1.03,fall-.13)*(1.-.17*joint),ink);",
    "  float chalk=0.;",
    "  if(id.x>=0.&&id.y>=0.&&id.x<uDims.x&&id.y<uDims.y){",
    "    vec4 m=uCell[int(id.y*uDims.x+id.x)];",
    "    if(m.x>0.){float s=min(uBlock.x,uBlock.y)*.99;",
    "      float lod=max(0.,log2(512./(s*uDpr))-.35);",
    "      chalk=hand(f-uBlock*.5,s,m.z,m.w,lod,m.x,g2.z)*m.y;}}",
    "  if(uBigIn>0.){float lod=max(0.,log2(512./(uBig.z*uDpr)));",
    "    chalk=max(chalk,hand(p-uBig.xy,uBig.z,uBig.w,uBigRot,lod,uBigIn,g2.z));}",
    "  chalk*=mix(1.,smoothstep(.12,.42,g.z),.35);",
    "  c=mix(c,white*clamp(.72+.28*diff,.6,1.04)*mix(.94,1.02,fall-.13),clamp(chalk*1.08,0.,1.));",
    "  o=vec4(c,1.);}"
  ].join("\n");

  function image(name) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = here + name; });
  }
  var art = null;
  function loadArt() { return art || (art = Promise.all([image("prints.webp"), image("grain.webp"), document.fonts ? document.fonts.load('800 40px "Zalando Sans Expanded"') : 0])); }

  function Wall(el, place) {
    var self = this;
    this.el = el; this.place = place; this.lit = false; this.cells = new Float32Array(112);
    this.big = [0, 0, 0, 0]; this.bigIn = 0; this.bigRot = 0; var b = el.getBoundingClientRect(); this.light = [b.width * .2, -b.height * .08]; this.aim = this.light.slice();
    this.shake = 0; this.dust = []; this.tweens = []; this.busy = false;
    this.dustEl = document.createElement("canvas"); this.dustEl.className = "dust"; this.dustEl.setAttribute("aria-hidden", "true");
    el.appendChild(this.dustEl);
    this.frame = this.frame.bind(this);
    loadArt().then(function (r) { self.start(r[0], r[1]); }).catch(function () { self.size(); });
  }
  Wall.prototype.start = function (prints, grain) {
    var c = document.createElement("canvas"), self = this;
    c.setAttribute("aria-hidden", "true");
    var gl = c.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) { this.size(); return; }
    function shader(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var pr = gl.createProgram();
    gl.attachShader(pr, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.size(); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    ["uRes", "uBlock", "uOrigin", "uDims", "uLight", "uShake", "uDpr", "uRadius", "uAbove", "uCell", "uBig", "uBigIn", "uBigRot", "uPaint", "uPrints", "uGrain"].forEach(function (k) { self.u[k] = gl.getUniformLocation(pr, k); });
    function tex(unit, src, wrap) {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, src ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    }
    tex(0, prints, gl.CLAMP_TO_EDGE); tex(1, grain, gl.REPEAT); tex(2, null, gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.u.uPrints, 0); gl.uniform1i(this.u.uGrain, 1); gl.uniform1i(this.u.uPaint, 2);
    this.gl = gl; this.canvas = c; this.lit = true;
    this.el.insertBefore(c, this.el.firstChild);
    c.addEventListener("webglcontextlost", function () { self.lit = false; self.el.classList.remove("is-lit"); c.remove(); });
    this.size(); this.draw();
    this.el.classList.add("is-lit");
    if (this.onlit) this.onlit();
  };
  // The padding box: canvases sit inside the painted line at the border.
  Wall.prototype.box = function () { var b = this.el.getBoundingClientRect(); return { left: b.left, top: b.top + this.el.clientTop, width: this.el.clientWidth, height: this.el.clientHeight }; };
  Wall.prototype.size = function () {
    var r = this.box(), dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    var d = this.dustEl; d.width = r.width * dpr; d.height = r.height * dpr;
    this.layout = this.place(r);
    if (!this.lit) return;
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.paint(); this.wake();
  };
  // Copy the headline onto the wall so mortar and light run through the letters.
  Wall.prototype.paint = function () {
    var c = document.createElement("canvas"), x = c.getContext("2d"), base = this.box(), dpr = this.dpr;
    c.width = Math.round(this.w * dpr); c.height = Math.round(this.h * dpr); x.scale(dpr, dpr); x.fillStyle = "#fff"; x.textBaseline = "alphabetic";
    this.el.querySelectorAll("[data-paint]").forEach(function (el) {
      var cs = getComputedStyle(el), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), t;
      x.font = cs.fontWeight + " " + cs.fontSize + ' ' + cs.fontFamily; if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing;
      while ((t = walk.nextNode())) {
        var re = /\S+/g, m;
        while ((m = re.exec(t.data))) {
          var g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length);
          var b = g.getBoundingClientRect(), k = x.measureText(m[0]);
          x.fillText(m[0], b.left - base.left, b.top - base.top + (b.height - k.fontBoundingBoxAscent - k.fontBoundingBoxDescent) / 2 + k.fontBoundingBoxAscent);
        }
      }
    });
    var gl = this.gl; gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  };
  Wall.prototype.draw = function () {
    if (!this.lit) return;
    var gl = this.gl, u = this.u, L = this.layout, s = this.shake;
    gl.uniform2f(u.uRes, this.w, this.h); gl.uniform1f(u.uDpr, this.dpr); gl.uniform1f(u.uRadius, Math.max(420, Math.hypot(this.w, this.h) * .62));
    gl.uniform2f(u.uBlock, L.block[0], L.block[1]); gl.uniform2f(u.uOrigin, L.origin[0], L.origin[1]); gl.uniform1f(u.uAbove, L.above || 1); gl.uniform2f(u.uDims, L.dims[0], L.dims[1]);
    gl.uniform2f(u.uLight, this.light[0], this.light[1]); gl.uniform2f(u.uShake, Math.sin(s * 37) * s, Math.cos(s * 29) * s);
    gl.uniform4fv(u.uCell, this.cells); gl.uniform4f(u.uBig, this.big[0], this.big[1], this.big[2], this.big[3]); gl.uniform1f(u.uBigIn, this.bigIn); gl.uniform1f(u.uBigRot, this.bigRot);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  Wall.prototype.wake = function () { if (!this.busy) { this.busy = true; this.then = performance.now(); requestAnimationFrame(this.frame); } };
  Wall.prototype.frame = function (now) {
    var dt = Math.min(.05, (now - this.then) / 1000), self = this, more = false; this.then = now;
    this.tweens = this.tweens.filter(function (t) {
      if (now < t.at) { more = true; return true; }
      var k = Math.min(1, (now - t.at) / t.ms); t.set(t.from + (t.to - t.from) * k);
      if (!t.hit) { t.hit = true; if (t.onhit) t.onhit(); }
      if (k < 1) { more = true; return true; }
      return false;
    });
    var dx = this.aim[0] - this.light[0], dy = this.aim[1] - this.light[1];
    if (Math.abs(dx) + Math.abs(dy) > .6) { var e = 1 - Math.exp(-dt * 7); this.light[0] += dx * e; this.light[1] += dy * e; more = true; }
    if (this.shake > .02) { this.shake *= Math.exp(-dt * 16); more = true; } else this.shake = 0;
    if (this.dust.length) { this.puff(dt); more = true; }
    this.draw();
    if (more) requestAnimationFrame(this.frame); else this.busy = false;
  };
  Wall.prototype.tween = function (set, from, to, ms, wait, onhit) {
    if (calm) { set(to); this.wake(); return; }
    this.tweens.push({ set: set, from: from, to: to, ms: ms, at: performance.now() + (wait || 0), onhit: onhit }); this.wake();
  };
  // Chalk that comes loose: a burst when a hand lands, a slow fall when a mark goes.
  Wall.prototype.burst = function (x, y, size, count, fall) {
    if (calm) return;
    for (var i = 0; i < count; i++) {
      var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * size * (fall ? .36 : .42), v = fall ? 8 : (40 + Math.random() * 150) * size / 100;
      this.dust.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (fall ? 0 : 25), r: .5 + Math.random() * Math.random() * 1.9, life: 0, end: (fall ? .7 : .45) + Math.random() * .9, wait: fall ? Math.random() * .35 : 0 });
    }
    this.wake();
  };
  Wall.prototype.puff = function (dt) {
    var c = this.dustEl, x = c.getContext("2d"); x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, this.w, this.h); x.fillStyle = "#f4f1ee";
    this.dust = this.dust.filter(function (d) {
      if (d.wait > 0) { d.wait -= dt; return true; }
      d.life += dt; if (d.life >= d.end) return false;
      d.vx *= Math.exp(-dt * 3.4); d.vy = d.vy * Math.exp(-dt * 2.2) + 330 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      x.globalAlpha = .85 * (1 - d.life / d.end); x.beginPath(); x.arc(d.x, d.y, d.r, 0, 6.283); x.fill(); return true;
    });
    if (!this.dust.length) x.clearRect(0, 0, this.w, this.h);
  };
  Wall.prototype.watch = function () {
    var self = this;
    if (matchMedia("(hover: hover)").matches && !calm) this.el.addEventListener("pointermove", function (e) {
      var r = self.box(); self.aim = [e.clientX - r.left, e.clientY - r.top - 60]; self.wake();
    }, { passive: true });
    new ResizeObserver(function () { var r = self.box(); if (Math.abs(r.width - self.w) > .5 || Math.abs(r.height - self.h) > .5) self.size(); }).observe(this.el);
    // Text can move without the wall changing size: late fonts, a resize.
    addEventListener("resize", function () { self.size(); });
    if (document.fonts) document.fonts.ready.then(function () { self.size(); });
  };

  /* ---------- the squad ---------- */

  var hero = document.querySelector(".hero"), grid = hero.querySelector(".squad"), tell = document.getElementById("tell");
  var names = ["You", "Maya", "Daniel", "Sam"], before = [6, 16, 2, 0];
  var marks = [[1, 1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 0, 1, 1, 0]];
  var tilt = [], strength = [], shown = [];
  for (var i = 0; i < 28; i++) { tilt.push((((i * 7919) % 97) / 97 - .5) * .42); strength.push(0); shown.push(0); }
  var labels = [], long = [];
  for (var d = 6; d >= 0; d--) { var day = new Date(); day.setDate(day.getDate() - d); labels.push(d ? day.toLocaleDateString("en-CA", { weekday: "short" }).replace(".", "") : "Today"); long.push(day.toLocaleDateString("en-CA", { weekday: "long" })); }
  grid.querySelectorAll(".day").forEach(function (el, i) { el.textContent = labels[i]; });

  function streak(r) {
    var n = 0, c = marks[r][6] ? 6 : 5;
    while (c >= 0 && marks[r][c]) { n++; c--; }
    return { days: c < 0 ? n + before[r] : n, since: c };
  }
  function days(n) { return n + (n === 1 ? " day" : " days"); }
  var cells = [];
  grid.querySelectorAll(".cell").forEach(function (el) {
    var r = +el.dataset.r, c = +el.dataset.c;
    if (r === 0) {
      var b = document.createElement("button"); b.type = "button"; b.className = el.className; b.style.cssText = el.style.cssText; b.innerHTML = el.innerHTML;
      el.replaceWith(b); el = b; b.addEventListener("click", function () { press(c); });
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hover(c, true); }); b.addEventListener("pointerleave", function () { hover(c, false); });
    } else el.addEventListener("click", function () {
      say(marks[r][c] ? names[r] + " put that one up " + (c === 6 ? "today" : "on " + long[c]) + ". Only " + names[r] + " can take it down." : c === 6 ? names[r] + " hasn't checked in yet. Everyone in the squad can tell." : names[r] + " missed " + long[c] + " and the streak started over.");
    });
    cells[r * 7 + c] = el;
  });

  var wide = matchMedia("(min-width: 761px)");
  function slot(r, c) { return wide.matches ? r * 7 + c : c * 4 + r; }
  var wall = new Wall(hero, function (box) {
    var a = cells[0].getBoundingClientRect(), side = wide.matches ? [7, 4] : [4, 7], z = cells[27].getBoundingClientRect();
    var out = { origin: [a.left - box.left, a.top - box.top], block: [(z.right - a.left) / side[0], (z.bottom - a.top) / side[1]], dims: side, above: wide.matches ? 1 : 2 };
    push(); return out;
  });
  function push() {
    if (!wall) return;
    for (var r = 0; r < 4; r++) for (var c = 0; c < 7; c++) { var k = r * 7 + c; wall.cells.set([shown[k], strength[k], r, tilt[k]], slot(r, c) * 4); }
  }
  function centre(r, c) { var b = cells[r * 7 + c].getBoundingClientRect(), h = wall.box(); return [b.left + b.width / 2 - h.left, b.top + b.height / 2 - h.top, Math.min(b.width, b.height)]; }
  function land(r, c, wait, loud) {
    var k = r * 7 + c;
    wall.tween(function (v) { shown[k] = v; push(); }, 0, 1, 130, wait, function () {
      var at = centre(r, c); wall.burst(at[0], at[1], at[2], loud ? 90 : 7); if (loud) { wall.shake = 3.2; if (navigator.vibrate) navigator.vibrate(12); }
    });
  }
  function drop(r, c) {
    var k = r * 7 + c, at = centre(r, c); wall.burst(at[0], at[1], at[2], 110, true);
    wall.tween(function (v) { shown[k] = v; push(); }, 1, 0, 520);
  }
  function hover(c, on) {
    if (marks[0][c]) return;
    shown[c] = on ? 1 : 0; strength[c] = on ? .22 : (streak(0).since >= c ? .4 : 1); push(); wall.wake();
  }
  function say(t) { tell.textContent = t; }
  function refresh() {
    for (var r = 0; r < 4; r++) {
      var s = streak(r); grid.querySelectorAll(".who span")[r].textContent = days(s.days);
      for (var c = 0; c < 7; c++) (function (r, c) {
        var k = r * 7 + c, el = cells[k], old = c < s.since, to = old ? .4 : 1;
        el.classList.toggle("on", !!marks[r][c]); el.classList.toggle("old", old);
        if (strength[k] !== to) { if (marks[r][c]) wall.tween(function (v) { strength[k] = v; push(); }, strength[k], to, 420, 160); else strength[k] = to; }
        if (r === 0) { el.setAttribute("aria-pressed", marks[r][c] ? "true" : "false"); el.setAttribute("aria-label", (c === 6 ? "Today" : long[c]) + (marks[r][c] ? ", your mark is up" : ", no mark")); }
      })(r, c);
    }
    push(); wall.wake();
  }
  function press(c) {
    var was = streak(0).days, at = c === 6 ? "today" : long[c];
    marks[0][c] = marks[0][c] ? 0 : 1; strength[c] = 1;
    if (marks[0][c]) land(0, c, 0, true); else drop(0, c);
    refresh();
    var now = streak(0).days, gap = marks[0].indexOf(0);
    if (marks[0][c]) say(c === 6 ? "Checked in. " + days(now) + " in a row." + (marks[3][6] ? "" : " Sam is the only one left.") : at + " is back up. " + days(now) + " in a row.");
    else if (c === 6) say("Your block for today is empty, and three other people can see it.");
    else say("You skipped " + at + ". " + (now < was ? "Your streak drops from " + was + " to " + now + "." : "Your streak stays at " + now + ".") + " Press it again to put it back.");
    if (gap < 0 && c !== 6) say(at + " is back up. " + days(now) + " in a row.");
  }
  refresh();

  /* First view: the week goes up a day at a time, and stops at yours. */
  wall.onlit = function () {
    for (var c = 0; c < 7; c++) for (var r = 0; r < 4; r++) if (marks[r][c]) { if (calm) shown[r * 7 + c] = 1; else land(r, c, 260 + c * 125 + r * 34); }
    push(); wall.wake();
    setTimeout(function () { say("Sam missed " + long[3] + ". Your block for today is still empty. Press it."); }, calm ? 0 : 1500);
  };
  wall.watch();

  /* ---------- the last wall ---------- */

  var last = document.querySelector(".last"), end = null;
  new IntersectionObserver(function (es, io) {
    if (!es[0].isIntersecting) return; io.disconnect();
    end = new Wall(last, function (box) {
      var big = Math.min(box.height * .74, box.width * .4, 560), narrow = box.width < 761;
      if (narrow) big = 230;
      end && (end.big = narrow ? [box.width - 138, 142, big, 0] : [box.width * .8, box.height * .43, big, 0]);
      return { origin: [box.width * .5, 0], block: narrow ? [box.width / 3, 76] : [Math.max(164, box.width / 8), 104], dims: [0, 0] };
    });
    end.big = [0, 0, 0, 0]; end.bigRot = -.16; end.watch();
    end.onlit = function () { end.size(); look(); };
    function look() {
      new IntersectionObserver(function (s, o) {
        if (!s[0].isIntersecting) return; o.disconnect();
        end.tween(function (v) { end.bigIn = v; }, 0, 1, 150, 420, function () { end.shake = 5; end.burst(end.big[0], end.big[1], end.big[2], 170); });
      }, { threshold: .55 }).observe(last.querySelector("h2"));
    }
  }, { rootMargin: "500px" }).observe(last);

  /* ---------- the tour ---------- */

  var items = [].slice.call(document.querySelectorAll(".tour li")), shots = document.querySelectorAll(".phone img"), now = null, tick = false;
  function tour() {
    tick = false; var best = null, mid = innerHeight * .42;
    if (wide.matches) { items.forEach(function (li) { var b = li.getBoundingClientRect(); if (b.top <= mid || !best) best = li; }); } else best = now || items[0];
    pick(best);
  }
  function pick(li) {
    if (li === now) return; now = li;
    items.forEach(function (x) { x.classList.toggle("is-now", x === li); });
    shots.forEach(function (x) { x.classList.toggle("is-now", x.dataset.screen === li.dataset.screen); });
  }
  items.forEach(function (li) { li.addEventListener("click", function () { pick(li); }); });
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(tour); } }, { passive: true });
  tour();
})();
