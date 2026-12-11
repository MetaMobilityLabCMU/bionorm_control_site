// Label explorer and results viewer. Plain SVG, no dependencies.
// Colours were checked with a colour-blind separation validator:
//   bio-normative #009e9a, baseline #8259c9; labels use the text ink.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var C = { bio: '#009e9a', base: '#8259c9', ink: '#16191d', ink2: '#4a5158', grid: '#e3e7ea', axis: '#9aa3aa' };

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function html(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d == null ? 2 : d); }
  function niceTicks(lo, hi, n) {
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n)));
    var err = span / n / step;
    step *= err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1;
    var t = [], v = Math.ceil(lo / step - 1e-9) * step;
    for (; v <= hi + 1e-9; v += step) t.push(Math.abs(v) < 1e-12 ? 0 : v);
    return t;
  }

  // ---- shared line chart over the gait cycle (x: 0..100 %) -----------------
  // series: [{name, color, dash, values[101], band:{lo[],hi[]}}]
  function GaitChart(host, opts) {
    var W = opts.width || 640, H = opts.height || 340, m = { l: 58, r: 16, t: 14, b: 44 };
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    host.classList.add('chart');
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': opts.ariaLabel || '' }, host);
    var gGrid = el('g', {}, svg), gBand = el('g', {}, svg), gLine = el('g', {}, svg), gHover = el('g', {}, svg);
    var tip = html('div', 'chart-tip', null, host); tip.hidden = true;
    var y0 = opts.yMin, y1 = opts.yMax, series = [];
    function X(p) { return m.l + pw * p / 100; }
    function Y(v) { return m.t + ph * (1 - (v - y0) / (y1 - y0)); }

    function drawAxes() {
      while (gGrid.firstChild) gGrid.removeChild(gGrid.firstChild);
      niceTicks(y0, y1, 5).forEach(function (t) {
        el('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), stroke: t === 0 ? C.axis : C.grid, 'stroke-width': 1 }, gGrid);
        el('text', { x: m.l - 8, y: Y(t) + 4, 'text-anchor': 'end', class: 'tick' }, gGrid).textContent = fmt(t, opts.yDigits == null ? 2 : opts.yDigits);
      });
      [0, 20, 40, 60, 80, 100].forEach(function (p) {
        el('text', { x: X(p), y: H - m.b + 18, 'text-anchor': 'middle', class: 'tick' }, gGrid).textContent = p;
      });
      el('text', { x: m.l + pw / 2, y: H - 6, 'text-anchor': 'middle', class: 'axis-title' }, gGrid).textContent = 'Gait cycle (%)';
      var yt = el('text', { x: 14, y: m.t + ph / 2, 'text-anchor': 'middle', class: 'axis-title', transform: 'rotate(-90 14 ' + (m.t + ph / 2) + ')' }, gGrid);
      yt.textContent = opts.yTitle;
    }
    function path(vals) {
      return vals.map(function (v, i) { return (i ? 'L' : 'M') + X(i * 100 / (vals.length - 1)).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
    }
    function set(newSeries, markers) {
      series = newSeries;
      while (gBand.firstChild) gBand.removeChild(gBand.firstChild);
      while (gLine.firstChild) gLine.removeChild(gLine.firstChild);
      series.forEach(function (s) {
        if (s.band) {
          var d = path(s.band.hi) + s.band.lo.slice().reverse().map(function (v, i) {
            var p = (s.band.lo.length - 1 - i) * 100 / (s.band.lo.length - 1);
            return 'L' + X(p).toFixed(1) + ' ' + Y(v).toFixed(1);
          }).join('') + 'Z';
          el('path', { d: d, fill: s.color, opacity: 0.18 }, gBand);
        }
        var a = { d: path(s.values), fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
        if (s.dash) a['stroke-dasharray'] = s.dash;
        el('path', a, gLine);
      });
      (markers || []).forEach(function (k) { marker(gLine, k.shape, X(k.p), Y(k.v), 6, k.color); });
      hide();
    }
    function setRange(lo, hi) { y0 = lo; y1 = hi; drawAxes(); }

    // hover: crosshair snaps to the nearest gait-cycle percent, one readout for all series
    var cross = el('line', { y1: m.t, y2: m.t + ph, stroke: C.ink2, 'stroke-width': 1, 'stroke-dasharray': '3 3', visibility: 'hidden' }, gHover);
    var dots = el('g', {}, gHover);
    function hide() { cross.setAttribute('visibility', 'hidden'); while (dots.firstChild) dots.removeChild(dots.firstChild); tip.hidden = true; }
    function show(p) {
      if (!series.length) return;
      p = Math.max(0, Math.min(100, Math.round(p)));
      cross.setAttribute('x1', X(p)); cross.setAttribute('x2', X(p)); cross.setAttribute('visibility', 'visible');
      while (dots.firstChild) dots.removeChild(dots.firstChild);
      while (tip.firstChild) tip.removeChild(tip.firstChild);
      html('div', 'tip-head', p + '% of gait cycle', tip);
      series.forEach(function (s) {
        var i = Math.round(p * (s.values.length - 1) / 100), v = s.values[i];
        el('circle', { cx: X(p), cy: Y(v), r: 4, fill: s.color, stroke: '#fff', 'stroke-width': 2 }, dots);
        var row = html('div', 'tip-row', null, tip);
        var key = html('span', 'tip-key', null, row); key.style.background = s.color;
        html('strong', null, fmt(v, opts.tipDigits == null ? 3 : opts.tipDigits), row);
        html('span', 'tip-name', s.name, row);
      });
      tip.hidden = false;
      var left = X(p) / W * 100;
      tip.style.left = left + '%';
      tip.style.transform = 'translate(' + (left > 60 ? 'calc(-100% - 12px)' : '12px') + ', 0)';
    }
    var hit = el('rect', { x: m.l, y: m.t, width: pw, height: ph, fill: 'transparent', tabindex: 0, 'aria-label': 'Chart values. Use left and right arrow keys.' }, svg);
    var kb = 50;
    hit.addEventListener('pointermove', function (e) {
      var r = svg.getBoundingClientRect();
      show(((e.clientX - r.left) / r.width * W - m.l) / pw * 100);
    });
    hit.addEventListener('pointerleave', hide);
    hit.addEventListener('focus', function () { show(kb); });
    hit.addEventListener('blur', hide);
    hit.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') kb = Math.max(0, kb - 1); else if (e.key === 'ArrowRight') kb = Math.min(100, kb + 1); else return;
      e.preventDefault(); show(kb);
    });
    drawAxes();
    return { set: set, setRange: setRange };
  }

  function legend(host, items) {
    var box = html('div', 'chart-legend', null, host);
    items.forEach(function (it) {
      var row = html('span', 'legend-item', null, box);
      var key = html('span', 'legend-key' + (it.rect ? ' is-rect' : '') + (it.dash ? ' is-dash' : ''), null, row);
      key.style.color = it.color;
      html('span', null, it.name, row);
    });
    return box;
  }

  // ---- Label explorer --------------------------------------------------------
  // Sliders pick a walking condition. Each fitted plane shows a dot at that
  // condition; the same four features appear as knots on the label curve.
  // Math lives in label-math.js and is checked against the training code's
  // output with tools/check_label_math.js.
  // Feature colours (validated all-pairs for colour-blind separation) are always
  // paired with a shape and a text label.
  var FEAT = {
    max:          { name: 'Extension peak',        color: '#0aa5a1', shape: 'circle' },
    max2min_zero: { name: 'First zero crossing',   color: '#e07b00', shape: 'diamond' },
    min:          { name: 'Flexion peak',          color: '#8f55d6', shape: 'square' },
    min2max_zero: { name: 'Second zero crossing',  color: '#c93f6e', shape: 'triangle' }
  };
  function marker(parent, shape, x, y, r, color) {
    var a = { fill: color, stroke: '#fff', 'stroke-width': 2 };
    if (shape === 'circle') { a.cx = x; a.cy = y; a.r = r; return el('circle', a, parent); }
    if (shape === 'square') { a.x = x - r; a.y = y - r; a.width = 2 * r; a.height = 2 * r; return el('rect', a, parent); }
    var q = r * 1.25;
    a.d = shape === 'diamond' ? 'M' + x + ' ' + (y - q) + 'L' + (x + q) + ' ' + y + 'L' + x + ' ' + (y + q) + 'L' + (x - q) + ' ' + y + 'Z'
                              : 'M' + x + ' ' + (y - q) + 'L' + (x + q) + ' ' + (y + q * 0.85) + 'L' + (x - q) + ' ' + (y + q * 0.85) + 'Z';
    return el('path', a, parent);
  }
  function keySwatch(parent, f) {
    var s = el('svg', { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' }, null);
    marker(s, f.shape, 8, 8, 5, f.color); parent.appendChild(s); return s;
  }

  // One tilted panel: planes over (speed, incline) at a fixed viewing angle.
  // planes: [{feat, plane:{a,b,c,x_coords,y_coords,z_vals}, scale}]
  function PlanePanel(host, cfg) {
    var W = 420, H = 300, ox = 62, oy = 236, A = 190, a = 34, B = 118, b = 58, ZH = 150;
    host.classList.add('chart', 'plane-panel');
    html('p', 'chart-title', cfg.title, host);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': cfg.ariaLabel }, host);
    var d = cfg.domain, z0 = cfg.zMin, z1 = cfg.zMax;
    function P(speed, incline, z) {
      var u = (speed - d.s0) / (d.s1 - d.s0), v = (incline - d.i0) / (d.i1 - d.i0), w = (z - z0) / (z1 - z0);
      return [ox + u * A + v * B, oy + u * a - v * b - w * ZH];
    }
    function poly(pts) { return pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); }
    function val(pl, speed, incline) { return (pl.plane.a * incline + pl.plane.b * speed + pl.plane.c) * pl.scale; }
    var corners = [[d.s0, d.i0], [d.s1, d.i0], [d.s1, d.i1], [d.s0, d.i1]];

    // floor, with the tested region outlined
    el('polygon', { points: poly(corners.map(function (c) { return P(c[0], c[1], z0); })), fill: '#f4f6f7', stroke: C.grid }, svg);
    // speeds slower than any source condition: the planes are extrapolated there
    if (cfg.source && cfg.source.s0 > d.s0) {
      var e = cfg.source.s0;
      el('polygon', { points: poly([[d.s0, d.i0], [e, d.i0], [e, d.i1], [d.s0, d.i1]].map(function (c) { return P(c[0], c[1], z0); })), fill: '#dfe4e8' }, svg);
      var ep = P(e, d.i0, z0);
      el('line', { x1: ep[0], y1: ep[1], x2: ep[0], y2: ep[1] + 5, stroke: C.axis }, svg);
      el('text', { x: ep[0], y: ep[1] + 17, 'text-anchor': 'middle', class: 'tick' }, svg).textContent = e;
    }
    if (cfg.tested) {
      var t = cfg.tested;
      el('polygon', { points: poly([[t.s0, t.i0], [t.s1, t.i0], [t.s1, t.i1], [t.s0, t.i1]].map(function (c) { return P(c[0], c[1], z0); })), fill: 'none', stroke: C.axis, 'stroke-dasharray': '4 3' }, svg);
    }
    // vertical axis at the back-left corner
    var zb = P(d.s0, d.i1, z0), zt = P(d.s0, d.i1, z1);
    el('line', { x1: zb[0], y1: zb[1], x2: zt[0], y2: zt[1], stroke: C.axis }, svg);
    niceTicks(z0, z1, 3).forEach(function (t) {
      var p = P(d.s0, d.i1, t);
      el('line', { x1: p[0] - 4, x2: p[0], y1: p[1], y2: p[1], stroke: C.axis }, svg);
      el('text', { x: p[0] - 7, y: p[1] + 4, 'text-anchor': 'end', class: 'tick' }, svg).textContent = fmt(t, cfg.zDigits);
    });
    el('text', { x: zt[0], y: zt[1] - 8, 'text-anchor': 'middle', class: 'axis-title' }, svg).textContent = cfg.zTitle;
    // floor axis labels
    var s0p = P(d.s0, d.i0, z0), s1p = P(d.s1, d.i0, z0), i1p = P(d.s1, d.i1, z0);
    el('text', { x: s0p[0] - 2, y: s0p[1] + 15, 'text-anchor': 'end', class: 'tick' }, svg).textContent = d.s0;
    el('text', { x: s1p[0], y: s1p[1] + 15, 'text-anchor': 'middle', class: 'tick' }, svg).textContent = d.s1;
    el('text', { x: (s0p[0] + s1p[0]) / 2 - 6, y: (s0p[1] + s1p[1]) / 2 + 26, 'text-anchor': 'middle', class: 'axis-title' }, svg).textContent = 'Speed (m/s)';
    el('text', { x: s1p[0] + 8, y: s1p[1] + 2, class: 'tick' }, svg).textContent = d.i0 + '°';
    el('text', { x: i1p[0] + 6, y: i1p[1] + 4, class: 'tick' }, svg).textContent = d.i1 + '°';
    el('text', { x: (s1p[0] + i1p[0]) / 2 + 14, y: (s1p[1] + i1p[1]) / 2 + 14, class: 'axis-title' }, svg).textContent = 'Incline';

    // planes and their source points
    cfg.planes.forEach(function (pl) {
      var f = FEAT[pl.feat];
      el('polygon', { points: poly(corners.map(function (c) { return P(c[0], c[1], val(pl, c[0], c[1])); })), fill: f.color, 'fill-opacity': 0.16, stroke: f.color, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, svg);
      var g = el('g', { fill: f.color, 'fill-opacity': 0.45 }, svg);
      pl.plane.x_coords.forEach(function (inc, i) {
        var p = P(pl.plane.y_coords[i], inc, pl.plane.z_vals[i] * pl.scale);
        el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2 }, g);
      });
    });
    var gSel = el('g', {}, svg);
    function set(speed, incline) {
      while (gSel.firstChild) gSel.removeChild(gSel.firstChild);
      var foot = P(speed, incline, z0), top = foot;
      cfg.planes.forEach(function (pl) { var p = P(speed, incline, val(pl, speed, incline)); if (p[1] < top[1]) top = p; });
      el('line', { x1: foot[0], y1: foot[1], x2: top[0], y2: top[1], stroke: C.ink2, 'stroke-dasharray': '3 3' }, gSel);
      el('circle', { cx: foot[0], cy: foot[1], r: 3, fill: C.ink2 }, gSel);
      cfg.planes.forEach(function (pl) {
        var p = P(speed, incline, val(pl, speed, incline));
        marker(gSel, FEAT[pl.feat].shape, p[0], p[1], 6, FEAT[pl.feat].color);
      });
    }
    return { set: set };
  }

  function initExplorer(host) {
    var M = window.LabelMath;
    if (!M) return;
    fetch(host.getAttribute('data-src')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (file) {
      var planes = file.planes || file, meta = file.meta || {};
      M.FIELDS.forEach(function (k) { if (!planes[k] || typeof planes[k].a !== 'number') throw 0; });
      // The planes store magnitudes in N·mm/kg; labels are in N·m/kg.
      var opts = { period: meta.period || 100, magScale: meta.magnitude_scale || 0.001, clamp: meta.clamp_extrema_signs !== false };
      var inc = planes.max_mag.x_coords, spd = planes.max_mag.y_coords;
      // src: extent of the plane-fit source points. sl: slider range, taken from the
      // viewer's export so the website and the viewer match. dom: what the panels draw.
      var src = { i0: Math.min.apply(null, inc), i1: Math.max.apply(null, inc), s0: Math.min.apply(null, spd), s1: Math.max.apply(null, spd) };
      var sr = meta.slider_range || {};
      var sl = { s0: sr.speed ? sr.speed[0] : src.s0, s1: sr.speed ? sr.speed[1] : src.s1, i0: sr.incline ? sr.incline[0] : src.i0, i1: sr.incline ? sr.incline[1] : src.i1 };
      var dom = { i0: Math.min(src.i0, sl.i0), i1: Math.max(src.i1, sl.i1), s0: Math.min(src.s0, sl.s0), s1: Math.max(src.s1, sl.s1) };
      var lo = 0, hi = 0;
      [sl.i0, sl.i1].forEach(function (i) { [sl.s0, sl.s1].forEach(function (s) {
        var c = M.labelCurve(planes, i, s, opts); if (c) { lo = Math.min(lo, Math.min.apply(null, c)); hi = Math.max(hi, Math.max.apply(null, c)); }
      }); });
      var pad = (hi - lo) * 0.06;

      host.classList.remove('pending'); host.textContent = ''; host.classList.add('widget', 'explorer');
      var controls = html('div', 'controls', null, host);
      function slider(label, unit, min, max, step, value, digits) {
        var wrap = html('label', 'slider', null, controls);
        var head = html('span', 'slider-head', null, wrap);
        html('span', null, label, head);
        var out = html('strong', null, '', head);
        var input = html('input', null, null, wrap);
        input.type = 'range'; input.min = min; input.max = max; input.step = step; input.value = value;
        function paint() { out.textContent = Number(input.value).toFixed(digits) + unit; }
        input.addEventListener('input', function () { paint(); draw(); }); paint();
        return { input: input, paint: paint };
      }
      var sSpeed = slider('Walking speed', ' m/s', sl.s0, sl.s1, 0.05, 1.2, 2);
      var sInc = slider('Incline', '°', sl.i0, sl.i1, 0.5, 0, 1);
      var presets = html('div', 'presets', null, controls);
      [['Level, 1.2 m/s', 1.2, 0], ['10° incline, 0.8 m/s', 0.8, 10], ['Level, 0.6 m/s', 0.6, 0]].forEach(function (p) {
        var bt = html('button', null, p[0], presets); bt.type = 'button';
        bt.addEventListener('click', function () { sSpeed.input.value = p[1]; sInc.input.value = p[2]; sSpeed.paint(); sInc.paint(); draw(); });
      });

      var grid = html('div', 'explorer-grid', null, host);
      var left = html('div', 'explorer-planes', null, grid), right = html('div', 'explorer-curve', null, grid);
      html('p', 'step-title', '3. A plane fitted to each feature', left);
      var tested = { s0: 0.6, s1: 1.2, i0: 0, i1: 10 };
      function zRange(keys, scale) {
        var a = Infinity, b = -Infinity;
        keys.forEach(function (k) { [dom.i0, dom.i1].forEach(function (i) { [dom.s0, dom.s1].forEach(function (s) {
          var v = (planes[k].a * i + planes[k].b * s + planes[k].c) * scale; a = Math.min(a, v); b = Math.max(b, v); }); });
          planes[k].z_vals.forEach(function (z) { a = Math.min(a, z * scale); b = Math.max(b, z * scale); }); });
        return [a, b];
      }
      var zm = zRange(['max_mag', 'min_mag'], opts.magScale), zt = zRange(['max_pct', 'min_pct', 'max2min_zero_pct', 'min2max_zero_pct'], 1);
      var magPanel = PlanePanel(html('div', null, null, left), {
        title: 'Peak magnitude planes', zTitle: 'N·m/kg', zDigits: 1, zMin: zm[0], zMax: zm[1], domain: dom, tested: tested, source: src,
        ariaLabel: 'Fitted planes for extension and flexion peak magnitude over speed and incline, with the selected condition marked',
        planes: [{ feat: 'max', plane: planes.max_mag, scale: opts.magScale }, { feat: 'min', plane: planes.min_mag, scale: opts.magScale }] });
      var timPanel = PlanePanel(html('div', null, null, left), {
        title: 'Timing planes', zTitle: '% of gait cycle', zDigits: 0, zMin: Math.min(0, zt[0]), zMax: zt[1], domain: dom, tested: tested, source: src,
        ariaLabel: 'Fitted planes for the timing of the two peaks and two zero crossings over speed and incline, with the selected condition marked',
        planes: [{ feat: 'max', plane: planes.max_pct, scale: 1 }, { feat: 'max2min_zero', plane: planes.max2min_zero_pct, scale: 1 },
                 { feat: 'min', plane: planes.min_pct, scale: 1 }, { feat: 'min2max_zero', plane: planes.min2max_zero_pct, scale: 1 }] });

      html('p', 'step-title', '4. The label for the chosen condition', right);
      var chart = GaitChart(html('div', null, null, right), { width: 460, height: 330, yMin: lo - pad, yMax: hi + pad, yDigits: 1, yTitle: 'Label (N\u00b7m/kg), extension +', ariaLabel: 'Bio-normative label over the gait cycle for the selected speed and incline, with its four features marked' });
      var state = html('p', 'explorer-state', null, right);
      var table = html('table', 'feature-table', null, right);
      var note = html('p', 'side-note', null, host);
      note.textContent = 'Small dots are the source conditions. The darker strip of each floor is slower than any of them, and the dashed outline marks the conditions tested in the study. Computed in your browser.';

      function draw() {
        var speed = Number(sSpeed.input.value), incline = Number(sInc.input.value);
        magPanel.set(speed, incline); timPanel.set(speed, incline);
        var f = M.features(planes, incline, speed, opts), k = M.knots(f, opts.period), c = M.labelCurve(planes, incline, speed, opts);
        while (table.firstChild) table.removeChild(table.firstChild);
        var raw = M.features(planes, incline, speed, { period: opts.period, magScale: opts.magScale, clamp: false });
        var rows = [['max', f.max_mag, f.max_pct], ['max2min_zero', 0, f.max2min_zero_pct], ['min', f.min_mag, f.min_pct], ['min2max_zero', 0, f.min2max_zero_pct]];
        var head = html('tr', null, null, table); ['Feature', 'Timing', 'Magnitude'].forEach(function (t) { html('th', null, t, head); });
        rows.forEach(function (r) {
          var tr = html('tr', null, null, table), td = html('td', null, null, tr);
          keySwatch(td, FEAT[r[0]]); html('span', null, ' ' + FEAT[r[0]].name, td);
          html('td', null, (((r[2] % 100) + 100) % 100).toFixed(1) + '%', tr);
          var rawMag = r[0] === 'max' ? raw.max_mag : raw.min_mag;
          html('td', null, r[0].indexOf('zero') >= 0 ? '0' : speed <= 0 ? '0' : (rawMag !== r[1] ? '0 (clamped)' : fmt(r[1], 2) + ' N\u00b7m/kg'), tr);
        });
        state.textContent = speed <= 0 ? 'At 0 m/s the label is set to zero: standing, no assistance.'
          : speed < src.s0 ? 'Slower than any source condition (' + src.s0 + ' m/s): the planes are extrapolated here (darker floor).' : '';
        if (speed <= 0) { chart.set([{ name: 'Bio-normative label', color: C.ink, values: c }]); return; }
        if (!c || !k) { chart.set([]); return; }
        chart.set([{ name: 'Bio-normative label', color: C.ink, values: c }],
          k.key.map(function (key, j) { return { p: ((k.phase[j] % opts.period) + opts.period) % opts.period / opts.period * 100, v: k.value[j], shape: FEAT[key].shape, color: FEAT[key].color }; }));
      }
      draw();
    }).catch(function () { /* data file not there yet: the dashed placeholder stays */ });
  }

  // ---- Results viewer ----------------------------------------------------------
  var MET = [
    { name: 'Level, constant 1.2 m/s', bio: [9.8, 6.7], base: [9.3, 4.2] },
    { name: '10° incline, 0.8 m/s', bio: [6.9, 3.3], base: [7.5, 4.0] },
    { name: 'Varying speed, 0.6–1.2 m/s', bio: [8.0, 6.0], base: [7.8, 8.6] }
  ];

  function barChart(host) {
    var W = 640, H = 340, m = { l: 58, r: 16, t: 16, b: 48 }, pw = W - m.l - m.r, ph = H - m.t - m.b, yMax = 20;
    host.classList.add('chart');
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Reduction in net metabolic rate relative to no assistance, by walking condition and controller' }, host);
    var tip = html('div', 'chart-tip', null, host); tip.hidden = true;
    function Y(v) { return m.t + ph * (1 - v / yMax); }
    [0, 5, 10, 15, 20].forEach(function (t) {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(t), y2: Y(t), stroke: t ? C.grid : C.axis }, svg);
      el('text', { x: m.l - 8, y: Y(t) + 4, 'text-anchor': 'end', class: 'tick' }, svg).textContent = t;
    });
    var yt = el('text', { x: 14, y: m.t + ph / 2, 'text-anchor': 'middle', class: 'axis-title', transform: 'rotate(-90 14 ' + (m.t + ph / 2) + ')' }, svg);
    yt.textContent = 'Reduction vs no assistance (%)';
    var gw = pw / MET.length, bw = 46, gap = 2;
    MET.forEach(function (c, i) {
      var cx = m.l + gw * (i + 0.5);
      el('text', { x: cx, y: H - m.b + 20, 'text-anchor': 'middle', class: 'tick is-cat' }, svg).textContent = c.name;
      [['Bio-normative', c.bio, C.bio, cx - bw - gap / 2], ['Baseline (biological torque)', c.base, C.base, cx + gap / 2]].forEach(function (s) {
        var mean = s[1][0], sd = s[1][1], x = s[3], top = Y(mean);
        var bar = el('path', { d: 'M' + x + ' ' + Y(0) + 'V' + (top + 4) + 'q0 -4 4 -4h' + (bw - 8) + 'q4 0 4 4V' + Y(0) + 'Z', fill: s[2], tabindex: 0 }, svg);
        var wx = x + bw / 2;
        el('path', { d: 'M' + wx + ' ' + Y(Math.min(yMax, mean + sd)) + 'V' + Y(Math.max(0, mean - sd)) + 'M' + (wx - 5) + ' ' + Y(mean + sd) + 'h10M' + (wx - 5) + ' ' + Y(Math.max(0, mean - sd)) + 'h10', stroke: C.ink, 'stroke-width': 1.5, fill: 'none', 'pointer-events': 'none' }, svg);
        var hitBox = el('rect', { x: x - 1, y: m.t, width: bw + 2, height: ph, fill: 'transparent' }, svg);
        function show() {
          while (tip.firstChild) tip.removeChild(tip.firstChild);
          html('div', 'tip-head', c.name, tip);
          var row = html('div', 'tip-row', null, tip);
          var key = html('span', 'tip-key', null, row); key.style.background = s[2];
          html('strong', null, mean.toFixed(1) + '% ± ' + sd.toFixed(1), row);
          html('span', 'tip-name', s[0], row);
          tip.hidden = false; tip.style.left = (wx / W * 100) + '%';
          tip.style.transform = 'translate(' + (wx > W * 0.6 ? 'calc(-100% - 12px)' : '12px') + ', 0)';
          bar.setAttribute('opacity', 0.82);
        }
        function hide() { tip.hidden = true; bar.setAttribute('opacity', 1); }
        hitBox.addEventListener('pointermove', show); hitBox.addEventListener('pointerleave', hide);
        bar.addEventListener('focus', show); bar.addEventListener('blur', hide);
      });
    });
  }

  function initResults(host) {
    fetch(host.getAttribute('data-src')).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
      host.classList.remove('pending'); host.textContent = ''; host.classList.add('widget');
      var tabs = html('div', 'tabs', null, host); tabs.setAttribute('role', 'tablist');
      var panels = {};
      function tab(id, label) {
        var b = html('button', null, label, tabs); b.type = 'button'; b.setAttribute('role', 'tab');
        var p = html('div', 'tab-panel', null, host); p.setAttribute('role', 'tabpanel'); panels[id] = { b: b, p: p };
        b.addEventListener('click', function () { select(id); });
        return p;
      }
      function select(id) { Object.keys(panels).forEach(function (k) { var on = k === id; panels[k].p.hidden = !on; panels[k].b.setAttribute('aria-selected', on ? 'true' : 'false'); }); }

      // -- metabolic tab
      var pm = tab('met', 'Metabolic rate');
      html('p', 'chart-title', 'Reduction in net metabolic rate relative to no assistance', pm);
      legend(pm, [{ name: 'Bio-normative controller', color: C.bio, rect: true }, { name: 'Baseline (biological torque)', color: C.base, rect: true }]);
      barChart(html('div', null, null, pm));
      html('p', 'side-note', 'Bars: mean of per-participant percent change, N = 10. Whiskers: ± 1 SD. The two controllers did not differ significantly in any condition (Bonferroni-corrected p = 1.00).', pm);

      // -- tracking tab
      var pt = tab('trk', 'Torque tracking');
      html('p', 'chart-title', 'Motor command and its bio-normative label over the gait cycle', pt);
      // Two steps, so it is never ambiguous which trial a level-ground curve comes from:
      // first the kind of trial, then the condition within it.
      var controls = html('div', 'controls', null, pt);
      var TRIALS = {
        incline: { button: 'Constant speed, 0.8 m/s', label: 'Incline', first: 2,
                   showing: function (c) { return 'constant speed of 0.8 m/s at ' + (c.name === '0\u00b0' ? '0\u00b0 (level ground)' : 'a ' + c.name + ' incline'); } },
        speed:   { button: 'Varying speed, 0.6\u20131.2 m/s', label: 'Level ground. Strides grouped by belt speed', first: null,
                   showing: function (c) { return 'the varying-speed trial on level ground, strides taken at ' + c.name; } }
      };
      var trialRow = html('div', 'chips', null, controls);
      html('span', 'chips-label', 'Trial', trialRow);
      var buttons = [], rows = {}, trialButtons = {}, last = {}, trial = 'incline';
      Object.keys(TRIALS).forEach(function (k) {
        var tb = html('button', null, TRIALS[k].button, trialRow); tb.type = 'button'; trialButtons[k] = tb;
        tb.addEventListener('click', function () { pick(last[k]); });
        var row = html('div', 'chips', null, controls); rows[k] = row;
        html('span', 'chips-label', TRIALS[k].label, row);
        data.conditions.forEach(function (c, i) {
          if (c.set !== k) return;
          if (last[k] == null) last[k] = i;
          var text = c.name + (k === 'incline' && c.name === '0\u00b0' ? ' (level)' : '') + (c.absent_from_training ? ' \u2020' : '');
          var b = html('button', null, text, row); b.type = 'button';
          b.addEventListener('click', function () { pick(i); }); buttons[i] = b;
        });
      });
      var showing = html('p', 'showing', null, pt);
      legend(pt, [{ name: 'Motor command, group mean ± 1 SD', color: C.bio }, { name: 'Bio-normative label', color: C.ink, dash: true }]);
      var lo = 0, hi = 0;
      data.conditions.forEach(function (c) { lo = Math.min(lo, Math.min.apply(null, c.lo), Math.min.apply(null, c.label)); hi = Math.max(hi, Math.max.apply(null, c.hi), Math.max.apply(null, c.label)); });
      var chart = GaitChart(html('div', null, null, pt), { yMin: lo - 0.01, yMax: hi + 0.01, yTitle: 'Motor torque (Nm/kg)', ariaLabel: 'Group mean motor command and bio-normative label over the gait cycle for the selected condition' });
      var readout = html('p', 'readout', null, pt);
      html('p', 'side-note', '† Incline absent from the training data. Right leg, N = 10.', pt);
      function pick(i) {
        var c = data.conditions[i];
        trial = c.set; last[trial] = i;
        Object.keys(TRIALS).forEach(function (k) { rows[k].hidden = k !== trial; trialButtons[k].setAttribute('aria-pressed', k === trial ? 'true' : 'false'); });
        buttons.forEach(function (b, j) { if (b) b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        showing.textContent = ''; html('span', null, 'Showing: ', showing); html('strong', null, TRIALS[trial].showing(c) + '.', showing);
        chart.set([{ name: 'Motor command (mean)', color: C.bio, values: c.command, band: { lo: c.lo, hi: c.hi } }, { name: 'Bio-normative label', color: C.ink, dash: '6 4', values: c.label }]);
        readout.textContent = ''; html('strong', null, 'R² ' + c.r2, readout); html('span', null, '   RMSE ' + c.rmse + ' ' + data.units, readout);
      }
      pick(2);
      select('met');
    }).catch(function () {});
  }

  document.querySelectorAll('[data-widget="label-explorer"]').forEach(initExplorer);
  document.querySelectorAll('[data-widget="results-viewer"]').forEach(initResults);
})();
