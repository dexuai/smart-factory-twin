'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const TwinLesson = require('./engine.js');
const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

assert.equal(TwinLesson.duration, 30);
assert.strictEqual(globalThis.TwinLesson, TwinLesson);
assert.deepEqual(TwinLesson.at(), TwinLesson.at(0));
assert.deepEqual(TwinLesson.at(-5), TwinLesson.at(0));
assert.deepEqual(TwinLesson.at(100), TwinLesson.at(30));
assert.deepEqual(TwinLesson.at(100, true), TwinLesson.at(30, true));
for (const value of [NaN, Infinity, -Infinity, '3', null]) {
  assert.throws(() => TwinLesson.at(value), TypeError);
}
assert.throws(() => TwinLesson.at(0, 'false'), TypeError);

const starts = [0, 3, 8, 12, 18, 22, 28, 30];
for (let index = 0; index < starts.length; index++) {
  assert.equal(TwinLesson.at(starts[index]).phaseIndex, index);
  if (index > 0) assert.equal(TwinLesson.at(starts[index] - 1e-6).phaseIndex, index - 1);
}
const fields = ['phase', 'phaseIndex', 'progress', 'seconds', 'agvX', 'armAngle',
  'partX', 'partY', 'owner', 'cnc', 'rpm', 'quality', 'finished'];
assert.deepEqual(Object.keys(TwinLesson.at(0)), fields);

for (const t of starts.slice(1)) {
  const before = TwinLesson.at(t - 1e-5);
  const exact = TwinLesson.at(t);
  const after = TwinLesson.at(t + 1e-5);
  for (const key of ['agvX', 'armAngle', 'partX', 'partY', 'rpm']) {
    near(before[key], exact[key], 1e-6);
    near(after[key], exact[key], 1e-6);
  }
}
near(TwinLesson.at(5.5).agvX, 2);
near(TwinLesson.at(10).partX, 5);
near(TwinLesson.at(10).partY, 1);
near(TwinLesson.at(10).armAngle, Math.PI / 2);
near(TwinLesson.at(15).rpm, 1200);
near(TwinLesson.at(20).partX, 5);
near(TwinLesson.at(20).partY, 1);
near(TwinLesson.at(25).agvX, 7);
assert.equal(TwinLesson.at(15).owner, '机床');
assert.equal(TwinLesson.at(29).quality, '检验中');
assert.equal(TwinLesson.at(30).quality, '合格');
assert.equal(TwinLesson.at(30).owner, '合格区');
assert.equal(TwinLesson.at(30, true).quality, '隔离');
assert.equal(TwinLesson.at(30, true).owner, '隔离区');
assert.equal(TwinLesson.at(30, true).phase, '隔离完成');

let previous = TwinLesson.at(0);
for (let tick = 0; tick <= 3000; tick++) {
  const t = tick / 100;
  const state = TwinLesson.at(t);
  assert.deepEqual(state, TwinLesson.at(t));
  near(state.seconds, t);
  near(state.progress, t / 30);
  assert.ok(state.progress >= previous.progress);
  assert.ok(state.phaseIndex >= previous.phaseIndex);
  assert.equal(state.finished, t === 30);
  for (const key of ['progress', 'seconds', 'agvX', 'armAngle', 'partX', 'partY', 'rpm']) {
    assert.ok(Number.isFinite(state[key]), key);
  }
  assert.ok(state.agvX >= 0 && state.agvX <= 10);
  assert.ok(state.partX >= 0 && state.partX <= 10);
  assert.ok(state.partY >= 0 && state.partY <= 1);
  assert.ok(state.armAngle >= 0 && state.armAngle <= Math.PI);
  assert.ok(state.rpm >= 0 && state.rpm <= 1200);
  if (state.owner === '小车') near(state.partX, state.agvX);
  if (state.owner === '机械臂') {
    near(state.partX, 5 + Math.cos(state.armAngle));
    near(state.partY, Math.sin(state.armAngle));
    near((state.partX - 5) ** 2 + state.partY ** 2, 1);
  }
  if (t < 30) assert.deepEqual(state, TwinLesson.at(t, true));
  if (state.phaseIndex !== 3) assert.equal(state.rpm, 0);
  previous = state;
}
// A plain browser-like global, without CommonJS, gets the identical public API.
const browser = {};
vm.createContext(browser);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8'), browser);
assert.equal(browser.TwinLesson.duration, 30);
for (const t of [0, 8, 10, 15, 20, 29, 30]) {
  assert.equal(JSON.stringify(browser.TwinLesson.at(t)), JSON.stringify(TwinLesson.at(t)));
}
console.log('PASS: timing, boundaries, continuous trajectories, outcome branches, and browser/CommonJS exports');
