// Bio-normative label math, shared by the page and by tools/check_label_math.js.
// Mirrors the training code: PlaneFit (a*incline + b*speed + c) for six features,
// then a periodic cubic Hermite profile through four knots with zero slope at
// each knot (gait_phase_utils.extrema_to_hermite).
(function (root) {
  'use strict';
  var FIELDS = ['max_mag', 'max_pct', 'min_mag', 'min_pct', 'max2min_zero_pct', 'min2max_zero_pct'];

  // Feature values at one walking condition. Magnitudes are converted with
  // magScale (the planes are stored in N·mm/kg; labels are in N·m/kg).
  function features(planes, incline, speed, opts) {
    var s = (opts && opts.magScale) || 1, clamp = !opts || opts.clamp !== false, f = {};
    FIELDS.forEach(function (k) { f[k] = planes[k].a * incline + planes[k].b * speed + planes[k].c; });
    f.max_mag *= s; f.min_mag *= s;
    if (clamp) { f.max_mag = Math.max(0, f.max_mag); f.min_mag = Math.min(0, f.min_mag); }
    return f;
  }

  // Four knots in gait order: extension peak, zero, flexion peak, zero.
  function knots(f, period) {
    function norm(p) { return ((p % period) + period) % period; }
    var ph = [norm(f.max_pct), norm(f.max2min_zero_pct), norm(f.min_pct), norm(f.min2max_zero_pct)];
    for (var i = 1; i < 4; i++) while (ph[i] <= ph[i - 1]) ph[i] += period;
    if (ph[3] - ph[0] >= period) return null;                 // features out of order
    return { phase: ph, value: [f.max_mag, 0, f.min_mag, 0], key: ['max', 'max2min_zero', 'min', 'min2max_zero'] };
  }

  // Label sampled at n points over one gait cycle (default 101: 0..100 %).
  function labelCurve(planes, incline, speed, opts) {
    var period = (opts && opts.period) || 100, n = (opts && opts.n) || 101, out = [], i;
    if (speed <= 0) { for (i = 0; i < n; i++) out.push(0); return out; }   // standing: no assistance
    var k = knots(features(planes, incline, speed, opts), period);
    if (!k) return null;
    var xs = [], ys = [];
    [-1, 0, 1].forEach(function (t) { for (var j = 0; j < 4; j++) { xs.push(k.phase[j] + t * period); ys.push(k.value[j]); } });
    for (i = 0; i < n; i++) {
      var x = i / (n - 1) * period, j = 0;
      while (j < xs.length - 2 && x >= xs[j + 1]) j++;
      var u = (x - xs[j]) / (xs[j + 1] - xs[j]);
      out.push(ys[j] + (ys[j + 1] - ys[j]) * (3 * u * u - 2 * u * u * u));
    }
    return out;
  }

  var api = { FIELDS: FIELDS, features: features, knots: knots, labelCurve: labelCurve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LabelMath = api;
})(typeof self !== 'undefined' ? self : this);
