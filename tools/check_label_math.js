// Checks the page's JavaScript label math against curves computed by the
// training code in Python (the test_vectors in the export file).
//   node tools/check_label_math.js [path/to/label_lookup_state.json]
const path = require('path'), fs = require('fs');
const M = require(path.join(__dirname, '..', 'static', 'js', 'label-math.js'));
const file = process.argv[2] || path.join(__dirname, '..', 'static', 'data', 'label_lookup_state.json');
const d = JSON.parse(fs.readFileSync(file, 'utf8'));
const opts = { period: d.meta.period, magScale: d.meta.magnitude_scale || 0.001, clamp: d.meta.clamp_extrema_signs !== false };
let worst = 0, fail = 0;
for (const t of d.test_vectors) {
  const c = M.labelCurve(d.planes, t.incline, t.speed, opts);
  const err = c ? Math.max(...c.map((v, i) => Math.abs(v - t.label[i]))) : Infinity;
  worst = Math.max(worst, err);
  if (!(err < 1e-6)) fail++;
  console.log(`speed ${t.speed.toFixed(2)} m/s, incline ${String(t.incline).padStart(4)} deg: max |difference| = ${err.toExponential(2)} N·m/kg`);
}
console.log(`\n${d.test_vectors.length} test curves, worst difference ${worst.toExponential(2)} N·m/kg, ${fail} over 1e-6.`);
process.exit(fail ? 1 : 0);
