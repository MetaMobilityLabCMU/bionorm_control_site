// Intro animation: five silent, captioned scenes that loop. Plain SVG, no libraries.
// Every scene is drawn as a function of time (render(t)), so any moment can be
// shown on its own: used for the step dots, reduced-motion mode and testing.
// Data shown is real: source hip-moment curves (intro_curves.json) and labels
// computed by label-math.js from the fitted planes (label_lookup_state.json).
(function () {
  'use strict';
  var host = document.querySelector('[data-widget="intro"]');
  if (!host || !window.LabelMath) return;
  var M = window.LabelMath, NS = 'http://www.w3.org/2000/svg';
  var INK = '#16191d', INK2 = '#4a5158', INK3 = '#6f777f', GRID = '#e3e7ea', AXIS = '#9aa3aa', TEAL = '#0f7f83';
  var FEAT = [
    { key: 'max', name: 'Extension peak', color: '#0aa5a1', shape: 'circle' },
    { key: 'max2min_zero', name: 'Zero crossing', color: '#e07b00', shape: 'diamond' },
    { key: 'min', name: 'Flexion peak', color: '#8f55d6', shape: 'square' },
    { key: 'min2max_zero', name: 'Zero crossing', color: '#c93f6e', shape: 'triangle' }
  ];
  var SCENES = [
    { dur: 6.5, cap: 'An exoskeleton should change its assistance as the wearer changes what they are doing.' },
    { dur: 7.0, cap: 'Controllers that do this learn from hip moment labels, measured in a motion capture lab and measured again for each new device.' },
    { dur: 6.5, cap: 'But hip moment changes in a regular way with walking speed and incline. A few features capture it.' },
    { dur: 7.5, cap: 'We fitted each feature as a plane over speed and incline, using open data. The planes give a label for any walking condition.' },
    { dur: 6.5, cap: 'A controller trained on these bio-normative labels reduced net metabolic rate by 6.9–9.8% relative to no assistance, with no new joint moment measurements.' }
  ];
  var TOTAL = SCENES.reduce(function (a, s) { return a + s.dur; }, 0), FADE = 0.45;

  function E(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function T(x, y, s, attrs, parent) { var t = E('text', Object.assign({ x: x, y: y }, attrs || {}), parent); t.textContent = s; return t; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { v = clamp(v); return v * v * (3 - 2 * v); }
  function seg(p, a, b) { return ease((p - a) / (b - a)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(A, B, t) { return A.map(function (v, i) { return lerp(v, B[i], t); }); }
  function show(node, o) { node.setAttribute('opacity', clamp(o).toFixed(3)); }
  function drawOn(path, p) { path.setAttribute('stroke-dashoffset', (1 - clamp(p)).toFixed(4)); }
  function stroke(parent, d, color, w, extra) {
    return E('path', Object.assign({ d: d, fill: 'none', stroke: color, 'stroke-width': w || 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, extra || {}), parent);
  }
  function growable(parent, d, color, w) { return stroke(parent, d, color, w, { pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }); }
  function marker(parent, shape, x, y, r, color) {
    var a = { fill: color, stroke: '#fff', 'stroke-width': 2 };
    if (shape === 'circle') return E('circle', Object.assign(a, { cx: x, cy: y, r: r }), parent);
    if (shape === 'square') return E('rect', Object.assign(a, { x: x - r, y: y - r, width: 2 * r, height: 2 * r }), parent);
    var q = r * 1.25;
    a.d = shape === 'diamond' ? 'M' + x + ' ' + (y - q) + 'L' + (x + q) + ' ' + y + 'L' + x + ' ' + (y + q) + 'L' + (x - q) + ' ' + y + 'Z'
                              : 'M' + x + ' ' + (y - q) + 'L' + (x + q) + ' ' + (y + q * 0.85) + 'L' + (x - q) + ' ' + (y + q * 0.85) + 'Z';
    return E('path', a, parent);
  }
  function moveMarker(node, shape, x, y, r) {
    if (shape === 'circle') { node.setAttribute('cx', x); node.setAttribute('cy', y); return; }
    if (shape === 'square') { node.setAttribute('x', x - r); node.setAttribute('y', y - r); return; }
    var q = r * 1.25;
    node.setAttribute('d', shape === 'diamond' ? 'M' + x + ' ' + (y - q) + 'L' + (x + q) + ' ' + y + 'L' + x + ' ' + (y + q) + 'L' + (x - q) + ' ' + y + 'Z'
                                               : 'M' + x + ' ' + (y - q) + 'L' + (x + q) + ' ' + (y + q * 0.85) + 'L' + (x - q) + ' ' + (y + q * 0.85) + 'Z');
  }
  // a small chart frame: returns mapping functions for gait % and value
  function frame(parent, x0, y0, w, h, lo, hi, title) {
    var g = E('g', {}, parent);
    var X = function (p) { return x0 + w * p / 100; }, Y = function (v) { return y0 + h * (1 - (v - lo) / (hi - lo)); };
    E('line', { x1: x0, x2: x0 + w, y1: Y(0), y2: Y(0), stroke: AXIS, 'stroke-width': 1.5 }, g);
    E('line', { x1: x0, x2: x0, y1: y0, y2: y0 + h, stroke: GRID, 'stroke-width': 1.5 }, g);
    T(x0 + w / 2, y0 + h + 24, 'one stride', { 'text-anchor': 'middle', class: 'i-small' }, g);
    if (title) T(x0, y0 - 14, title, { class: 'i-label' }, g);
    function path(vals, xs) {
      return vals.map(function (v, i) { return (i ? 'L' : 'M') + X(xs ? xs[i] : i * 100 / (vals.length - 1)).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
    }
    return { g: g, X: X, Y: Y, path: path };
  }
  function belt(parent, cx, cy, w, rot) {
    var g = E('g', { transform: 'rotate(' + (rot || 0) + ' ' + cx + ' ' + cy + ')', fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linecap': 'round' }, parent);
    E('rect', { x: cx - w / 2, y: cy - 9, width: w, height: 18, rx: 9 }, g);
    E('circle', { cx: cx - w / 2 + 9, cy: cy, r: 3.5, fill: INK }, g);
    E('circle', { cx: cx + w / 2 - 9, cy: cy, r: 3.5, fill: INK }, g);
    return g;
  }

  Promise.all([
    fetch(host.getAttribute('data-curves')).then(function (r) { if (!r.ok) throw 0; return r.json(); }),
    fetch(host.getAttribute('data-labels')).then(function (r) { if (!r.ok) throw 0; return r.json(); })
  ]).then(function (res) { build(res[0], res[1]); }).catch(function () { /* placeholder stays */ });

  function build(curves, file) {
    var planes = file.planes, meta = file.meta || {};
    var opts = { period: meta.period || 100, magScale: meta.magnitude_scale || 0.001, clamp: meta.clamp_extrema_signs !== false };
    function label(speed, incline) { return M.labelCurve(planes, incline, speed, opts); }
    function knots(speed, incline) {
      var k = M.knots(M.features(planes, incline, speed, opts), opts.period);
      return k.phase.map(function (ph, j) { return [((ph % 100) + 100) % 100, k.value[j]]; });
    }

    host.classList.remove('pending'); host.textContent = ''; host.classList.add('intro');
    var svg = E('svg', { viewBox: '0 0 960 540', 'aria-hidden': 'true', class: 'intro-stage' }, null);
    host.appendChild(svg);
    var scenes = [0, 1, 2, 3, 4].map(function () { return E('g', { opacity: 0 }, svg); });
    var upd = [];

    // ---- Scene 1: the goal -------------------------------------------------
    (function (g) {
      E('image', { href: 'static/images/cad_poster.jpg', x: 40, y: 90, width: 360, height: 360 }, g);
      var conds = [['Level, 1.2 m/s', 1.2, 0], ['Uphill, 10°', 0.8, 10], ['Slow, 0.6 m/s', 0.6, 0]];
      var cur = conds.map(function (c) { return label(c[1], c[2]); });
      var f = frame(g, 500, 190, 400, 210, -0.75, 0.95, 'Assistance over one stride');
      var line = stroke(f.g, '', TEAL, 4);
      var chips = conds.map(function (c, i) {
        var cg = E('g', {}, g), x = 500 + i * 136;
        var r = E('rect', { x: x, y: 96, width: 126, height: 36, rx: 18, fill: '#fff', stroke: GRID, 'stroke-width': 1.5 }, cg);
        var t = T(x + 63, 119, c[0], { 'text-anchor': 'middle', class: 'i-chip' }, cg);
        return { r: r, t: t };
      });
      upd[0] = function (p) {
        var a = seg(p, 0.30, 0.42), b = seg(p, 0.63, 0.75);
        var vals = b > 0 ? mix(cur[1], cur[2], b) : mix(cur[0], cur[1], a);
        line.setAttribute('d', f.path(vals)); drawOn(line, 1);
        var active = p < 0.36 ? 0 : p < 0.69 ? 1 : 2;
        chips.forEach(function (c, i) {
          c.r.setAttribute('fill', i === active ? INK : '#fff'); c.r.setAttribute('stroke', i === active ? INK : GRID);
          c.t.style.fill = i === active ? '#fff' : INK2;
        });
      };
    })(scenes[0]);

    // ---- Scene 2: the usual cost ---------------------------------------------
    (function (g) {
      var lab = E('g', {}, g);
      E('rect', { x: 70, y: 80, width: 430, height: 370, rx: 14, fill: '#f5f7f8', stroke: GRID, 'stroke-width': 1.5 }, lab);
      T(92, 112, 'Motion capture lab', { class: 'i-label' }, lab);
      stroke(lab, 'M110 140H460', INK3, 3);
      var cams = [150, 240, 330, 420].map(function (x) {
        var c = E('g', {}, lab);
        stroke(c, 'M' + x + ' 140v14', INK3, 2.5);
        E('rect', { x: x - 13, y: 154, width: 26, height: 16, rx: 4, fill: INK }, c);
        E('circle', { cx: x, cy: 174, r: 5, fill: '#8f55d6' }, c);
        return x;
      });
      belt(lab, 285, 400, 280, 0);
      var plates = E('g', {}, lab);
      E('rect', { x: 170, y: 414, width: 108, height: 10, rx: 3, fill: TEAL }, plates);
      E('rect', { x: 292, y: 414, width: 108, height: 10, rx: 3, fill: TEAL }, plates);
      T(285, 444, 'force plates', { 'text-anchor': 'middle', class: 'i-small' }, plates);
      // walker
      var J = { head: [287, 232], sh: [286, 258], hip: [282, 316], kf: [306, 352], af: [318, 388], kb: [268, 354], ab: [248, 388] };
      var w = E('g', {}, lab);
      E('circle', { cx: J.head[0], cy: J.head[1], r: 15, fill: 'none', stroke: INK, 'stroke-width': 4 }, w);
      stroke(w, 'M286 248L282 316M282 316L306 352L318 388M282 316L268 354L248 388M286 262L308 296M286 262L266 298', INK, 4);
      var marks = E('g', {}, lab), rays = E('g', {}, lab);
      ['sh', 'hip', 'kf', 'af', 'kb', 'ab'].forEach(function (k, i) {
        E('circle', { cx: J[k][0], cy: J[k][1], r: 5, fill: '#fff', stroke: '#8f55d6', 'stroke-width': 3 }, marks);
        stroke(rays, 'M' + cams[i % 4] + ' 176L' + J[k][0] + ' ' + J[k][1], '#8f55d6', 1.2, { 'stroke-dasharray': '4 5', opacity: 0.7 });
      });
      var arrow = growable(g, 'M512 265H566', INK2, 3);
      var head = stroke(g, 'M556 255l12 10l-12 10', INK2, 3);
      var out = E('g', {}, g);
      var f = frame(out, 600, 150, 290, 170, -1.0, 1.3, 'Hip moment labels');
      var cv = growable(f.g, f.path(curves.moment[2], curves.gait_pct), INK, 3.5);
      var devs = [0, 1, 2].map(function (i) {
        var d = E('g', {}, g), x = 600 + i * 100;
        E('rect', { x: x, y: 392, width: 88, height: 44, rx: 10, fill: '#fff', stroke: GRID, 'stroke-width': 1.5 }, d);
        T(x + 44, 420, 'Device ' + (i + 1), { 'text-anchor': 'middle', class: 'i-chip' }, d);
        return d;
      });
      var again = T(745, 376, 'measured again for every device', { 'text-anchor': 'middle', class: 'i-label' }, g);
      upd[1] = function (p) {
        show(plates, seg(p, 0.05, 0.15)); show(marks, seg(p, 0.12, 0.22)); show(rays, seg(p, 0.18, 0.32));
        drawOn(arrow, seg(p, 0.32, 0.40)); show(head, seg(p, 0.38, 0.42));
        show(out, seg(p, 0.36, 0.44)); drawOn(cv, seg(p, 0.42, 0.60));
        show(again, seg(p, 0.62, 0.70));
        devs.forEach(function (d, i) { show(d, seg(p, 0.66 + i * 0.08, 0.74 + i * 0.08)); });
      };
    })(scenes[1]);

    // ---- Scene 3: the observation ----------------------------------------------
    (function (g) {
      var f = frame(g, 150, 110, 520, 300, -1.05, 1.3, 'Hip moment at five walking speeds');
      var grays = ['#c3c9ce', '#a3abb2', '#7f8890', '#5b646c', '#2f363c'];
      var lines = curves.moment.map(function (m, i) { return growable(f.g, f.path(m, curves.gait_pct), grays[i], 3); });
      T(150, 452, 'slow', { class: 'i-small' }, g); T(670, 452, 'fast', { 'text-anchor': 'end', class: 'i-small' }, g);
      var ramp = E('g', {}, g);
      grays.forEach(function (c, i) { E('rect', { x: 196 + i * 86, y: 443, width: 78, height: 8, rx: 4, fill: c }, ramp); });
      var inc = planes.max_mag.x_coords, spd = planes.max_mag.y_coords;
      var groups = FEAT.map(function (ft, k) {
        var mg = E('g', {}, f.g);
        curves.speeds.forEach(function (s) {
          var cell = -1; for (var j = 0; j < inc.length; j++) if (inc[j] === 0 && Math.abs(spd[j] - s) < 1e-9) cell = j;
          var pk = { max: 'max_pct', min: 'min_pct', max2min_zero: 'max2min_zero_pct', min2max_zero: 'min2max_zero_pct' }[ft.key];
          var v = ft.key === 'max' ? planes.max_mag.z_vals[cell] * opts.magScale : ft.key === 'min' ? planes.min_mag.z_vals[cell] * opts.magScale : 0;
          marker(mg, ft.shape, f.X(((planes[pk].z_vals[cell] % 100) + 100) % 100), f.Y(v), 7, ft.color);
        });
        var lg = E('g', {}, g), y = 170 + k * 46;
        marker(lg, ft.shape, 720, y - 5, 8, ft.color);
        T(740, y, ft.name, { class: 'i-label' }, lg);
        return { m: mg, l: lg };
      });
      upd[2] = function (p) {
        lines.forEach(function (l, i) { drawOn(l, seg(p, 0.02 + i * 0.07, 0.20 + i * 0.07)); });
        show(ramp, seg(p, 0.05, 0.3));
        groups.forEach(function (gr, k) { var o = seg(p, 0.52 + k * 0.09, 0.58 + k * 0.09); show(gr.m, o); show(gr.l, o); });
      };
    })(scenes[2]);

    // ---- Scene 4: the idea --------------------------------------------------------
    (function (g) {
      var pl = planes.max_mag, sc = opts.magScale;
      var d = { s0: 0.5, s1: 2.25, i0: 0, i1: 18 }, z0 = 0, z1 = 2.4;
      var ox = 90, oy = 400, A = 250, a = 44, B = 150, b = 74, ZH = 200;
      function P(s, i, z) { var u = (s - d.s0) / (d.s1 - d.s0), v = (i - d.i0) / (d.i1 - d.i0), w = (z - z0) / (z1 - z0); return [ox + u * A + v * B, oy + u * a - v * b - w * ZH]; }
      function val(s, i) { return (pl.a * i + pl.b * s + pl.c) * sc; }
      function poly(pts) { return pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); }
      var corners = [[d.s0, d.i0], [d.s1, d.i0], [d.s1, d.i1], [d.s0, d.i1]];
      T(90, 110, 'One plane per feature', { class: 'i-label' }, g);
      E('polygon', { points: poly(corners.map(function (c) { return P(c[0], c[1], z0); })), fill: '#f4f6f7', stroke: GRID }, g);
      var s0p = P(d.s0, d.i0, 0), s1p = P(d.s1, d.i0, 0), i1p = P(d.s1, d.i1, 0);
      T((s0p[0] + s1p[0]) / 2, (s0p[1] + s1p[1]) / 2 + 30, 'speed', { 'text-anchor': 'middle', class: 'i-small' }, g);
      T((s1p[0] + i1p[0]) / 2 + 16, (s1p[1] + i1p[1]) / 2 + 12, 'incline', { class: 'i-small' }, g);
      var dots = E('g', { fill: FEAT[0].color }, g);
      pl.x_coords.forEach(function (incl, j) { var q = P(pl.y_coords[j], incl, pl.z_vals[j] * sc); E('circle', { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: 3.2 }, dots); });
      var others = E('g', {}, g);
      [1, 2, 3].forEach(function (k) {
        E('polygon', { points: poly(corners.map(function (c) { var q = P(c[0], c[1], val(c[0], c[1])); return [q[0] + k * 7, q[1] - k * 9]; })), fill: 'none', stroke: FEAT[k].color, 'stroke-width': 1.5, opacity: 0.55 }, others);
      });
      var plane = E('polygon', { points: poly(corners.map(function (c) { return P(c[0], c[1], val(c[0], c[1])); })), fill: FEAT[0].color, 'fill-opacity': 0.18, stroke: FEAT[0].color, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
      var six = T(330, 140, '× 6 features', { 'text-anchor': 'middle', class: 'i-small' }, g);
      var drop = E('line', { stroke: INK2, 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }, g);
      var sel = marker(g, 'circle', 0, 0, 9, FEAT[0].color);
      var f = frame(g, 560, 170, 340, 220, -1.0, 2.0, 'Label for the chosen condition');
      var line = stroke(f.g, '', INK, 3.5);
      var km = FEAT.map(function (ft) { return marker(f.g, ft.shape, 0, 0, 8, ft.color); });
      var read = T(560, 110, '', { class: 'i-label' }, g);
      var right = f.g;
      upd[3] = function (p) {
        show(dots, seg(p, 0.02, 0.14)); show(plane, seg(p, 0.14, 0.26)); show(others, seg(p, 0.24, 0.34)); show(six, seg(p, 0.24, 0.34));
        var m1 = seg(p, 0.42, 0.68), m2 = seg(p, 0.72, 0.95);
        var s = lerp(0.6, 1.8, m1), i = lerp(0, 12, m2);
        var on = seg(p, 0.32, 0.40);
        var q = P(s, i, val(s, i)), fl = P(s, i, 0);
        moveMarker(sel, 'circle', q[0], q[1], 9); show(sel, on);
        drop.setAttribute('x1', fl[0]); drop.setAttribute('y1', fl[1]); drop.setAttribute('x2', q[0]); drop.setAttribute('y2', q[1]); show(drop, on);
        show(right, on); show(read, on);
        line.setAttribute('d', f.path(label(s, i)));
        knots(s, i).forEach(function (k, j) { moveMarker(km[j], FEAT[j].shape, f.X(k[0]), f.Y(k[1]), 8); });
        read.textContent = s.toFixed(1) + ' m/s, ' + i.toFixed(0) + '° incline';
      };
    })(scenes[3]);

    // ---- Scene 5: the payoff ----------------------------------------------------------
    (function (g) {
      var f = frame(g, 70, 150, 220, 130, -0.75, 0.95, 'Bio-normative labels');
      stroke(f.g, f.path(label(1.2, 0)), TEAL, 3.5);
      var a1 = growable(g, 'M306 215H372', INK2, 3), h1 = stroke(g, 'M362 205l12 10l-12 10', INK2, 3);
      var box = E('g', {}, g);
      E('rect', { x: 390, y: 150, width: 180, height: 130, rx: 14, fill: '#fff', stroke: INK, 'stroke-width': 2.5 }, box);
      [[420, [180, 215, 250]], [480, [195, 235]], [540, [215]]].forEach(function (col, ci, all) {
        col[1].forEach(function (y) {
          if (all[ci + 1]) all[ci + 1][1].forEach(function (y2) { stroke(box, 'M' + col[0] + ' ' + y + 'L' + all[ci + 1][0] + ' ' + y2, AXIS, 1.5); });
        });
      });
      [[420, [180, 215, 250]], [480, [195, 235]], [540, [215]]].forEach(function (col) { col[1].forEach(function (y) { E('circle', { cx: col[0], cy: y, r: 7, fill: TEAL }, box); }); });
      T(480, 306, 'Controller', { 'text-anchor': 'middle', class: 'i-label' }, box);
      var a2 = growable(g, 'M586 215H652', INK2, 3), h2 = stroke(g, 'M642 205l12 10l-12 10', INK2, 3);
      var exo = E('image', { href: 'static/images/cad_poster.jpg', x: 668, y: 96, width: 240, height: 240 }, g);
      var num = E('g', {}, g);
      T(480, 420, '6.9–9.8%', { 'text-anchor': 'middle', class: 'i-big' }, num);
      T(480, 456, 'lower net metabolic rate than with no assistance', { 'text-anchor': 'middle', class: 'i-label' }, num);
      var nolab = T(480, 492, 'No new joint moment measurements', { 'text-anchor': 'middle', class: 'i-small' }, g);
      upd[4] = function (p) {
        drawOn(a1, seg(p, 0.08, 0.18)); show(h1, seg(p, 0.16, 0.20)); show(box, seg(p, 0.16, 0.28));
        drawOn(a2, seg(p, 0.28, 0.38)); show(h2, seg(p, 0.36, 0.40)); show(exo, seg(p, 0.36, 0.48));
        show(num, seg(p, 0.52, 0.64)); show(nolab, seg(p, 0.68, 0.78));
      };
    })(scenes[4]);

    // ---- captions, controls, clock --------------------------------------------------------
    var cap = document.createElement('p'); cap.className = 'intro-caption'; host.appendChild(cap);
    var bar = document.createElement('div'); bar.className = 'intro-controls'; host.appendChild(bar);
    var play = document.createElement('button'); play.type = 'button'; play.className = 'intro-play'; bar.appendChild(play);
    var dots = SCENES.map(function (s, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'intro-dot';
      b.setAttribute('aria-label', 'Go to part ' + (i + 1) + ' of ' + SCENES.length);
      b.addEventListener('click', function () { seek(starts[i] + (reduce ? SCENES[i].dur - 0.5 : 0.001)); if (reduce) pause(); });
      bar.appendChild(b); return b;
    });
    var sr = document.createElement('ol'); sr.className = 'sr-only';
    SCENES.forEach(function (s) { var li = document.createElement('li'); li.textContent = s.cap; sr.appendChild(li); });
    host.appendChild(sr);

    var starts = [], acc = 0; SCENES.forEach(function (s) { starts.push(acc); acc += s.dur; });
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var t = 0, playing = false, last = null, shown = -1, raf = null;

    function render(time) {
      t = ((time % TOTAL) + TOTAL) % TOTAL;
      var idx = 0; while (idx < 4 && t >= starts[idx + 1]) idx++;
      var local = t - starts[idx], dur = SCENES[idx].dur;
      scenes.forEach(function (g, i) {
        if (i !== idx) { g.setAttribute('opacity', 0); g.setAttribute('visibility', 'hidden'); return; }
        g.setAttribute('visibility', 'visible');
        g.setAttribute('opacity', Math.min(clamp(local / FADE), clamp((dur - local) / FADE)).toFixed(3));
      });
      upd[idx](clamp(local / (dur - FADE)));
      if (idx !== shown) {
        shown = idx; cap.textContent = SCENES[idx].cap;
        dots.forEach(function (b, i) { b.setAttribute('aria-current', i === idx ? 'true' : 'false'); });
      }
    }
    function tick(now) {
      if (!playing) return;
      if (last != null) render(t + Math.min(0.1, (now - last) / 1000));
      last = now; raf = requestAnimationFrame(tick);
    }
    function paint() { play.textContent = playing ? 'Pause' : 'Play'; play.setAttribute('aria-label', playing ? 'Pause the animation' : 'Play the animation'); }
    function start() { if (playing) return; playing = true; last = null; raf = requestAnimationFrame(tick); paint(); }
    function pause() { playing = false; if (raf) cancelAnimationFrame(raf); paint(); }
    function seek(time) { render(time); last = null; }
    play.addEventListener('click', function () { userPaused = playing; if (playing) pause(); else start(); });
    var userPaused = false;

    if (reduce) { render(starts[0] + SCENES[0].dur - 0.5); paint(); }
    else {
      render(0); paint();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { if (!userPaused) start(); } else if (playing) { pause(); }
        }, { threshold: 0.35 }).observe(host);
      } else start();
    }
    host.__intro = { seek: function (time) { pause(); userPaused = true; seek(time); }, total: TOTAL, starts: starts };
  }
})();
