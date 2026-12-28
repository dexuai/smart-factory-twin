/* A wholly fictional, deterministic single-part movement lesson. No I/O. */
(function (root) {
  'use strict';

  var duration = 30;
  var ends = [3, 8, 12, 18, 22, 28, 30];
  var phases = ['备料等待', '小车前往交接位', '机械臂搬入机床', '机床加工',
    '机械臂搬回小车', '小车前往检验位', '检验中'];

  function ease(p) { return p * p * (3 - 2 * p); }
  function at(seconds, rejected) {
    if (seconds === undefined) seconds = 0;
    if (rejected === undefined) rejected = false;
    if (typeof seconds !== 'number' || !Number.isFinite(seconds)) {
      throw new TypeError('seconds must be a finite number');
    }
    if (typeof rejected !== 'boolean') {
      throw new TypeError('rejected must be a boolean');
    }
    var t = Math.max(0, Math.min(duration, seconds));
    var i = 0;
    while (i < ends.length && t >= ends[i]) i += 1;
    var start = i === 0 ? 0 : ends[i - 1];
    var p = i < ends.length ? (t - start) / (ends[i] - start) : 1;
    var s = ease(p);
    var agvX = 0;
    var armAngle = Math.PI;
    var partX = 0;
    var partY = 0;
    var owner = '小车';
    var cnc = '空闲';
    var rpm = 0;

    if (i === 1) {
      agvX = 4 * s;
      partX = agvX;
    } else if (i === 2) {
      agvX = 4;
      armAngle = Math.PI * (1 - s);
      partX = 5 + Math.cos(armAngle);
      partY = Math.sin(Math.PI * s);
      owner = '机械臂';
      cnc = '装料中';
    } else if (i === 3) {
      agvX = 4;
      armAngle = 0;
      partX = 6;
      owner = '机床';
      cnc = '加工中';
      rpm = 1200 * Math.pow(Math.sin(Math.PI * p), 2);
    } else if (i === 4) {
      agvX = 4;
      armAngle = Math.PI * s;
      partX = 5 + Math.cos(armAngle);
      partY = Math.sin(Math.PI * s);
      owner = '机械臂';
      cnc = '卸料中';
    } else if (i === 5) {
      agvX = 4 + 6 * s;
      partX = agvX;
    } else if (i >= 6) {
      agvX = 10;
      partX = 10;
      owner = i === 6 ? '检验位' : (rejected ? '隔离区' : '合格区');
    }

    var finished = t === duration;
    return {
      phase: finished ? (rejected ? '隔离完成' : '合格完成') : phases[i],
      phaseIndex: i,
      progress: t / duration,
      seconds: t,
      agvX: agvX,
      armAngle: armAngle,
      partX: partX,
      partY: partY,
      owner: owner,
      cnc: cnc,
      rpm: rpm,
      quality: finished ? (rejected ? '隔离' : '合格') : (i === 6 ? '检验中' : '未检验'),
      finished: finished
    };
  }

  var api = Object.freeze({ at: at, duration: duration });
  root.TwinLesson = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis);
