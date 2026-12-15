// @ts-nocheck
// Maku and the room: pixel engine shared with the storyboard (80x40 px, hex colours).
export function kumaEngine(opts) {
  var W = 80, H = 40;
  opts = opts || {};
  var night = !!opts.night;
  var ROOM = opts.room || 'washitsu';
  var SHADE = opts.shade || 'flat';
  var GLASSES = opts.glasses !== false;
  var C = {
    o: '#2e1b0e', f: '#a56b3a', F: '#83522a', L: '#c4875a', m: '#efdcbc', M: '#d6bd96', e: '#1a100a', w: '#ffffff', n: '#3a2112', p: '#e0a08a',
    h: '#2f4a8c', H: '#1f3168', j: '#4766ad', g: '#1d1f24', G: '#cfe8ff', c: '#e9e3d3', k: '#162447'
  };
  var GOLD = '#f2c14e', INK = '#241a14', RED = '#e8553d', SKY = night ? '#1c2747' : '#9ed3f0';
  var buf, texts, objs, fx, shadows, LIVE = {};

  // ---------- colour ----------
  var RGB = {};
  function rgb(c) { var v = RGB[c]; if (v) return v; var n = parseInt(c.slice(1), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; RGB[c] = v; return v; }
  function hex(r, g, b) { r = r < 0 ? 0 : r > 255 ? 255 : Math.round(r); g = g < 0 ? 0 : g > 255 ? 255 : Math.round(g); b = b < 0 ? 0 : b > 255 ? 255 : Math.round(b); return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); }
  function mul(c, f, tr, tg, tb) { var v = rgb(c); return hex(v[0] * f * (tr || 1), v[1] * f * (tg || 1), v[2] * f * (tb || 1)); }

  // ---------- primitives ----------
  function px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H || !c) return; buf[y * W + x] = c; }
  function get(x, y) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return null; return buf[y * W + x]; }
  function dk(x, y, f) { var c = get(x, y); if (c) px(x, y, mul(c, f)); }
  function rect(x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) px(x + i, y + j, c); }
  // a shaded block: lighter top edge, darker bottom and right edge (soft and rich only)
  function box(x, y, w, h, c) {
    rect(x, y, w, h, c);
    if (SHADE === 'flat' || w < 3 || h < 3) return;
    rect(x, y, w, 1, mul(c, 1.13)); rect(x + w - 1, y + 1, 1, h - 1, mul(c, 0.86)); rect(x, y + h - 1, w, 1, mul(c, 0.78));
  }
  function spr(rows, x, y, map, dir) {
    for (var j = 0; j < rows.length; j++) {
      var r = rows[j], n = r.length;
      for (var i = 0; i < n; i++) { var ch = r[i]; if (ch === '.') continue; px(dir < 0 ? x + (n - 1 - i) : x + i, y + j, (map && map[ch]) || C[ch] || ch); }
    }
  }
  function line(x0, y0, x1, y1, c, th) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (var i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; px(x, y, c); if (th) px(x + 1, y, c); }
  }
  function circle(cx, cy, r, c, fill) {
    for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) {
      var d = x * x + y * y;
      if (fill ? d <= r * r + r * 0.6 : (d <= r * r + r * 0.6 && d >= (r - 1) * (r - 1) + (r - 1) * 0.6)) px(cx + x, cy + y, c);
    }
  }
  function say(x, y, text, color, bg) { texts.push({ x: Math.round(x), y: Math.round(y) - (Math.round(y) % 2), text: text, color: color, bg: bg }); }
  function pop(text, color, x, y0, age, life) { if (age < 0 || age >= life) return; say(x, y0 - 2 * Math.floor(age / 2), text, color, INK); }
  function obj(base, fn) { objs.push({ b: base, d: fn, i: objs.length }); }
  function after(fn) { fx.push(fn); }
  function shadow(x0, x1, y, depth) { shadows.push([x0, x1, y, depth || 2]); }

  // ---------- timeline helpers ----------
  function seq(t, s) {
    var L = 0, i; for (i = 0; i < s.length; i++) L += s[i][0];
    var m = ((t % L) + L) % L;
    for (i = 0; i < s.length; i++) { if (m < s[i][0]) return { v: s[i][1], i: i, k: m, u: m / s[i][0], n: s[i][0] }; m -= s[i][0]; }
  }
  function lerp(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
  function blinkM(t, base) { return t % 37 < 2 ? 'blink' : (base || 'open'); }

  // ---------- Maku: a young bear developer in an indigo jinbei ----------
  var HEAD_F = [
    '.ooo..oo..ooo.', 'ofpfooffoofpfo', 'offffLLLLffffo', 'offffffffffffo', 'offweffffweffo', 'offeeffffeeffo',
    'offffmmmmffffo', 'offfmmnnmmffFo', 'offfmmMMmmffFo', '.offfmmmmffFo.', '..oooooooooo..'];
  var HEAD_S = [
    '....ooo.......', '...ofpfoooo...', '..offffLLLLo..', '.offffffffffo.', '.offffffffweo.', '.offffffffeeo.',
    '.offFfffffffmo', '.offFffffffmmn', '..offFffffmMo.', '...offFffmmo..', '....ooooooo...'];
  var HEAD_B = [
    '.ooo..oo..ooo.', 'ofFfooffoofFfo', 'offffffffffffo', 'offffLLLLffffo', 'offffffffffffo', 'offffffffffffo',
    'offffffffffffo', 'offffffffffffo', 'offFfffffffFfo', '.offFFffFFFo..', '..oooooooooo..'];
  var TOP_F = ['.ooo..oo..ooo.', 'ofpfooffoofpfo', 'offffLLLLffffo', 'offfLLLLLLfffo', 'offffLLLLffffo', 'offffffffffffo', 'offffffffffffo', 'offffffffffffo', 'ofggggffggggfo', 'offFffffffFffo', '.oooooooooooo.'];
  var CROWN = ['.ooo..oo..ooo.', 'ofpfooffoofpfo', 'offffLLLLffffo', 'offffffffffffo', 'offFffffffFffo', '.oFFFFFFFFFFo.', '..oooooooooo..'];
  var TORSO_F = ['..ohjffffjjo..', '..ohhjffjjho..', '..ohhhjjjHho..', '..ohhhjjHhho..', '..ohhjjHhhho..', '..ohjjHhhhho..', '..ojjHHHHHHo..'];
  var TORSO_S = ['...ohhhhhhjfo.', '...ohhhhhhhjo.', '...ohhhhhhhjo.', '...ohhhhhhhjo.', '...ohhhhhhhjo.', '...oHhhhhhhjo.', '...oHHHHHHHjo.'];
  var TORSO_B = ['..ohhhhhhhho..', '..ohhhhhhhho..', '..ohhhhchhho..', '..ohhhcHchho..', '..ohhhhchhho..', '..ohHhhhhhHo..', '..oHHHHHHHHo..'];
  var LOW = {
    F: { stand: ['..oHhhhhhHo...'.slice(0,0)+'..oHhhhhhhHo..', '..ohhhoohhho..', '..offo..offo..', '..oooo..oooo..'],
      stepA: ['..oHhhhhhhHo..', '..ohhhoohhho..', '..offo..oFFo..', '..oooo...oo...'],
      stepB: ['..oHhhhhhhHo..', '..ohhhoohhho..', '..oFFo..offo..', '...oo...oooo..'],
      jump: ['..oHhhhhhhHo..', '.ohhhooooohho.', 'offo......offo', 'ooo........ooo'],
      kneel: ['.oHhhhhhhhhHo.', '.oooooooooooo.'],
      crouch: ['ohhhhhhhhhhhho', 'offoo....ooffo', 'oooo......oooo'] },
    S: { stand: ['...oHhhhhhhho.', '...ohhhhhhhho.', '.....offfo....', '.....oooooo...'],
      walkA: ['...oHhhhhhhho.', '...ohhhhhhhho.', '...oFo..offo..', '..ooo....oooo.'],
      walkP: ['...oHhhhhhhho.', '...ohhhhhhhho.', '.....offFo....', '.....oooooo...'],
      walkB: ['...oHhhhhhhho.', '...ohhhhhhhho.', '...ofo..oFFo..', '..ooo....oooo.'],
      kneel: ['...oHhhhhhhhhho', '..ofoooooooooo.'] }
  };
  LOW.B = { stand: LOW.F.stand, stepA: LOW.F.stepA, stepB: LOW.F.stepB };

  function setc(r, i, j, ch) { if (!r[i]) return; r[i] = r[i].substring(0, j) + ch + r[i].substring(j + 1); }
  function faceF(mood, gl) {
    var r = HEAD_F.slice();
    var L = [3, 4], R = [9, 10];
    function eyes(fn) { fn(L[0], L[1], 1); fn(R[1], R[0], -1); }
    // eyes
    if (gl) { eyes(function (a, b) { setc(r, 4, a, 'f'); setc(r, 5, a, 'f'); setc(r, 4, b, 'e'); setc(r, 5, b, 'e'); }); }
    if (mood === 'blink' || mood === 'sleep') eyes(function (a, b) { setc(r, 4, a, 'f'); setc(r, 4, b, 'f'); setc(r, 5, a, gl ? 'f' : 'e'); setc(r, 5, b, 'e'); });
    if (mood === 'happy') { eyes(function (a, b) { setc(r, 4, a, 'e'); setc(r, 4, b, 'e'); setc(r, 5, a, 'f'); setc(r, 5, b, 'f'); }); if (!gl) { setc(r, 5, 2, 'e'); setc(r, 5, 11, 'e'); } setc(r, 7, 2, 'p'); setc(r, 7, 11, 'p'); }
    if (mood === 'down') eyes(function (a, b) { setc(r, 4, a, 'F'); setc(r, 4, b, 'F'); setc(r, 5, a, gl ? 'f' : 'e'); setc(r, 5, b, 'e'); });
    if (mood === 'up') eyes(function (a, b) { setc(r, 3, b, 'e'); setc(r, 4, b, 'e'); setc(r, 5, a, 'f'); setc(r, 5, b, 'f'); setc(r, 4, a, gl ? 'f' : 'w'); });
    if (mood === 'shock') {
      eyes(function (a, b) { setc(r, 3, a, 'w'); setc(r, 3, b, 'w'); setc(r, 4, a, 'w'); setc(r, 4, b, 'e'); setc(r, 5, a, 'w'); setc(r, 5, b, 'w'); });
      setc(r, 2, 3, 'o'); setc(r, 2, 4, 'o'); setc(r, 2, 9, 'o'); setc(r, 2, 10, 'o');
    }
    // mouths
    if (mood === 'happy' || mood === 'smile') { setc(r, 8, 6, 'm'); setc(r, 8, 7, 'm'); setc(r, 8, 5, 'M'); setc(r, 8, 8, 'M'); setc(r, 9, 6, 'n'); setc(r, 9, 7, 'n'); }
    if (mood === 'talk') { setc(r, 8, 6, 'n'); setc(r, 8, 7, 'n'); setc(r, 9, 6, 'p'); setc(r, 9, 7, 'p'); }
    if (mood === 'shock') { setc(r, 8, 5, 'n'); setc(r, 8, 6, 'n'); setc(r, 8, 7, 'n'); setc(r, 8, 8, 'n'); setc(r, 9, 5, 'n'); setc(r, 9, 6, 'p'); setc(r, 9, 7, 'p'); setc(r, 9, 8, 'n'); }
    if (mood === 'focus') { setc(r, 8, 6, 'n'); setc(r, 8, 7, 'n'); if (!gl) { setc(r, 3, 3, 'o'); setc(r, 3, 4, 'o'); setc(r, 3, 9, 'o'); setc(r, 3, 10, 'o'); } }
    if (mood === 'sip') { setc(r, 8, 6, 'n'); setc(r, 8, 7, 'n'); }
    return r;
  }
  function faceS(mood, gl) {
    var r = HEAD_S.slice();
    if (gl) { setc(r, 4, 10, 'f'); setc(r, 5, 10, 'f'); setc(r, 4, 11, 'e'); setc(r, 5, 11, 'e'); }
    var a = gl ? 11 : 10, b = 11;
    if (mood === 'blink' || mood === 'sleep') { setc(r, 4, 10, 'f'); setc(r, 4, 11, 'f'); setc(r, 5, a, 'e'); setc(r, 5, b, 'e'); }
    if (mood === 'happy') { setc(r, 4, 10, gl ? 'f' : 'e'); setc(r, 4, 11, 'e'); setc(r, 5, 10, 'f'); setc(r, 5, 11, 'f'); setc(r, 7, 9, 'p'); setc(r, 8, 11, 'n'); }
    if (mood === 'down') { setc(r, 4, 10, 'F'); setc(r, 4, 11, 'F'); setc(r, 5, 11, 'e'); }
    if (mood === 'up') { setc(r, 3, 11, 'e'); setc(r, 4, 11, 'e'); setc(r, 5, 10, 'f'); setc(r, 5, 11, 'f'); }
    if (mood === 'shock') { setc(r, 3, 10, 'w'); setc(r, 3, 11, 'w'); setc(r, 4, 10, 'w'); setc(r, 4, 11, 'e'); setc(r, 5, 10, 'w'); setc(r, 5, 11, 'w'); setc(r, 8, 11, 'n'); setc(r, 9, 10, 'n'); }
    if (mood === 'talk') { setc(r, 8, 11, 'n'); setc(r, 8, 10, 'n'); }
    if (mood === 'focus') { setc(r, 3, 10, 'o'); setc(r, 3, 11, 'o'); }
    return r;
  }
  var GL_F = [[3, 3], [4, 3], [2, 4], [2, 5], [5, 4], [5, 5], [3, 6], [4, 6], [9, 3], [10, 3], [8, 4], [8, 5], [11, 4], [11, 5], [9, 6], [10, 6], [6, 4], [7, 4], [1, 4], [12, 4]];
  var GL_S = [[10, 3], [11, 3], [9, 4], [9, 5], [12, 4], [12, 5], [10, 6], [11, 6], [5, 4], [6, 4], [7, 4], [8, 4]];

  function stamp(x, y, s, c) { var x0 = Math.round(x - s / 2), y0 = Math.round(y - s / 2); for (var j = 0; j < s; j++) for (var i = 0; i < s; i++) px(x0 + i, y0 + j, c); }
  function seg(a, b, s, c, skip) {
    var n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
    for (var i = 0; i <= n; i++) { var u = i / n; if (skip && u * Math.hypot(b[0] - a[0], b[1] - a[1]) < skip) continue; stamp(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, s, c); }
  }
  // two-bone arm: shoulder S, hand target T, elbow on the side of pref ('out' = away from body centre cx, 'down')
  function arm(S, T, cx, pref, far) {
    var A = 4.4, B = 4.4, dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy);
    if (d > A + B - 0.2) { var k = (A + B - 0.2) / d; T = [S[0] + dx * k, S[1] + dy * k]; dx = T[0] - S[0]; dy = T[1] - S[1]; d = A + B - 0.2; }
    if (d < 1) d = 1;
    var ang = Math.atan2(dy, dx), al = Math.acos(Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d))));
    var e1 = [S[0] + A * Math.cos(ang + al), S[1] + A * Math.sin(ang + al)], e2 = [S[0] + A * Math.cos(ang - al), S[1] + A * Math.sin(ang - al)];
    var E;
    if (pref === 'down') E = e1[1] > e2[1] ? e1 : e2;
    else if (pref === 'up') E = e1[1] < e2[1] ? e1 : e2;
    else E = Math.abs(e1[0] - cx) > Math.abs(e2[0] - cx) ? e1 : e2;
    var Wr = [T[0] + (E[0] - T[0]) * 0.28, T[1] + (E[1] - T[1]) * 0.28];
    var sl = far ? C.H : C.h, sl2 = far ? C.k : C.H;
    seg(S, E, 4, C.o, 1.6); seg(E, Wr, 4, C.o); stamp(T[0], T[1], 4, C.o);
    seg(S, E, 2, sl); seg(E, Wr, 2, sl); stamp(Wr[0], Wr[1], 2, sl2);
    stamp(T[0], T[1], 2, far ? C.F : C.f);
    return T;
  }

  // items held at a hand (world coords), d = facing
  function item(name, h, d, a) {
    var x = Math.round(h[0]), y = Math.round(h[1]);
    if (name === 'ladle') { line(x, y - 2, x, y + 3, '#c9a46a'); px(x, y - 3, '#8a6a3a'); }
    if (name === 'taste') { line(x, y, x + d * 3, y + 1, '#c9a46a'); rect(x + d * 3 - (d < 0 ? 1 : 0), y + 1, 2, 1, '#8a6a3a'); }
    if (name === 'knife') { line(x + d, y, x + d * 4, y + (a || 0), '#d7dde3'); px(x + d, y, '#3a2a1a'); }
    if (name === 'scissors') { var o = a ? 1 : 0; px(x + d, y, '#b8bcc0'); px(x + d * 2, y - o, '#b8bcc0'); px(x + d * 3, y - o, '#d7dde3'); px(x + d * 2, y + o, '#b8bcc0'); px(x + d * 3, y + o, '#d7dde3'); px(x - d * 0, y + 1, '#d6463a'); }
    if (name === 'brush') { line(x, y - 3, x, y + 1, '#c9a46a'); px(x, y + 2, C.e); px(x, y + 3, C.e); }
    if (name === 'cup') { rect(x - 1, y - 2, 3, 3, '#7fa37a'); rect(x - 1, y - 2, 3, 1, '#a7c79f'); }
    if (name === 'tin') { var tl = a ? 1 : 0; rect(x - 1 + d * tl, y - 3, 3, 3, '#d6463a'); rect(x - 1 + d * tl, y - 4, 3, 1, C.c); }
    if (name === 'mag') { var mx = x + d * 3, my = y - 2; line(x, y, mx - d, my + 1, '#5a4a30'); circle(mx, my, 2, '#c9a04a', false); px(mx, my, '#cfe9f5'); px(mx - d, my, '#cfe9f5'); px(mx, my + 1, '#cfe9f5'); px(mx - d, my - 1, '#ffffff'); }
    if (name === 'receiver') { rect(x, y - 3, 1, 5, '#1e1e1e'); px(x + d, y - 3, '#1e1e1e'); px(x + d, y + 1, '#1e1e1e'); }
    if (name === 'env') { rect(x - 2, y - 3, 5, 3, C.c); rect(x - 1, y - 4, 4, 1, '#ffffff'); px(x, y - 2, RED); }
    if (name === 'crane') { spr(['y...y', '.yyy.', '..y..'], x - 2, y - 4, { y: GOLD }); }
    if (name === 'pipe') { }
  }

  // pose: { x: centre, y: feet, v: 'F'|'S'|'B', d: 1|-1, body, mood, a: [lx,ly], b: [lx,ly], ia, ib, hop, lean, gl, hat, band, pipe, armsOver }
  function makuShape(P) {
    var v = P.v || 'F', d = P.d || 1, body = P.body || 'stand';
    var gl = P.gl === undefined ? GLASSES : P.gl;
    var low = (LOW[v] && LOW[v][body]) || LOW[v].stand;
    var bow = /^bow/.test(body) ? +body.slice(3) : 0;
    var torsoRows = body === 'kneel' ? 5 : bow ? [7, 5, 3, 2][bow] : 7;
    var hgt = 11 + torsoRows + low.length;
    var ox = Math.round(P.x - 7), oy = Math.round(P.y - hgt + 1 + (P.hop || 0));
    return { v: v, d: d, body: body, gl: gl, low: low, bow: bow, torsoRows: torsoRows, ox: ox, oy: oy, hgt: hgt };
  }
  function toW(s, l) { return [s.d < 0 ? s.ox + 13 - l[0] : s.ox + l[0], s.oy + l[1]]; }
  var REST = { F: [[1, 19.5], [12, 19.5]], B: [[1, 19.5], [12, 19.5]], S: [[8, 20], [8, 20]] };
  var SHOULDER = { F: [[3, 12], [10, 12]], B: [[3, 12], [10, 12]], S: [[8, 12], [8, 12]] };
  function makuArms(P, s, which) {
    var v = s.v, rest = REST[v], sh = SHOULDER[v];
    var la = P.a || rest[0], lb = P.b || rest[1];
    if (s.body === 'kneel' && !P.a) la = [la[0], la[1] - 3];
    if (s.body === 'kneel' && !P.b) lb = [lb[0], lb[1] - 3];
    var SA = toW(s, sh[0]), SB = toW(s, sh[1]), TA = toW(s, la), TB = toW(s, lb);
    var cx = s.d < 0 ? s.ox + 6.5 : s.ox + 6.5;
    if (v === 'S') {
      if (which === 'far') { var ha = arm(SA, TA, cx, P.pa || 'down', true); if (P.ia) item(P.ia, ha, s.d, P.iaa); }
      if (which === 'near') { var hb = arm(SB, TB, cx, P.pb || 'down', false); if (P.ib) item(P.ib, hb, s.d, P.iba); }
      return;
    }
    if (which !== 'near') return;
    var h1 = arm(SA, TA, cx, P.pa || 'out', false), h2 = arm(SB, TB, cx, P.pb || 'out', false);
    if (P.ia) item(P.ia, h1, -1, P.iaa); if (P.ib) item(P.ib, h2, 1, P.iba);
  }
  function makuBody(P, s) {
    var v = s.v, x = s.ox, y = s.oy;
    var head, torso;
    if (v === 'F') { head = s.bow >= 2 ? TOP_F : faceF(s.bow ? 'blink' : P.mood, s.gl); torso = TORSO_F; }
    else if (v === 'S') { head = faceS(P.mood, s.gl); torso = TORSO_S; }
    else { head = HEAD_B; torso = TORSO_B; }
    var tr = s.bow ? torso.slice(7 - s.torsoRows) : torso.slice(0, s.torsoRows);
    if (s.body === 'kneel') tr = torso.slice(0, 5);
    var hy = y, ty = y + head.length, ly = ty + tr.length;
        var lean = P.lean || 0;
    var STR = opts.stripes === false ? null : { h: function (i, j) { return (i % 3 === 1) ? '#3b5aa3' : null; } };
    function sprS(rows, X, Y) {
      spr(rows, X, Y, null, s.d);
      if (!STR) return;
      for (var jj = 0; jj < rows.length; jj++) for (var ii = 0; ii < rows[jj].length; ii++) if (rows[jj][ii] === 'h' && ii % 3 === 1) px(s.d < 0 ? X + rows[jj].length - 1 - ii : X + ii, Y + jj, '#3b5aa3');
    }
    sprS(s.low, x, ly);
    sprS(tr, x, ty);
    if (v === 'F' && !s.bow && s.body !== 'kneel') { px(x + 2, ty + 5, C.j); px(x + 1, ty + 5, C.j); px(x + 1, ty + 6, C.j); px(x + 0, ty + 6, C.o); px(x + 1, ty + 7, C.o); px(x, ty + 5, C.o); px(x + 1, ty + 4, C.o); }
    spr(head, x + lean * s.d, hy + Math.abs(lean), null, s.d);
    var hx = x + lean * s.d, hyy = hy + Math.abs(lean);
    if (s.gl && s.bow < 2 && v !== 'B') {
      var gp = v === 'F' ? GL_F : GL_S, gy = P.mood === 'shock' ? -1 : 0;
      gp.forEach(function (q) { px(s.d < 0 ? hx + 13 - q[0] : hx + q[0], hyy + q[1] + gy, C.g); });
      if (v === 'F' && s.bow === 0) { px(hx + 3, hyy + 4 + gy, P.mood === 'shock' ? C.w : C.G); px(hx + 10, hyy + 4 + gy, P.mood === 'shock' ? C.w : C.G); }
      if (v === 'S') px(s.d < 0 ? hx + 13 - 10 : hx + 10, hyy + 4 + gy, C.G);
    }
    if (P.hat) { var a = '#8a6a45', b2 = '#6b4f30'; for (var j = -2; j <= 1; j++) for (var i = 2; i <= 11; i++) px(hx + i, hyy + j, (i + j) % 2 ? a : b2); rect(hx + 1, hyy + 1, 12, 1, b2); px(hx + (s.d > 0 ? 13 : 0), hyy + 2, b2); px(hx + (s.d > 0 ? 0 : 13), hyy + 1, b2); px(hx + 6, hyy - 3, a); }
    if (P.band) { rect(hx + 1, hyy + 2, 12, 1, C.w); px(hx + 13, hyy + 2, C.w); px(hx + 14, hyy + 3, C.w); px(hx + 6, hyy + 2, RED); px(hx + 7, hyy + 2, RED); }
    if (P.pipe && v === 'S') { var mx = s.d < 0 ? hx + 13 - 11 : hx + 11; px(mx + s.d, hyy + 8, '#3a2414'); px(mx + 2 * s.d, hyy + 8, '#3a2414'); px(mx + 3 * s.d, hyy + 7, '#6b4423'); px(mx + 3 * s.d, hyy + 6, '#6b4423'); }
    return { hx: hx, hy: hyy };
  }
  // queue Maku into the depth-sorted list
  function M(P) {
    var s = makuShape(P);
    shadow(s.ox + 2, s.ox + 11, P.y, 2);
    obj(P.y + 0.5, function () {
      if (s.v === 'S') makuArms(P, s, 'far');
      var hd = makuBody(P, s);
      if (P.armsOver === undefined) makuArms(P, s, 'near');
      if (P.after) P.after(s, hd);
    });
    if (P.armsOver !== undefined) obj(P.armsOver, function () { makuArms(P, s, 'near'); });
    return s;
  }

  // ---------- rooms ----------
  var STY = {
    washitsu: { wall: '#eadcbc', wall2: '#dccb9f', beam: '#5e3b1f', beam2: '#8a5a33', floor: 'tatami', post: '#8a5a33', T1: '#cfc581', T2: '#c2b873', TB: '#77804e' },
    showa: { wall: '#dfe3c6', wall2: '#b08655', beam: '#6b4a2b', beam2: '#8d6a44', floor: 'tatami', post: '#7a5a38', T1: '#d6c47a', T2: '#c8b66c', TB: '#80784a' },
    tokyo: { wall: '#f2f2ef', wall2: '#ebebe6', beam: '#e4e4df', beam2: '#cfcfca', floor: 'wood', post: '#cfcfca' },
    nagaya: { wall: '#c9b48c', wall2: '#a8946f', beam: '#3e2814', beam2: '#5a3a1e', floor: 'tatami', post: '#4a3018', T1: '#c2ae6a', T2: '#b39f5e', TB: '#6a5a3a' }
  }[ROOM] || {};
  var P0 = STY;
  var WOOD = '#8a5a33', WOODD = '#5e3b1f', WOODL = '#a8754a';
  var FLOOR = 27;

  function shell(t) {
    rect(0, 0, W, FLOOR, P0.wall);
    if (ROOM === 'showa') { rect(0, 19, W, 8, P0.wall2); for (var x = 1; x < 79; x += 3) rect(x, 19, 1, 8, '#9c7448'); rect(0, 18, W, 1, P0.beam2); }
    if (ROOM === 'washitsu') rect(0, 22, W, 5, P0.wall2);
    rect(0, 0, W, 3, P0.beam); rect(0, 3, W, 1, P0.beam2);
    rect(0, 4, 1, FLOOR - 4, P0.post); rect(79, 4, 1, FLOOR - 4, P0.post);
    if (ROOM === 'nagaya') { rect(17, 4, 2, FLOOR - 4, P0.post); rect(62, 4, 1, FLOOR - 4, P0.post); rect(0, 12, W, 1, P0.beam2); }
    rect(0, FLOOR - 1, W, 1, ROOM === 'tokyo' ? '#d0d0ca' : WOODD);
    // floor
    if (P0.floor === 'wood') {
      rect(0, FLOOR, W, H - FLOOR, '#c79a6a');
      for (var y = FLOOR; y < H; y += 2) { rect(0, y, W, 1, '#bd8f5f'); for (var xx = (y * 7) % 23; xx < W; xx += 23) px(xx, y + 1, '#a77a4c'); }
    } else {
      rect(0, FLOOR, W, H - FLOOR, P0.T1);
      for (var yy = FLOOR; yy < H; yy++) for (var x2 = yy % 2; x2 < W; x2 += 2) px(x2, yy, P0.T2);
      rect(0, 33, W, 1, P0.TB); [13, 40, 66].forEach(function (bx) { rect(bx, 34, 1, 6, P0.TB); }); [26, 53].forEach(function (bx) { rect(bx, FLOOR, 1, 6, P0.TB); });
    }
    if (ROOM === 'nagaya') { rect(0, FLOOR, 17, H - FLOOR, '#7d6d58'); for (var k = 0; k < 16; k++) px((k * 11) % 16, FLOOR + 1 + (k * 5) % 11, '#6c5d4a'); rect(17, FLOOR, 1, H - FLOOR, '#3e2814'); }
    if (ROOM === 'tokyo') { rect(22, 34, 34, 5, '#b8bcc4'); for (var r = 23; r < 55; r += 4) px(r, 36, '#a8acb4'); }
  }
  function windowArea(t) {
    var sky = SKY;
    function outside(x0, x1, y0, y1) {
      rect(x0, y0, x1 - x0, y1 - y0, sky);
      if (night) { [[48, 8], [52, 7], [58, 9], [55, 11], [47, 12], [60, 7]].forEach(function (s, i) { if (s[0] < x1 && s[1] < y1) px(s[0], s[1], (t + i * 3) % 9 < 6 ? '#f4efc8' : '#6c7aa0'); }); rect(56, 8, 3, 3, '#f4efc8'); px(56, 8, sky); px(56, 9, sky); }
      else { var cx = 44 + (Math.floor(t / 6) % 22); [[0, 1], [1, 0], [2, 0], [3, 1], [1, 1], [2, 1], [4, 1]].forEach(function (c) { var x = cx + c[0]; if (x >= x0 && x < x1) px(x, 8 + c[1], '#ffffff'); }); }
      var bld = ROOM === 'nagaya' ? [[x0, 16], [53, 15]] : [[x0, 15], [48, 13], [51, 16], [53, 12], [56, 14], [59, 16]];
      bld.forEach(function (b, i) {
        var w = (bld[i + 1] ? bld[i + 1][0] : x1) - b[0];
        rect(b[0], b[1], w, y1 - b[1], ROOM === 'nagaya' ? (night ? '#1c1a22' : '#5a5048') : (night ? '#0f1529' : '#7aa3c2'));
        if (night && ROOM !== 'nagaya') for (var yy = b[1] + 1; yy < y1 - 1; yy += 2) for (var xx = b[0] + 1; xx < b[0] + w - 1; xx += 2) if ((xx * 7 + yy * 3 + i) % 4 === 0) px(xx, yy, '#ffd25a');
      });
    }
    if (ROOM === 'tokyo') {
      box(44, 4, 18, FLOOR - 4, '#c9ccd0'); outside(46, 60, 6, FLOOR - 1);
      rect(46, 18, 14, 1, '#8e959c'); for (var x = 46; x < 60; x += 2) rect(x, 19, 1, FLOOR - 20, '#8e959c');
      rect(46, 10, 14, 1, '#7a7f85');
      var sw = Math.floor(t / 8) % 2;
      rect(48 + sw, 11, 4, 5, '#e8553d'); rect(47 + sw, 11, 6, 1, '#e8553d'); rect(55 - sw, 11, 3, 6, '#f6f2e7');
      rect(53, 6, 1, FLOOR - 7, '#b9bec4');
      return;
    }
    if (ROOM === 'nagaya') {
      box(44, 5, 18, 16, '#3e2814'); outside(46, 60, 7, 19);
      rect(46, 7, 14, 12, night ? '#2a2a33' : '#e8dcc0'); for (var lx = 47; lx < 60; lx += 2) rect(lx, 7, 1, 12, '#5a3a1e');
      rect(43, 20, 20, 1, '#5a3a1e');
      return;
    }
    box(44, 5, 18, 16, WOODD); outside(46, 60, 7, 19);
    if (ROOM === 'showa') {
      rect(46, 7, 14, 6, night ? '#3a4560' : '#cfe0e8'); for (var gx = 46; gx < 60; gx += 3) rect(gx, 7, 1, 6, '#e8eef0');
      rect(53, 7, 1, 12, WOODD); rect(46, 12, 14, 1, WOODD);
      box(42, 5, 4, 16, '#e39a4f'); box(59, 5, 4, 16, '#e39a4f'); px(43, 9, '#f6d29a'); px(60, 13, '#f6d29a');
    } else {
      rect(46, 7, 4, 12, '#f4eedd'); rect(48, 7, 1, 12, WOODD); for (var gy = 10; gy < 19; gy += 4) rect(46, gy, 4, 1, WOODD);
    }
    rect(43, 20, 20, 1, WOODL);
  }
  function lamp() {
    if (ROOM === 'showa') { rect(32, 4, 9, 1, '#f6f6f0'); rect(33, 5, 7, 1, night ? '#fffbe0' : '#e8e8e0'); line(36, 6, 36, 9, '#555555'); px(36, 10, RED); return; }
    if (ROOM === 'tokyo') { rect(32, 4, 9, 1, '#ffffff'); rect(33, 5, 7, 1, night ? '#fffef2' : '#f0f0ec'); return; }
    if (ROOM === 'nagaya') { px(36, 4, '#3e2814'); rect(35, 5, 3, 1, '#3e2814'); box(34, 6, 5, 4, night ? '#ffd98a' : '#e8d3a0'); rect(34, 6, 5, 1, '#3e2814'); rect(34, 9, 5, 1, '#3e2814'); return; }
    px(36, 4, WOODD); rect(35, 5, 3, 1, '#2a2a2a'); box(34, 6, 5, 4, night ? '#ffd98a' : '#f4c56a'); rect(34, 7, 5, 1, '#d9a24a'); rect(35, 10, 3, 1, '#2a2a2a');
  }
  function decor() {
    if (ROOM === 'showa') { circle(74, 7, 2, '#5a3a1e', true); px(74, 7, '#f6f2e7'); px(74, 6, INK); box(72, 10, 5, 7, '#ffffff'); rect(72, 10, 5, 1, RED); [[73, 12], [75, 12], [74, 14], [73, 15]].forEach(function (p) { px(p[0], p[1], '#555555'); }); return; }
    if (ROOM === 'tokyo') { box(71, 6, 7, 9, '#2b2b2b'); rect(72, 7, 5, 7, GOLD); circle(74, 10, 1, RED, true); rect(72, 12, 5, 2, '#2e6fa8'); return; }
    rect(72, 5, 5, 1, WOODD); rect(72, 6, 5, 12, ROOM === 'nagaya' ? '#5a6b52' : '#6b7f5e'); rect(73, 7, 3, 10, '#f3ecd9');
    px(74, 8, '#d6463a'); px(74, 12, '#8a8f99'); rect(73, 13, 3, 1, '#8a8f99'); px(74, 13, '#ffffff'); rect(72, 18, 5, 1, WOODD);
  }
  // back-wall furniture (depth-sorted, bases 29-30)
  function kitchen(t) {
    obj(30, function () {
      if (ROOM === 'nagaya') {
        box(2, 25, 16, 5, '#a8673f'); rect(2, 25, 16, 1, '#8b5233'); rect(4, 27, 3, 2, '#2a1a10'); rect(11, 27, 3, 2, '#2a1a10');
        var fl = Math.floor(t / 2) % 2; px(5, 28, fl ? '#ff8a2a' : '#ffd04a'); px(12, 28, fl ? '#ffd04a' : '#ff8a2a');
        rect(2, 10, 14, 1, WOOD); rect(3, 7, 2, 3, '#c9b48c'); rect(6, 8, 2, 2, '#e9e2cf'); rect(11, 7, 3, 3, '#7a5a38');
        return;
      }
      var top = ROOM === 'tokyo' ? '#b8bdc2' : ROOM === 'showa' ? '#c9ced3' : '#d9d3c7', body = ROOM === 'tokyo' ? '#f4f4f1' : ROOM === 'showa' ? '#e7e2d0' : WOOD;
      box(1, 6, 9, 5, ROOM === 'tokyo' ? '#f7f7f4' : ROOM === 'showa' ? '#d9dccf' : WOODL); rect(5, 6, 1, 5, mul(ROOM === 'tokyo' ? '#f7f7f4' : WOODL, 0.8));
      box(10, 5, 7, 4, ROOM === 'showa' ? '#c9ced3' : '#9aa0a6'); rect(11, 9, 5, 1, '#7b8086');
      rect(1, 13, 8, 1, WOOD); rect(2, 11, 2, 2, '#e9e2cf'); rect(5, 11, 2, 2, '#d6463a');
      rect(1, 25, 17, 2, top); box(1, 27, 17, 3, body); rect(8, 27, 1, 3, mul(body, 0.75)); px(6, 28, '#e0c080'); px(10, 28, '#e0c080');
      rect(3, 24, 5, 1, '#9aa3ab'); rect(2, 24, 1, 1, '#7b8086');
      if (ROOM === 'tokyo') { box(17, 15, 5, 15, '#f9f9f7'); rect(17, 21, 5, 1, '#d8d8d3'); px(18, 18, '#9aa0a6'); px(18, 23, '#9aa0a6'); }
    });
  }
  function shelf() {
    if (ROOM === 'tokyo') return;
    obj(29, function () {
      var BK = ['#c0392b', '#2e6fa8', '#3e8e5a', '#e0b33a', '#7d4e9e', '#e9e2cf'];
      if (ROOM === 'showa') {
        box(19, 10, 7, 20, '#7a5233'); rect(20, 11, 5, 8, '#cfe3ea'); rect(22, 11, 1, 8, '#7a5233'); rect(20, 15, 5, 1, '#7a5233');
        [[20, 12], [23, 12], [20, 16], [23, 16]].forEach(function (p, i) { rect(p[0], p[1], 2, 2, i % 2 ? '#f6f2e7' : '#5a8fc0'); });
        rect(20, 21, 5, 8, '#6b4627'); px(21, 25, '#e0c080'); px(23, 25, '#e0c080');
        return;
      }
      var fr = ROOM === 'nagaya' ? '#5a3a1e' : WOOD;
      box(19, 10, 7, 20, fr); rect(20, 11, 5, 18, mul(fr, 0.65));
      [11, 17, 23].forEach(function (sy, k) {
        rect(20, sy + 5, 5, 1, fr);
        for (var i = 0; i < 5; i++) { var hh = 3 + ((i + k) % 2); rect(20 + i, sy + 5 - hh, 1, hh, ROOM === 'nagaya' ? ['#c9b48c', '#7a5a38', '#e9e2cf'][(i + k) % 3] : BK[(i + k * 2) % 6]); }
      });
      rect(21, 7, 3, 3, '#d6463a'); px(22, 8, C.w); px(21, 7, P0.wall); px(23, 7, P0.wall); if (opts.daruma) px(22, 8, C.e);
    });
  }
  function bonsai(t, snipped) {
    obj(29, function () {
      var stand = ROOM === 'tokyo' ? '#f4f4f1' : WOOD;
      box(27, 25, 7, 3, stand); px(28, 28, WOODD); px(32, 28, WOODD); rect(28, 28, 1, 2, WOODD); rect(32, 28, 1, 2, WOODD);
      rect(28, 23, 5, 1, ROOM === 'tokyo' ? '#d8d8d3' : '#2c5684'); rect(29, 24, 3, 1, ROOM === 'tokyo' ? '#ffffff' : '#3a6ea5');
      var TR = '#6b4423', G = '#3f7d3a', GL = '#5aa04a', GD = '#2f5f2c';
      [[30, 22], [30, 21], [29, 20], [29, 19], [30, 18], [31, 17], [31, 16], [28, 19], [27, 19]].forEach(function (q) { px(q[0], q[1], TR); });
      rect(24, 17, 5, 2, G); rect(25, 16, 3, 1, GL); rect(24, 18, 5, 1, GD);
      rect(29, 14, 5, 2, G); rect(30, 13, 3, 1, GL); rect(29, 15, 5, 1, GD);
      if (!snipped) { px(34, 14, G); px(33, 12, G); }
      rect(30, 19, 3, 1, G); px(31, 18, GL); rect(30, 20, 3, 1, GD);
    });
  }
  function tansu(t) {
    obj(30, function () {
      if (ROOM === 'showa') {
        box(63, 21, 9, 9, '#7a5233'); rect(64, 22, 7, 5, night ? '#3d4d5a' : '#59646b'); if (t % 6 < 3) px(65 + (t % 5), 23, '#a7c4d6');
        px(66, 28, '#e0c080'); px(68, 28, '#e0c080'); line(65, 20, 63, 15, '#555555'); line(69, 20, 71, 15, '#555555');
      } else if (ROOM === 'tokyo') { box(62, 25, 11, 5, '#f4f4f1'); rect(62, 27, 11, 1, '#d8d8d3'); }
      else { box(63, 24, 9, 6, ROOM === 'nagaya' ? '#5a3a1e' : WOOD); rect(63, 26, 9, 1, WOODD); rect(63, 28, 9, 1, WOODD); px(67, 25, '#c8c8c8'); px(67, 27, '#c8c8c8'); }
      var by = ROOM === 'showa' ? 15 : ROOM === 'tokyo' ? 20 : 19;
      if (ROOM === 'tokyo') { box(63, 20, 9, 5, '#8fcbe6'); rect(63, 20, 9, 1, '#cfe9f5'); rect(63, 24, 9, 1, '#5aa04a'); }
      else if (ROOM !== 'showa') { rect(65, by, 5, 1, '#cfe9f5'); rect(64, by + 1, 7, 3, '#8fcbe6'); rect(65, by + 4, 5, 1, '#8fcbe6'); px(64, by + 1, '#e6f6fc'); }
      if (ROOM === 'showa') { rect(64, 18, 6, 3, '#8fcbe6'); rect(64, 18, 6, 1, '#cfe9f5'); by = 17; }
      var fxx = 66 + [0, 1, 2, 3, 2, 1][Math.floor(t / 3) % 6];
      px(fxx, by + 2, '#ff7a2a'); px(fxx + (Math.floor(t / 3) % 6 < 3 ? -1 : 1), by + 2, '#ffb070');
    });
  }
  var BOWL = { washitsu: [67, 19], nagaya: [67, 19], showa: [67, 18], tokyo: [67, 20] }[ROOM] || [67, 19];
  function table() {
    shadow(30, 47, 35, 2);
    obj(35, function () {
      if (ROOM === 'showa') {
        rect(31, 27, 16, 1, '#a8754a'); box(29, 28, 20, 6, '#c0603a'); for (var x = 30; x < 48; x += 3) rect(x, 29, 1, 4, '#d98b4e'); rect(29, 33, 20, 1, '#9a4a2c'); rect(30, 34, 18, 1, '#7a3a22');
        return;
      }
      var top = ROOM === 'tokyo' ? '#d9c3a0' : WOODL, side = ROOM === 'tokyo' ? '#c2a884' : WOOD;
      rect(30, 29, 18, 3, top); if (SHADE !== 'flat') { rect(30, 29, 18, 1, mul(top, 1.1)); rect(47, 29, 1, 3, mul(top, 0.9)); }
      rect(30, 32, 18, 1, side); rect(31, 33, 1, 2, WOODD); rect(46, 33, 1, 2, WOODD); rect(33, 33, 1, 1, mul(WOODD, 0.8)); rect(44, 33, 1, 1, mul(WOODD, 0.8));
    });
  }
  function futon(sleeping) {
    shadow(56, 79, 39, 1);
    var mat = ROOM === 'tokyo' ? '#e6e9ee' : '#f0ece4', cover = ROOM === 'tokyo' ? '#7d9bc2' : ROOM === 'nagaya' ? '#3f5a8a' : '#e48aa8';
    obj(39, function () {
      box(56, 33, 24, 4, mat); rect(56, 37, 24, 2, mul(mat, 0.86)); rect(71, 31, 7, 3, ROOM === 'tokyo' ? '#ffffff' : '#9fc4d8'); rect(71, 33, 7, 1, mul(ROOM === 'tokyo' ? '#ffffff' : '#9fc4d8', 0.85));
      if (!sleeping) { box(56, 32, 9, 4, cover); px(58, 33, C.w); px(62, 34, C.w); px(60, 35, mul(cover, 0.85)); }
    });
    return cover;
  }

  // ---------- effects ----------
  function steam(x, y, t, n, h) {
    for (var i = 0; i < n; i++) { var age = (t + i * 4) % 12; var yy = y - Math.floor(age / 2); if (yy < y - (h || 7)) continue; px(x + i * 2 + (Math.floor(age / 3) % 2), yy, age < 8 ? '#ffffff' : '#ece6da'); }
  }
  function sparkle(x, y, t) { if (t % 4 < 2) { px(x, y, GOLD); px(x - 1, y, '#fff3c4'); px(x + 1, y, '#fff3c4'); px(x, y - 1, '#fff3c4'); px(x, y + 1, '#fff3c4'); } else px(x, y, '#fff3c4'); }
  function bubble(x, y, w, h) { rect(x + 1, y, w - 2, h, C.w); rect(x, y + 1, w, h - 2, C.w); rect(x + 1, y + h, w - 2, 1, '#cfc6b4'); }

  // ---------- stations ----------
  var ST = {
    cook: { x: 24, y: 32, v: 'S', d: -1 }, bonsai: { x: 43, y: 31, v: 'S', d: -1 }, table: { x: 38, y: 30, v: 'F', body: 'kneel' },
    laptop: { x: 24, y: 34, v: 'S', d: 1, body: 'kneel' }, scope: { x: 42, y: 32, v: 'S', d: 1 }, fish: { x: 58, y: 31, v: 'S', d: 1 },
    stage: { x: 49, y: 38, v: 'F' }, nap: { x: 66, y: 36, v: 'F' }
  };
  function at(st, P) { var o = { x: st.x, y: st.y, v: st.v, d: st.d, body: st.body }; for (var k in P) o[k] = P[k]; return o; }

  // ---------- scenes ----------
  var S = {};
  S.idle = function (t) {
    var s = seq(t, [[14, 'stand'], [3, 'look'], [3, 'look2'], [8, 'stand'], [8, 'stretch'], [4, 'glasses'], [6, 'stand']]);
    var bob = (t % 10 < 5) ? 0 : 0;
    var P = at(ST.stage, { mood: blinkM(t, 'open') });
    if (s.v === 'look') P.mood = 'up';
    if (s.v === 'stretch') { var up = s.k < 2 ? [[0, 8], [13, 8]] : [[2, 2], [11, 2]]; P.a = up[0]; P.b = up[1]; P.pa = 'out'; P.pb = 'out'; P.mood = s.k > 1 ? 'happy' : 'blink'; if (s.k > 1) P.hop = -1; }
    if (s.v === 'glasses') { P.b = [10, 4 - (s.k % 2)]; P.pb = 'down'; P.mood = 'focus'; }
    M(P);
  };
  S.cook = function (t, fast) {
    var st = ST.cook;
    // stir: the ladle hand circles over the pot, the other hand holds the handle; then a taste and a nod
    var s = seq(t, [[16, 'stir'], [3, 'lift'], [4, 'taste'], [3, 'nod']]);
    var ring = [[14, 11], [15, 10], [16, 11], [15, 12]], P = at(st, { mood: blinkM(t, 'focus') });
    P.a = [13, 12]; P.pa = 'down';
    if (s.v === 'stir') { P.b = ring[Math.floor(s.k / (fast ? 1 : 2)) % 4]; P.ib = 'ladle'; }
    if (s.v === 'lift') { P.b = [14, 10 - s.k]; P.ib = 'ladle'; P.mood = 'open'; }
    if (s.v === 'taste') { P.b = [12, 10]; P.ib = 'taste'; P.mood = s.k < 2 ? 'sip' : 'happy'; }
    if (s.v === 'nod') { P.b = [9, 17]; P.mood = 'happy'; P.lean = s.k === 1 ? 1 : 0; }
    obj(30.2, function () { pot(t); });
    M(P);
    after(function () { steam(12, 20, t, 2, 6); if (s.v === 'nod' && !fast) sparkle(26, 9, t); });
    if (!fast) pop('+1 TOOL', '#ffffff', 26, 12, t % 26 - 18, 8);
  };
  function pot(t) {
    for (var i = 0; i < 4; i++) px(12 + i, 25, (t + i) % 2 ? '#ff8a2a' : '#ffd04a');
    box(11, 22, 6, 3, '#4a4f55'); rect(11, 22, 6, 1, '#7b8086'); rect(12, 22, 4, 1, '#d8c48a'); px(10, 23, '#2a2a2a'); px(17, 23, '#2a2a2a');
  }
  S.combo = function (t) {
    var st = ST.cook, P = at(st, { mood: 'focus', a: [14, 13], pa: 'down' });
    var up = t % 2 === 0;
    P.b = up ? [15, 9] : [15, 12]; P.ib = 'knife'; P.iba = up ? -1 : 1;
    M(P);
    after(function () {
      rect(9, 24, 9, 1, '#c9a46a'); rect(9, 23, 9, 1, '#e3c48c');
      for (var i = 0; i < 4; i++) px(10 + i, 22, i % 2 ? '#e8553d' : '#5aa04a');
      if (!up) { px(6 - (t % 3), 20 - (t % 4), '#5aa04a'); px(5 + (t % 2), 18, '#f2c14e'); }
    });
    var n = LIVE.combo || (Math.floor((t % 56) / 5) + 1);
    for (var k = 0; k < 3; k++) pop('+1 TOOL', '#ffffff', 26 + k * 3, 14, (t + k * 2) % 5 + k * 5, 14);
    var col = n >= 8 ? RED : n >= 5 ? '#ff9a3c' : n >= 3 ? GOLD : '#ffffff';
    if (n >= 2) say(40, 6, 'COMBO x' + n, col, INK);
    if (n >= 5) after(function () { sparkle(38, 7, t); sparkle(52, 7, t + 2); });
  };
  S.surprise = function (t) {
    // the slip-up, after the FF6 surprised frames: flinch, jump with arms flung up, land, then an embarrassed scratch
    var p = t % 40;
    if (p < 10) { S.cook(p, true); return; }
    var st = ST.cook, k = p - 10;
    var ph = k < 2 ? 'flinch' : k < 6 ? 'jump' : k < 8 ? 'land' : k < 12 ? 'look' : 'scratch';
    var P = { x: st.x, y: st.y, v: 'F' };
    if (ph === 'flinch') { P.mood = 'shock'; P.a = [3, 9]; P.b = [10, 9]; P.pa = 'out'; P.pb = 'out'; P.hop = 1; }
    if (ph === 'jump') { P.mood = 'shock'; P.body = 'jump'; P.hop = k < 4 ? -4 : -3; P.a = [-2, 6]; P.b = [15, 6]; P.pa = 'out'; P.pb = 'out'; }
    if (ph === 'land') { P.mood = 'shock'; P.body = 'crouch'; P.a = [-2, 12]; P.b = [15, 12]; }
    if (ph === 'look') { P.mood = 'down'; P.a = [1, 17]; P.b = [12, 17]; }
    if (ph === 'scratch') { P.mood = (k % 4 < 2) ? 'smile' : 'blink'; P.a = [1, 17]; P.b = [12 + (k % 2), 2]; P.pb = 'out'; }
    M(P);
    after(function () {
      pot(t);
      var ly = Math.min(36, 22 + k * 2); line(24, ly, 27, ly - 1, '#c9a46a'); px(28, ly - 1, '#8a6a3a');
      if (ph === 'flinch' || ph === 'jump') { var sp = k; px(st.x - 9 - sp, 12 + (sp >> 1), '#9fd3f2'); px(st.x + 9 + sp, 12 + (sp >> 1), '#9fd3f2'); px(st.x - 8 - sp, 10, '#9fd3f2'); }
      if (ph === 'scratch' || ph === 'look') { px(st.x + 7, 14 + (k % 3), '#9fd3f2'); px(st.x + 7, 13 + (k % 3), '#cfeaf8'); }
    });
    if (ph === 'flinch' || ph === 'jump' || ph === 'land') say(st.x - 1, 2 + (ph === 'jump' ? -0 : 2), '!', '#ffffff', RED);
    if (k >= 4) say(30, 14, 'OOPS', RED, INK);
    if (k >= 10) say(30, 18, 'COMBO 0', '#bfb6a8', INK);
  };
  S.study = function (t) {
    var st = ST.table, s = seq(t, [[10, 'read'], [3, 'turn'], [10, 'read'], [3, 'turn'], [6, 'found']]);
    var P = at(st, { mood: blinkM(t, 'down'), armsOver: 35.5 });
    P.a = [3, 16]; P.b = [10, 16];
    if (s.v === 'turn') { P.b = [10 - s.k * 3, 15 - (s.k === 1 ? 2 : 0)]; }
    if (s.v === 'found') { P.mood = 'up'; P.b = [s.k % 2 ? 9 : 8, 13]; }
    M(P);
    var bx = st.x - 7 + 3, by = st.y - 17 + 13;
    obj(35.6, function () {
      rect(bx, by, 4, 4, C.w); rect(bx + 4, by, 4, 4, '#ece4d2'); rect(bx + 3, by, 2, 4, '#c9bfa8'); rect(bx - 1, by + 4, 10, 1, '#2e6fa8');
      for (var i = 0; i < 3; i++) { px(bx + 1, by + 1 + i, '#b9b2a0'); px(bx + 6, by + 1 + i, '#b9b2a0'); }
      if (s.v === 'turn') { var fx2 = bx + 6 - s.k * 3; rect(fx2, by - 1, 2, 4, C.w); }
      rect(42, 29, 4, 1, '#2e6fa8'); rect(42, 30, 4, 1, '#c0392b');
    });
    if (s.v === 'found') { say(st.x + 4, 10, '!', GOLD, INK); pop('+1 READ', '#ffffff', 50, 20, s.k, 6); }
  };
  S.edit = function (t) {
    // the day job: typing on a laptop at the low table
    var st = ST.laptop, s = seq(t, [[14, 'type'], [4, 'think'], [10, 'type'], [5, 'done']]);
    var P = at(st, { mood: blinkM(t, 'focus') });
    if (s.v === 'type') { var a = s.k % 2; P.b = [13 + a, 12 + (a ? 0 : 1)]; P.a = [14 - a, 12 + a]; P.pb = 'down'; P.pa = 'down'; }
    if (s.v === 'think') { P.b = [10, 5]; P.a = [13, 12]; P.mood = 'up'; }
    if (s.v === 'done') { P.b = [9, 2]; P.a = [13, 12]; P.mood = 'happy'; P.pb = 'down'; }
    M(P);
    shadow(20, 30, 35, 1);
    obj(33.9, function () { box(18, 33, 12, 3, '#6b4a8a'); rect(18, 33, 12, 1, '#8a68aa'); });
    obj(35.7, function () {
      rect(31, 30, 7, 1, '#9aa0a6'); rect(31, 29, 7, 1, '#c3c8cd');
      var sx = 37; rect(sx, 22, 1, 8, '#6f757b'); rect(sx + 1, 22, 4, 7, '#1b2333'); rect(sx + 1, 22, 4, 1, '#3a4660');
      var L = ['#7fd1a8', '#f2c14e', '#9fc4f2', '#e88a7a', '#7fd1a8', '#cfcfcf'];
      for (var i = 0; i < 5; i++) { var w = 1 + ((i * 3 + Math.floor(t / 2)) % 3); rect(sx + 1 + (i % 2), 23 + i, w, 1, L[(i + Math.floor(t / 4)) % 6]); }
    });
    if (s.v === 'type' && t % 3 === 0) after(function () { px(34 + (t % 4), 27 - (t % 2), '#cfe8ff'); });
    if (s.v === 'done') { pop('+1 EDIT', '#ffffff', 44, 18, s.k, 6); after(function () { sparkle(30, 14, t); }); }
  };
  S.write = function (t) {
    // calligraphy for a new file: one stroke at a time, then the sheet goes up
    var st = ST.table, p = t % 40;
    var P = at(st, { mood: p >= 26 ? 'happy' : blinkM(t, 'down'), armsOver: 35.5 });
    var sk = [[34, 30], [35, 30], [36, 31], [37, 30], [38, 31], [39, 30], [40, 31]];
    var n = Math.min(sk.length, Math.floor(p / 3));
    if (p < 24) { var cur = sk[Math.min(sk.length - 1, n)]; P.b = [cur[0] - (st.x - 7), cur[1] - (st.y - 17) - 4]; P.ib = 'brush'; P.a = [3, 15]; P.pb = 'down'; }
    else if (p < 26) { P.a = [3, 13]; P.b = [10, 13]; }
    else { P.a = [1, 1]; P.b = [12, 1]; P.mood = 'happy'; }
    M(P);
    obj(35.6, function () {
      if (p < 26) { rect(33, 29, 9, 3, C.w); rect(33, 31, 9, 1, '#e3ddd0'); for (var i = 0; i < n; i++) px(sk[i][0], sk[i][1], C.e); rect(43, 29, 2, 2, '#2a2a2a'); }
      else {
        var x0 = st.x - 7 + 2, y0 = st.y - 17 - 9;
        rect(x0, y0, 10, 9, C.w); rect(x0, y0, 10, 1, '#d8d2c6');
        rect(x0 + 4, y0 + 1, 1, 7, C.e); rect(x0 + 2, y0 + 3, 6, 1, C.e); px(x0 + 2, y0 + 7, C.e); px(x0 + 3, y0 + 6, C.e); px(x0 + 6, y0 + 6, C.e); px(x0 + 7, y0 + 7, C.e); px(x0 + 8, y0 + 7, RED);
      }
    });
    if (p >= 26) { pop('+1 FILE', '#ffffff', 52, 14, p - 26, 12); }
  };
  S.bonsai = function (t) {
    var st = ST.bonsai, s = seq(t, [[3, 'reach'], [2, 'open'], [2, 'snip'], [2, 'open'], [2, 'snip'], [4, 'look'], [3, 'reach'], [2, 'open'], [2, 'snip'], [6, 'step']]);
    var P = at(st, { mood: blinkM(t, 'focus') });
    P.a = [13, 7]; P.pa = 'down';
    P.b = [12, 9]; P.ib = 'scissors'; P.iba = (s.v === 'open' || s.v === 'reach') ? 1 : 0;
    if (s.v === 'reach') P.b = [11 + s.k * 0.5, 10 - s.k * 0.5];
    if (s.v === 'look') { P.b = [7, 18]; P.a = [10, 16]; P.mood = 'up'; P.lean = 0; }
    if (s.v === 'step') { P.b = [7, 18]; P.a = [9, 18]; P.mood = 'happy'; P.ib = null; P.x = st.x + (s.k < 3 ? 1 : 0); }
    M(P);
    after(function () {
      var age = t % 14; if (age < 12) { px(33 - Math.floor(age / 4), 16 + age, age % 4 < 2 ? '#5aa04a' : '#3f7d3a'); }
      var age2 = (t + 7) % 14; if (age2 < 12) px(34 - Math.floor(age2 / 5), 15 + age2, '#3f7d3a');
    });
    if (s.v === 'step') pop('+1 PLAN', '#ffffff', 46, 8, s.k, 6);
  };
  S.web = function (t) {
    // A: telescope on a tripod at the window, Maku at the eyepiece, a round scope view in the corner
    var st = ST.scope, s = seq(t, [[6, 'look'], [3, 'focus'], [6, 'look'], [3, 'focus'], [8, 'found']]);
    var P = at(st, { mood: s.v === 'found' ? 'happy' : 'blink', lean: s.v === 'found' ? 0 : 1 });
    P.a = [15, 8]; P.pa = 'down';
    P.b = s.v === 'focus' ? [12, 11 - (s.k % 2)] : [12, 11];
    if (s.v === 'found') { P.b = [9, 3]; P.pb = 'down'; P.mood = 'happy'; }
    obj(31.5, function () {
      line(50, 31, 53, 22, '#4a4a4a'); line(56, 31, 53, 22, '#4a4a4a'); line(53, 31, 53, 22, '#3a3a3a');
      for (var k = 0; k < 3; k++) line(47, 16 + k, 60, 10 + k, k === 1 ? '#e0b85a' : '#a8822e');
      rect(59, 9, 2, 5, '#6b5220'); rect(46, 16, 2, 3, '#3a3a3a'); px(52, 17, '#6b5220'); px(52, 18, '#6b5220');
    });
    M(P);
    after(function () {
      var ss = t % 26;
      circle(10, 13, 8, '#111111', true); circle(10, 13, 7, night ? '#1c2747' : '#bfe4f7', true);
      if (night) { circle(10 + (ss < 13 ? 0 : 1), 13, 4, '#f4efc8', true); px(9, 12, '#d8d0a0'); px(12, 14, '#d8d0a0'); }
      else { px(7 + ss % 8, 11, '#333333'); px(8 + ss % 8, 10, '#333333'); px(6 + ss % 8, 10, '#333333'); rect(5, 16, 10, 3, '#7aa3c2'); }
      circle(10, 13, 8, '#c9a04a', false);
    });
    if (s.v === 'found') { say(21, 4, 'FOUND!', GOLD, INK); pop('+1 WEB', '#ffffff', 21, 8, s.k, 6); }
  };
  S.detective = function (t) {
    // B: deerstalker, pipe and magnifying glass; walks, stops, inspects, thinks, finds
    var path = [[20, 0, 'walk'], [30, 7, 'walk'], [30, 17, 'inspect'], [52, 28, 'walk'], [52, 40, 'inspect'], [22, 55, 'walk']];
    var p = t % 55, x = 20, mode = 'walk', k = 0, dir = 1;
    for (var i = 0; i < path.length - 1; i++) if (p >= path[i][1] && p < path[i + 1][1]) {
      var A = path[i], B = path[i + 1], u = (p - A[1]) / (B[1] - A[1]);
      x = Math.round(A[0] + (B[0] - A[0]) * u); mode = A[0] === B[0] ? 'inspect' : 'walk'; k = p - A[1]; dir = B[0] >= A[0] ? 1 : -1;
      if (mode === 'inspect') dir = 1;
    }
    var P = { x: x, y: 31, v: 'S', d: dir, hat: true, pipe: true, mood: 'focus' };
    if (mode === 'walk') { var wf = ['walkA', 'walkP', 'walkB', 'walkP'][Math.floor(p / 2) % 4]; P.body = wf; var sw = wf === 'walkA' ? 1 : wf === 'walkB' ? -1 : 0; P.b = [10, 14]; P.ib = 'mag'; P.a = [7 - sw * 2, 19]; P.pb = 'down'; if (wf === 'walkP') P.hop = -1; }
    else { P.lean = 1; P.b = [11, 12]; P.ib = 'mag'; P.a = [10, 9]; P.pa = 'down'; P.mood = k > 5 ? 'up' : 'focus'; }
    M(P);
    after(function () { var mx = x + (dir > 0 ? 6 : -6); for (var j = 0; j < 3; j++) { var age = (t + j * 3) % 9; px(mx + (age % 2) + dir * 2, 16 - age, age < 6 ? '#e8e8e8' : '#cfcfcf'); } });
    if (mode === 'inspect') { if (k > 5) { say(x + 1, 4, '!', GOLD, INK); pop('+1 WEB', '#ffffff', x + 6, 6, k - 6, 6); } else say(x + 1, 4, '?', '#ffffff', INK); }
  };
  S.fish = function (t) {
    // feed the goldfish: the far hand lifts the food tin over the bowl and shakes it, the near hand on the hip
    var st = ST.fish, s = seq(t, [[3, 'lift'], [8, 'shake'], [4, 'watch'], [5, 'happy']]);
    var P = at(st, { mood: blinkM(t, 'open') });
    P.b = [6, 17]; P.pb = 'down';
    var bx = BOWL[0], by = BOWL[1];
    var hl = [bx - 1 - (st.x - 7), by - 4 - (st.y - 21)];
    P.ia = 'tin';
    if (s.v === 'lift') P.a = lerp([10, 17], hl, (s.k + 1) / 3);
    if (s.v === 'shake') { P.a = [hl[0], hl[1] + (s.k % 2)]; P.iaa = 1; P.mood = 'focus'; }
    if (s.v === 'watch') { P.a = [10, 16]; P.mood = 'down'; P.lean = 1; }
    if (s.v === 'happy') { P.a = [10, 16]; P.mood = 'happy'; P.hop = s.k % 2 ? -1 : 0; }
    M(P);
    after(function () {
      if (s.v === 'shake' || s.v === 'watch') for (var i = 0; i < 3; i++) { var a = (t + i * 2) % 5; px(bx - 1 + i, by - 1 + a, '#e8c27a'); }
      if (s.v === 'watch' || s.v === 'happy') { px(bx, by + 1, '#ff7a2a'); px(bx + 1, by + 1, '#ff7a2a'); px(bx, by, '#cfe9f5'); }
    });
    if (s.v === 'happy') pop('+1 MCP', '#ffffff', 44, 6, s.k, 6);
  };
  S.cranes = function (t) {
    var st = ST.table, s = seq(t, [[4, 'fold'], [4, 'fold2'], [4, 'fold3'], [3, 'raise'], [5, 'let']]);
    var P = at(st, { mood: blinkM(t, 'focus'), armsOver: 35.5 });
    if (/fold/.test(s.v)) { var w = s.k % 2; P.a = [5 - w, 15]; P.b = [8 + w, 15]; P.ia = null; }
    if (s.v === 'raise') { P.a = [3, 15]; P.b = [11, 8 - s.k * 2]; P.ib = 'crane'; P.mood = 'up'; P.pb = 'out'; }
    if (s.v === 'let') { P.a = [3, 15]; P.b = [12, 2]; P.mood = 'happy'; P.pb = 'out'; }
    M(P);
    obj(35.6, function () {
      if (s.v === 'fold') rect(36, 28, 3, 2, GOLD);
      if (s.v === 'fold2') { rect(36, 29, 3, 1, GOLD); px(37, 28, GOLD); }
      if (s.v === 'fold3') spr(['y.y', '.y.'], 36, 28, { y: GOLD });
    });
    var cols = ['#e8553d', '#5aa0d8', '#f6f2e7'];
    after(function () {
      for (var k = 0; k < 3; k++) {
        var a = (t + k * 18) / 7, cx = 40 + 26 * Math.sin(a + k), cy = 10 + 4 * Math.sin(2 * a + k), up = Math.floor(t / 2 + k) % 2;
        spr(up ? ['c...c', '.ccc.', '..c..'] : ['.....', 'ccccc', '.c.c.'], Math.round(cx), Math.round(cy), { c: cols[k] });
        if ((t + k * 6) % 14 < 2) { px(cx + 6, cy - 1, GOLD); px(cx - 1, cy - 1, GOLD); }
      }
    });
    say(58, 36, 'helpers 3', '#f6f2e7', INK);
  };
  S.phone = function (t) {
    var st = ST.table, talk = t % 6 < 3;
    var P = at(st, { mood: talk ? 'talk' : blinkM(t, 'happy'), armsOver: 35.5 });
    P.b = [12, 7]; P.ib = 'receiver'; P.pb = 'out';
    P.a = (t % 12 < 6) ? [0, 12] : [2, 14]; P.pa = 'out';
    M(P);
    obj(35.6, function () { rect(41, 29, 5, 2, '#1e1e1e'); px(43, 29, '#d0d0d0'); rect(41, 28, 5, 1, '#2e2e2e'); line(46, 30, 50, 26, '#1e1e1e'); });
    after(function () { bubble(52, 8, 20, 7); px(51, 14, C.w); px(50, 15, C.w); });
    say(54, 10, t % 20 < 10 ? 'web-1: ok' : 'uptime 2d', '#2d4a8a');
    pop('+1 SSH', '#ffffff', 56, 20, t % 20 - 4, 10);
  };
  S.tea = function (t) {
    var st = ST.table, s = seq(t, [[8, 'hold'], [2, 'raise'], [5, 'sip'], [2, 'lower']]);
    var P = at(st, { mood: blinkM(t, 'up'), armsOver: 35.5 });
    var lo = [[5, 15], [8, 15]], hi = [[5, 10], [8, 10]];
    var u = s.v === 'hold' ? 0 : s.v === 'raise' ? (s.k + 1) / 2 : s.v === 'sip' ? 1 : 1 - (s.k + 1) / 2;
    P.a = lerp(lo[0], hi[0], u); P.b = lerp(lo[1], hi[1], u);
    if (s.v === 'sip') P.mood = 'blink';
    M(P);
    obj(35.6, function () {
      var cx = st.x - 7 + 6, cy = Math.round(st.y - 17 + 15 - u * 5);
      rect(cx, cy - 2, 3, 3, '#7fa37a'); rect(cx, cy - 2, 3, 1, '#a7c79f');
      if (s.v === 'hold') steam(cx, cy - 3, t, 1, 4);
      rect(43, 28, 3, 3, '#a8754a'); rect(42, 29, 1, 1, '#a8754a');
    });
    after(function () { px(47, 14, C.w); rect(48, 11, 2, 2, C.w); bubble(50, 4, 15, 7); var n = Math.floor(t / 3) % 4; for (var k = 0; k < 3; k++) rect(53 + k * 3, 7, 2, 2, k < n ? INK : '#d8d2c6'); });
  };
  S.wait = function (t) {
    var sway = Math.floor(t / 5) % 2, s = seq(t, [[12, 'hold'], [6, 'tap']]);
    var P = at(ST.stage, { mood: s.v === 'tap' ? blinkM(t, 'open') : 'up' });
    P.a = [1 + sway, 1]; P.b = [12 + sway, 1];
    if (s.v === 'tap') { P.body = s.k % 2 ? 'stepA' : 'stand'; }
    M(P);
    var X = ST.stage.x - 12 + sway, Y = 3;
    after(function () { rect(X, Y, 24, 10, WOODD); rect(X + 1, Y + 1, 22, 8, C.w); });
    say(X + 4, Y + 2, 'YOUR', RED); say(X + 4, Y + 5, 'TURN?', RED);
  };
  S.nap = function (t, cover) {
    var cyc = t % 48, ph = cyc % 16, r = ph < 8 ? Math.floor(ph / 2) : Math.floor((16 - ph) / 2);
    var popped = cyc >= 40 && cyc < 46;
    obj(39.5, function () {
      var head = faceF(popped && cyc < 43 ? 'shock' : 'sleep', false).slice(0, 10);
      spr(head, 62, 25);
      var breath = Math.floor(t / 8) % 2;
      box(52, 33 - breath, 14, 5 + breath, cover); for (var i = 0; i < 4; i++) px(54 + i * 3, 34 - breath + (i % 2), C.w);
      rect(59, 33 - breath, 1, 4 + breath, mul(cover, 0.85));
      // glasses folded on the floor by the pillow
      px(77, 34, C.g); px(78, 34, C.g); px(76, 35, C.g); px(79, 35, C.g); px(77, 35, C.G);
    });
    after(function () {
      if (!popped) { if (r > 0) { circle(71 + r, 29 - r, r, '#9fd3f2', false); px(71 + r, 28 - r, '#ffffff'); } else px(70, 31, '#9fd3f2'); }
      else if (cyc < 43) { px(68, 28, '#9fd3f2'); px(74, 27, '#9fd3f2'); px(72, 26, '#9fd3f2'); }
      if (!popped) { var z = Math.floor(t / 4) % 3; }
    });
    if (popped && cyc < 43) say(70, 22, 'pop!', '#2d4a8a');
    else say(54, 24 - 2 * (Math.floor(t / 6) % 2), 'z', '#2d4a8a');
  };
  S.pack = function (t) {
    var st = ST.table, p = t % 40;
    var P = at(st, { mood: p >= 27 ? 'happy' : blinkM(t, 'down'), armsOver: 35.5 });
    if (p < 13) { var w = p % 4 < 2; P.a = [w ? 0 : 3, 15]; P.b = [w ? 13 : 10, 15]; }
    else if (p < 27) { var c2 = (p % 4 < 2); P.a = [c2 ? 7 : 4, 14]; P.b = [c2 ? 6 : 9, 14]; }
    else { P.a = [4, 9]; P.b = [9, 9]; }
    M(P);
    obj(35.6, function () {
      if (p < 13) { for (var i = 0; i < 4; i++) rect(33 + i * 2 + (p < 6 ? i : 0), 30 - i, 3, 1, i % 2 ? '#ece4d2' : C.w); }
      else if (p < 27) { var w2 = 9 - Math.floor((p - 13) / 3); rect(38 - Math.floor(w2 / 2), 28, w2, 3, '#2d4a8a'); px(37, 29, C.w); px(39, 30, C.w); }
      else { var x0 = st.x - 3, y0 = st.y - 17 + 6; rect(x0, y0, 5, 3, '#2d4a8a'); px(x0 + 1, y0 - 1, '#2d4a8a'); px(x0 + 3, y0 - 1, '#2d4a8a'); px(x0 + 2, y0 + 1, C.w); }
    });
    if (p >= 27) pop('TIDY!', '#ffffff', 50, 14, p - 27, 12);
  };
  S.bow = function (t) {
    // turn finished: a bow towards you
    var s = seq(t, [[4, 'stand'], [2, 'bow1'], [2, 'bow2'], [8, 'bow3'], [2, 'bow2'], [2, 'bow1'], [8, 'smile']]);
    var P = at(ST.stage, { mood: s.v === 'smile' ? 'happy' : 'open' });
    if (/bow/.test(s.v)) { var d = +s.v.slice(3), vis = [7, 5, 3, 2][d]; P.body = 'bow' + d; P.a = [2, 12 + vis]; P.b = [11, 12 + vis]; P.pa = 'out'; P.pb = 'out'; }
    if (s.v === 'smile') { P.b = [12, 14]; P.a = [1, 18]; }
    M(P);
    if (/bow/.test(s.v) && s.i >= 2) say(ST.stage.x - 4, 10, '+10 TURN', GOLD, INK);
    if (s.v === 'smile') { say(ST.stage.x - 5, 10, 'OTSUKARE!', '#ffffff', INK); after(function () { sparkle(ST.stage.x - 9, 18, t); sparkle(ST.stage.x + 9, 20, t + 2); }); }
  };
  S.sumo = function (t) {
    // level up: sonkyo crouch, tegatana chop left, right, centre, then the prize envelopes off the gunbai
    var p = t % 56, x = 40, y = 38;
    var ch = p < 6 ? 'ready' : p < 10 ? 'L' : p < 14 ? 'R' : p < 18 ? 'C' : p < 32 ? 'take' : 'raise';
    var P = { x: x, y: y, v: 'F', body: 'crouch', mood: p >= 32 ? 'happy' : 'focus', band: p >= 44, a: [1, 16], pa: 'out' };
    P.a = [4, 17];
    if (ch === 'ready') P.b = [11, 16];
    if (ch === 'L') P.b = [2 + (p % 2), 11];
    if (ch === 'R') P.b = [15 - (p % 2), 11];
    if (ch === 'C') P.b = [8, 10 + (p % 2)];
    if (ch === 'take') P.b = [8 + Math.min(8, (p - 18)), 10];
    if (ch === 'raise') { P.b = [13, 0]; P.ib = 'env'; P.pb = 'out'; }
    M(P);
    after(function () {
      if (ch === 'L' || ch === 'R' || ch === 'C') { var hx = x - 7 + (ch === 'L' ? 1 : ch === 'R' ? 16 : 8), hy = y - 19 + 10; px(hx, hy - 2, '#ffffff'); px(hx, hy - 3, '#ffffff'); }
      if (ch === 'take') {
        var gx = 62 - Math.min(9, (p - 18));
        line(gx + 7, 38, gx + 4, 31, '#3a2414'); circle(gx + 2, 29, 3, '#2a2a2a', true); circle(gx + 2, 29, 3, '#c9a04a', false);
        if (p < 29) { rect(gx, 26, 5, 2, C.c); rect(gx + 1, 25, 4, 1, '#ffffff'); px(gx + 2, 26, RED); }
      }
      if (ch === 'raise' && p % 3 === 0) { sparkle(x - 10, 20, t); sparkle(x + 12, 22, t + 1); }
    });
    if (ch === 'L' || ch === 'R' || ch === 'C') say(52, 30, ch === 'L' ? 'left' : ch === 'R' ? 'right' : 'centre', '#ffffff', INK);
    if (ch === 'raise') { say(28, 4, 'LEVEL UP!', GOLD, INK); if (p >= 44) say(24, 8, 'NEW: HACHIMAKI', '#ffffff', INK); }
  };

  // ---------- walking between stations ----------
  var ANCH = { idle: 'stage', cook: 'cook', combo: 'cook', surprise: 'cook', study: 'table', edit: 'laptop', write: 'table', bonsai: 'bonsai', web: 'scope', detective: 'scope', fish: 'fish', cranes: 'table', phone: 'table', tea: 'table', wait: 'stage', nap: 'nap', pack: 'table', bow: 'stage', sumo: 'stage' };
  function walkPath(a, b) {
    var lane = (a.y <= 33 && b.y <= 33) ? 30 : 37;
    if (a === ST.nap || b === ST.nap) lane = 37;
    var pts = [[a.x, a.y], [a.x, lane], [b.x, lane], [b.x, b.y]], legs = [], tot = 0;
    for (var i = 0; i < 3; i++) { var dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1]; var n = Math.ceil(Math.abs(dx) / 1.5 + Math.abs(dy)); legs.push([pts[i], pts[i + 1], n]); tot += n; }
    return { legs: legs, n: Math.max(4, tot) };
  }
  function walkFrame(path, m, t) {
    var x = path.legs[0][0][0], y = path.legs[0][0][1], v = 'S', d = 1, mm = m;
    for (var i = 0; i < 3; i++) {
      var L = path.legs[i];
      if (L[2] === 0) continue;
      if (mm < L[2] || i === 2) {
        var u = Math.min(1, mm / L[2]); x = L[0][0] + (L[1][0] - L[0][0]) * u; y = L[0][1] + (L[1][1] - L[0][1]) * u;
        if (L[1][0] !== L[0][0]) { v = 'S'; d = L[1][0] > L[0][0] ? 1 : -1; } else { v = L[1][1] > L[0][1] ? 'F' : 'B'; }
        break;
      }
      mm -= L[2];
    }
    var f = Math.floor(t / 2) % 4;
    var P = { x: Math.round(x), y: Math.round(y), v: v, d: d, mood: 'open' };
    if (v === 'S') { P.body = ['walkA', 'walkP', 'walkB', 'walkP'][f]; var sw = f === 0 ? 1 : f === 2 ? -1 : 0; P.b = [7 + sw * 3, 19]; P.a = [7 - sw * 3, 19]; if (f % 2) P.hop = -1; }
    else { P.body = f % 2 ? 'stepA' : 'stepB'; var s2 = f % 2 ? 1 : -1; P.a = [1, 19 + s2]; P.b = [12, 19 - s2]; }
    M(P);
  }

  var REEL = [['idle', 30], ['cook', 26], ['combo', 24], ['surprise', 40], ['study', 32], ['edit', 33], ['write', 40], ['bonsai', 28], ['web', 26], ['fish', 20], ['cranes', 20], ['bow', 28], ['tea', 17], ['sumo', 56], ['nap', 48]];

  function lightPass(t) {
    if (SHADE === 'flat') { if (night) for (var n = 0; n < W * H; n++) if (buf[n]) buf[n] = mul(buf[n], 0.84, 0.95, 0.97, 1.06); return; }
    var B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    var rich = SHADE === 'rich';
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = y * W + x, c = buf[i]; if (!c) continue;
      var f = 1, tr = 1, tg = 1, tb = 1;
      if (y < FLOOR) { if (y < 8) f *= 0.84 + 0.02 * y; if (y >= FLOOR - 3) f *= 0.94; }
      else { if (y < FLOOR + 3) f *= 0.86 + 0.04 * (y - FLOOR); }
      var ex = Math.min(x, W - 1 - x); if (ex < 8) f *= 0.88 + 0.015 * ex;
      if (rich && !night) {
        var xa = 46 - (y - 7) * 0.62, xb = 60 - (y - 7) * 0.62;
        if (y >= FLOOR && x >= xa && x <= xb) { f *= 1.24; tr = 1.05; tb = 0.9; }
        else if (y >= 7 && y < FLOOR && x >= xa && x <= xb && !(x >= 44 && x <= 61 && y <= 20)) { f *= 1.07; tr = 1.02; tb = 0.96; }
        if (x >= 44 && x <= 61 && y >= 5 && y <= 20) f *= 1.06;
      }
      if (night) {
        var dx = x - 36, dy = (y - 8) * 1.5, dd = Math.sqrt(dx * dx + dy * dy);
        if (rich) { var g = Math.max(0, 1 - dd / 34); f *= 0.5 + 0.75 * g * g + 0.12; tr = 1.0 + 0.12 * g; tg = 0.97; tb = 0.82 + 0.25 * (1 - g); }
        else { f *= 0.82 + (dd < 16 ? 0.1 : 0); tb = 1.04; }
      }
      // quantise with an ordered dither so gradients stay pixel-art
      var q = rich ? 10 : 16, v = f * q + (B4[(y & 3) * 4 + (x & 3)] / 16 - 0.5);
      f = Math.round(v) / q;
      if (f !== 1 || tr !== 1 || tb !== 1) buf[i] = mul(c, f, tr, tg, tb);
    }
    if (rich && !night) for (var k = 0; k < 4; k++) { var age = (t + k * 7) % 28, mx = 50 - k * 4 - Math.floor(age / 3), my = 12 + age / 1.4 + k; if (get(mx, my)) px(mx, my, '#fff6d8'); }
  }

  function frame(t) {
    var name = opts.scene || 'idle', lt = t, walking = null;
    if (name === 'cast') return castFrame(t);
    if (name === 'reel') {
      var segs = [], total = 0;
      for (var r = 0; r < REEL.length; r++) { var a = ST[ANCH[REEL[r][0]]], b = ST[ANCH[REEL[(r + 1) % REEL.length][0]]]; var wp = walkPath(a, b); segs.push([REEL[r][0], REEL[r][1], wp]); total += REEL[r][1] + wp.n; }
      var m = t % total, i = 0;
      while (m >= segs[i][1] + segs[i][2].n) { m -= segs[i][1] + segs[i][2].n; i++; }
      opts.hudText = 'LV3  ' + (1200 + Math.floor(t / 7)) + 'pt';
      if (m < segs[i][1]) { name = segs[i][0]; lt = m; } else { walking = [segs[i][2], m - segs[i][1]]; name = null; }
    }
    return render(name, lt, walking, t);
  }
  function render(name, lt, walking, t) {
    buf = new Array(W * H); texts = []; objs = []; fx = []; shadows = [];
    shell(t); windowArea(t); lamp(); decor();
    kitchen(t); shelf(); bonsai(t, name === 'bonsai' && lt % 40 > 6); tansu(t);
    table();
    var cover = futon(name === 'nap');
    if (walking) walkFrame(walking[0], walking[1], t);
    else S[name](lt, name === 'nap' ? cover : undefined);
    // contact shadows on the floor
    if (SHADE !== 'flat') shadows.forEach(function (s) { for (var yy = s[2] - 1; yy <= s[2] + s[3] - 1; yy++) for (var xx = s[0]; xx <= s[1]; xx++) { if (yy < FLOOR || yy >= H) continue; var e = Math.abs((xx - (s[0] + s[1]) / 2) / ((s[1] - s[0]) / 2 + 1)); if (e < 0.95) dk(xx, yy, yy === s[2] ? 0.8 : 0.88); } });
    objs.sort(function (p, q) { return p.b - q.b || p.i - q.i; });
    objs.forEach(function (o) { o.d(); });
    fx.forEach(function (f) { f(); });
    lightPass(t);
    if (opts.hud !== false) say(2, 0, opts.hudText || 'LV3  1284pt', GOLD);
    return { px: buf, texts: texts, W: W, H: H };
  }

  // live mode: switch activity, walking between stations first
  var cur = null, t0 = 0, walk = null;
  function drive(name, t, extra) {
    if (extra) for (var k in extra) LIVE[k] = extra[k];
    if (LIVE.hud) opts.hudText = LIVE.hud;
    if (name !== cur) {
      var from = cur ? ST[ANCH[cur]] : null, to = ST[ANCH[name]];
      walk = (from && to && from !== to) ? { p: walkPath(from, to), t0: t } : null;
      cur = name; t0 = walk ? t + walk.p.n : t;
    }
    var r = (walk && t < t0) ? render(null, 0, [walk.p, t - walk.t0], t) : render(name, t - t0, null, t);
    r.lt = t - t0; // scene time; negative while still walking there
    return r;
  }
  function station(name) { return ST[ANCH[name]]; }
  function castFrame(t) {
    buf = new Array(W * H); texts = []; objs = []; fx = []; shadows = [];
    rect(0, 0, W, 31, '#efe5cf'); rect(0, 31, W, 9, '#cfc581'); rect(0, 31, W, 1, '#3e5b3b');
    M({ x: 8, y: 36, v: 'F', mood: blinkM(t, 'open') });
    var f = Math.floor(t / 2) % 4, sw = f === 0 ? 1 : f === 2 ? -1 : 0;
    M({ x: 24, y: 36, v: 'S', d: 1, body: ['walkA', 'walkP', 'walkB', 'walkP'][f], b: [7 + sw * 3, 19], a: [7 - sw * 3, 19], hop: f % 2 ? -1 : 0, mood: 'open' });
    M({ x: 40, y: 36, v: 'B' });
    var q = t % 24;
    M({ x: 56, y: 36, v: 'F', mood: q < 12 ? 'happy' : blinkM(t, 'focus'), gl: q < 12 ? false : true, b: q < 12 ? [12, 14] : [12, 19] });
    var j = t % 16, ph = j < 2 ? 'flinch' : j < 7 ? 'jump' : 'land';
    if (ph === 'flinch') M({ x: 72, y: 36, v: 'F', mood: 'shock', a: [3, 9], b: [10, 9], hop: 1 });
    else if (ph === 'jump') M({ x: 72, y: 36, v: 'F', mood: 'shock', body: 'jump', hop: -3, a: [-2, 6], b: [15, 6] });
    else M({ x: 72, y: 36, v: 'F', mood: j < 11 ? 'shock' : 'blink', body: j < 11 ? 'crouch' : 'stand', a: j < 11 ? [-2, 12] : undefined, b: j < 11 ? [15, 12] : undefined });
    objs.sort(function (p, q2) { return p.b - q2.b || p.i - q2.i; });
    if (SHADE !== 'flat') shadows.forEach(function (s) { for (var xx = s[0]; xx <= s[1]; xx++) dk(xx, s[2] + 1, 0.85); });
    objs.forEach(function (o) { o.d(); });
    return { px: buf, texts: texts, W: W, H: H };
  }

  return { W: W, H: H, frame: frame, drive: drive, scenes: Object.keys(S), lengths: { surprise: 40, bow: 28, sumo: 56, combo: 24 } };
}
