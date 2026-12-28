'use strict';
// Deterministic teaching simulation tests. No hardware, network or npm packages.
const assert = require('node:assert/strict');
const F = require('./flow.js');
const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance, `${a} != ${b}`);
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const finiteVector = a => assert.ok(a.every(Number.isFinite), 'Finite position');
const suites = [];
function test(name, run) { run(); suites.push(name); }
function noOverlap(intervals, resource) {
  intervals.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < intervals.length; i++) {
    assert.ok(intervals[i][0] >= intervals[i - 1][1] - 1e-7,
      `${resource} holds two parts: ${intervals[i - 1][2]}, ${intervals[i][2]}`);
  }
}

const batch = F.plan();
test('18 unique parts, five CNCs, four AGVs, nine arms and two QC stations', () => {
  const s = batch.at(0);
  assert.equal(batch.parts.length, 18);
  assert.equal(new Set(batch.parts.map(p => p.code)).size, 18);
  assert.equal(batch.parts[0].code, 'P-01');
  assert.equal(batch.parts[17].code, 'P-18');
  assert.deepEqual([s.mills.length, s.cars.length, s.arms.length, s.checks.length], [5, 4, 9, 2]);
  assert.deepEqual(batch.parts.map(p => p.machine).reduce((r, i) => (r[i]++, r), [0, 0, 0, 0, 0]), [4, 4, 4, 3, 3]);
  assert.ok(batch.duration > batch.warm && batch.warm > 0);
  for (const p of batch.parts) {
    const order = [p.start, p.load, p.cut, p.take, p.qtime, p.home, p.finish];
    assert.ok(order.every((t, i) => !i || t > order[i - 1]), `${p.code} process ordering`);
  }
});

test('All routes join at docks, brake at endpoints and share one cycle', () => {
  for (const r of F.routes) {
    near(r.seconds, F.period);
    const sections = [r.a, r.b, r.c, r.back];
    sections.forEach((line, i) => {
      const first = line.pose(0), last = line.pose(line.seconds);
      const next = sections[(i + 1) % sections.length].pose(0);
      near(first.x, line.pts[0][0]); near(first.z, line.pts[0][1]);
      near(last.x, next.x); near(last.z, next.z);
      assert.deepEqual(line.pose(-1), first);
      assert.deepEqual(line.pose(line.seconds + 10), last);
      assert.ok(line.length > 0 && line.seconds > 0);
      const a = line.pose(.0001), b = line.pose(line.seconds - .0001);
      assert.ok(Math.hypot(a.x - first.x, a.z - first.z) < 1e-6);
      assert.ok(Math.hypot(b.x - last.x, b.z - last.z) < 1e-6);
    });
  }
});

test('Part ownership is exclusive at carts, clamps, buffers, QC stations and robot hands', () => {
  const resources = new Map();
  const reserve = (key, a, b, p) => {
    if (!resources.has(key)) resources.set(key, []);
    resources.get(key).push([a, b, p.code]);
  };
  for (const p of batch.parts) {
    // Grip closes at 29% and opens at 71% of each four-second transfer.
    const pick = 4 * .29, drop = 4 * .71;
    reserve('AGV-' + p.first, p.start + drop, p.load + pick, p);
    reserve('AGV-' + p.last, p.take + drop, p.qtime + pick, p);
    reserve('AGV-' + p.last, p.qtime + 8 + drop, p.home + pick, p);
    reserve('CNC-' + p.machine, p.load + 8 + drop, p.take + pick, p);
    reserve('buffer-' + p.machine, p.load + drop, p.load + 8 + pick, p);
    reserve('QC-' + p.qc, p.qtime + drop, p.qtime + 8 + pick, p);
    for (const [arm, start] of [[0, p.start], [p.machine + 1, p.load],
      [p.machine + 1, p.load + 8], [p.machine + 1, p.take], [6 + p.qc, p.qtime],
      [6 + p.qc, p.qtime + 8], [8, p.home]]) reserve('arm-' + arm, start, start + 4, p);
  }
  for (const [key, intervals] of resources) noOverlap(intervals, key);
});

test('Part motion is continuous through every pickup, release and process handoff', () => {
  const epsilon = 1e-6;
  for (const p of batch.parts) {
    const handoffs = [p.start, p.start + 4, p.load, p.load + 4, p.load + 8, p.cut,
      p.take, p.take + 4, p.qtime, p.qtime + 4, p.qtime + 8, p.qtime + 12, p.home, p.finish];
    for (const begin of [p.start, p.load, p.load + 8, p.take, p.qtime, p.qtime + 8, p.home]) {
      for (const fraction of [.13, .24, .29, .41, .59, .71, .76, .87]) handoffs.push(begin + fraction * 4);
    }
    for (const time of handoffs) {
      if (time <= 0 || time >= batch.duration) continue;
      const a = batch.at(time - epsilon).goods[p.i].position;
      const b = batch.at(time + epsilon).goods[p.i].position;
      assert.ok(a && b, `${p.code} missing at a transfer`);
      assert.ok(distance(a, b) < .0001, `${p.code} teleports at ${time}`);
    }
    assert.ok(distance(batch.at(p.cut + 1).goods[p.i].position, p.bed) < 1e-9);
    assert.ok(distance(batch.at(p.qtime + 6).goods[p.i].position, p.gauge) < 1e-9);
  }
});

test('Full playback conserves all parts, keeps carts apart and stays reproducible', () => {
  let peakCutting = 0;
  let closestCart = Infinity;
  let previous = batch.at(0);
  const phases = new Set();
  const step = .2;
  for (let t = 0; t < batch.duration; t += step) {
    const s = batch.at(t);
    assert.equal(s.t, t);
    assert.equal(s.totals.reduce((a, b) => a + b, 0), 18);
    assert.deepEqual(s.totals, s.goods.reduce((counts, g) => (counts[g.stage]++, counts), Array(F.names.length).fill(0)));
    const carrying = s.cars.map(c => c.carry).filter(n => n !== null);
    assert.equal(new Set(carrying).size, carrying.length);
    for (let i = 0; i < s.cars.length; i++) {
      const c = s.cars[i];
      finiteVector([c.x, c.z, c.yaw]);
      for (let j = i + 1; j < s.cars.length; j++) {
        closestCart = Math.min(closestCart, Math.hypot(c.x - s.cars[j].x, c.z - s.cars[j].z));
      }
      const before = previous.cars[i];
      assert.ok(Math.hypot(c.x - before.x, c.z - before.z) <= step * 3.61 + 1e-7, 'Cart motion continuity');
    }
    s.goods.forEach((g, i) => {
      assert.ok(g.stage >= previous.goods[i].stage, 'The production stage only advances');
      phases.add(g.stage);
      if (g.position) finiteVector(g.position);
      if ([1, 4, 6].includes(g.stage) && g.detail.includes('AGV')) {
        const p = batch.parts[i], c = s.cars[g.stage === 1 ? p.first : p.last];
        assert.equal(c.carry, i);
        near(g.position[0], c.x); near(g.position[2], c.z);
      }
      if (g.stage === 3) assert.equal(s.mills[batch.parts[i].machine].n, i);
      if (g.stage === 5) assert.equal(s.checks[batch.parts[i].qc].n, i);
      if (g.result) assert.equal(g.result, batch.parts[i].reject ? 'reject' : 'pass');
    });
    s.arms.forEach(a => {
      finiteVector(a.tip);
      assert.ok(a.grip >= 0 && a.grip <= 1);
      if (a.part !== null && a.grip > .999999) {
        const part = s.goods[a.part].position;
        assert.ok(part, 'A closed gripper must hold a visible part');
        near(a.tip[0], part[0]); near(a.tip[1], part[1] + .38); near(a.tip[2], part[2]);
      }
    });
    s.mills.forEach(m => { assert.ok(m.progress >= 0 && m.progress <= 1); assert.ok(m.rpm >= 0); });
    peakCutting = Math.max(peakCutting, s.mills.filter(m => m.state === '加工').length);
    previous = s;
  }
  assert.deepEqual([...phases].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(peakCutting, 5);
  assert.ok(closestCart > 3, `Closest cart separation ${closestCart}`);
  for (const t of [0, batch.warm, batch.duration / 2, batch.duration]) {
    const expected = batch.at(t);
    batch.at(batch.duration); batch.at(0);
    assert.deepEqual(batch.at(t), expected, 'Seeking has no stateful side effects');
  }
  assert.deepEqual(batch.at(-10), batch.at(0));
  assert.deepEqual(batch.at(batch.duration + 10), batch.at(batch.duration));
  assert.deepEqual(batch.at(batch.duration).totals, [0, 0, 0, 0, 0, 0, 0, 16, 2]);
});

test('Changed batches and defect frequency finish with the expected inventory', () => {
  for (const count of [1, 5, 10, 18, 60]) {
    for (const every of [0, 1, 7]) {
      const p = F.plan(count, every), bad = every ? Math.floor(count / every) : 0;
      const s = p.at(p.duration);
      assert.equal(s.totals[7], count - bad);
      assert.equal(s.totals[8], bad);
      assert.equal(s.totals.slice(0, 7).reduce((a, b) => a + b, 0), 0);
      assert.equal(p.parts.filter(part => part.reject).length, bad);
      for (const t of [0, p.warm, p.duration / 2, p.duration]) {
        const v = p.at(t);
        assert.equal(v.goods.length, count);
        assert.equal(v.totals.reduce((a, b) => a + b, 0), count);
        assert.ok(v.goods.every(g => g.stage >= 0 && g.stage < F.names.length));
      }
    }
  }
  for (const n of [0, -1, 61, 1.5, NaN, Infinity, '18']) assert.throws(() => F.plan(n));
  for (const n of [-1, .5, NaN, '7']) assert.throws(() => F.plan(18, n));
});

for (const name of suites) console.log('PASS ' + name);
console.log(`PASS ${suites.length} suites. Fixed teaching data only. No devices contacted.`);
