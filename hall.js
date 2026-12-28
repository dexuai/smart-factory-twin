/* Original procedural scenery for the offline community factory. MIT licensed. */
(function () {
  'use strict';
  const C = {
    concrete: '#c5d0cc', edge: '#7f9390', floor: '#dce3dd', seam: '#bdc9c3',
    machining: '#ccd7cc', quality: '#d2ddd8', storage: '#d8d7c3',
    dark: '#344b4f', steel: '#677b7c', silver: '#a5b4af', light: '#e6ece6',
    yellow: '#e3b638', orange: '#c76e29', rack: '#47777a',
    carton: '#bd955f', cartonLight: '#ceb384', timber: '#aa8752',
    white: '#f5f7ec', green: '#006858', blue: '#769a9c'
  };

  window.buildHall = function (parent) {
    const K = window.Kit;
    const hall = K.group(parent);
    hall.name = 'Original community factory scenery';
    const mesh = K.group(hall);
    const signs = K.group(hall);
    const wire = [];
    const box = (...a) => K.box(mesh, ...a);
    const cyl = (...a) => K.cyl(mesh, ...a);
    const beam = (...a) => K.beam(mesh, ...a);
    function label(text, x, y, z, w, h, color = C.dark, back = null) {
      return K.label(signs, text, x, y, z, w, h, color, back);
    }
    function floorText(text, x, z, w, h) {
      const sign = label(text, x, 0.035, z, w, h, C.steel);
      sign.rotation.x = -Math.PI / 2;
      return sign;
    }
    function outline(x, z, w, d, col, width = 0.065) {
      box(x, 0.026, z - d / 2, w, 0.012, width, col);
      box(x, 0.026, z + d / 2, w, 0.012, width, col);
      box(x - w / 2, 0.026, z, width, 0.012, d, col);
      box(x + w / 2, 0.026, z, width, 0.012, d, col);
    }
    function stripes(x, z, alongZ, length) {
      const g = K.group(mesh, x, 0.042, z);
      if (alongZ) g.rotation.y = Math.PI / 2;
      K.box(g, 0, 0, 0, length, 0.022, 0.23, C.yellow);
      for (let i = -length / 2 + 0.14; i < length / 2; i += 0.35) {
        const s = K.box(g, i, 0.016, 0, 0.15, 0.012, 0.255, C.dark);
        s.rotation.y = -0.48;
      }
    }
    function bollard(x, z, h = 0.8) {
      box(x, 0.04, z, 0.37, 0.08, 0.37, C.dark);
      cyl(x, h / 2, z, 0.11, h, C.yellow, 12);
      cyl(x, h * 0.60, z, 0.114, 0.12, C.dark, 12);
      cyl(x, h * 0.88, z, 0.114, 0.085, C.dark, 12);
    }
    function pallet(p, x, y, z, scale = 1) {
      const g = K.group(p, x, y, z);
      g.scale.setScalar(scale);
      for (const xx of [-0.48, 0, 0.48]) {
        K.box(g, xx, 0.06, 0, 0.13, 0.12, 1.0, C.timber);
        K.box(g, xx, 0.19, 0, 0.15, 0.11, 1.0, C.timber);
      }
      for (let zz = -0.46; zz < 0.5; zz += 0.23) {
        K.box(g, 0, 0.28, zz, 1.15, 0.09, 0.17, C.cartonLight);
        K.box(g, 0, 0.015, zz, 1.15, 0.035, 0.17, C.timber);
      }
      return g;
    }
    function carton(p, x, y, z, w, h, d, variation = 0) {
      K.box(p, x, y + h / 2, z, w, h, d, variation ? C.cartonLight : C.carton);
      K.box(p, x, y + h + 0.005, z, w * 0.12, 0.012, d + 0.01, C.timber);
      K.box(p, x, y + h * 0.5, z + d / 2 + 0.008, w * 0.46, h * 0.32, 0.016, C.white);
      for (let i = 0; i < 7; i++) {
        K.box(p, x - w * 0.15 + i * w * 0.045, y + h * 0.5, z + d / 2 + 0.018,
          0.014 + (i % 3) * 0.004, h * 0.19, 0.009, C.dark);
      }
    }
    function rack(x, z, turn, bays, height, tag, levels) {
      const g = K.group(mesh, x, 0, z);
      g.rotation.y = turn;
      const pitch = 2.9, depth = 1.45;
      const width = pitch * bays;
      for (let n = 0; n <= bays; n++) {
        const xx = n * pitch - width / 2;
        for (const zz of [-depth / 2, depth / 2]) {
          K.box(g, xx, height / 2, zz, 0.14, height, 0.14, C.rack);
          K.box(g, xx, 0.045, zz, 0.32, 0.09, 0.29, C.dark);
          K.box(g, xx, 0.45, zz, 0.19, 0.67, 0.19, C.yellow);
          K.box(g, xx, 0.51, zz + 0.102, 0.195, 0.12, 0.018, C.dark);
        }
        for (let yy = 0.35; yy < height - 0.2; yy += 1.1) {
          const top = Math.min(yy + 1.1, height - 0.12);
          K.beam(g, xx, yy, -depth / 2, xx, top, depth / 2, 0.026, C.silver);
          K.beam(g, xx, yy, depth / 2, xx, top, -depth / 2, 0.026, C.silver);
        }
      }
      levels.forEach((yy, li) => {
        for (const zz of [-depth / 2, depth / 2]) K.box(g, 0, yy, zz, width, 0.16, 0.12, C.orange);
        for (let n = 0; n < bays; n++) {
          const xx = (n + 0.5) * pitch - width / 2;
          K.box(g, xx, yy + 0.07, 0, pitch - 0.10, 0.055, depth - 0.12, C.silver);
          for (const side of [-0.68, 0.68]) {
            if ((n + li) % 4 === 3 && side > 0) continue;
            pallet(g, xx + side, yy + 0.10, 0, 0.84);
            const base = yy + 0.39;
            if ((n + li) % 3 === 1) {
              for (const zz of [-0.25, 0.25]) {
                carton(g, xx + side, base, zz, 0.79, 0.47, 0.45, li % 2);
                if (li === 0) carton(g, xx + side, base + 0.48, zz, 0.79, 0.35, 0.45, 1);
              }
            } else carton(g, xx + side, base, 0, 0.87, 0.69, 0.81, n % 2);
          }
        }
      });
      const badge = K.label(signs, tag, x, height + 0.30, z + 0.76, Math.min(4.2, width), 0.48, C.white, C.green);
      badge.rotation.y = turn;
      if (turn !== 0) { badge.position.x = x + 0.78; badge.position.z = z; }
      return g;
    }
    function fence(x, a, b) {
      const height = 1.73;
      const length = b - a;
      for (const zz of [a, (a + b) / 2, b]) {
        box(x, 0.045, zz, 0.32, 0.09, 0.32, C.dark);
        box(x, height / 2, zz, 0.115, height, 0.115, C.yellow);
      }
      for (const yy of [0.30, height - 0.07]) box(x, yy, (a + b) / 2, 0.07, 0.065, length, C.dark);
      for (let yy = 0.4; yy < height - 0.15; yy += 0.20) wire.push(x, yy, a, x, yy, b);
      for (let zz = a + 0.16; zz < b; zz += 0.20) wire.push(x, 0.3, zz, x, height - 0.07, zz);
      stripes(x, (a + b) / 2, true, length + 0.35);
    }

    function fenceAcross(z, a, b) {
      const height = 1.73;
      const length = b - a;
      for (const xx of [a, (a + b) / 2, b]) {
        box(xx, 0.045, z, 0.32, 0.09, 0.32, C.dark);
        box(xx, height / 2, z, 0.115, height, 0.115, C.yellow);
      }
      for (const yy of [0.30, height - 0.07]) box((a + b) / 2, yy, z, length, 0.065, 0.07, C.dark);
      for (let yy = 0.4; yy < height - 0.15; yy += 0.20) wire.push(a, yy, z, b, yy, z);
      for (let xx = a + 0.16; xx < b; xx += 0.20) wire.push(xx, 0.3, z, xx, height - 0.07, z);
      stripes((a + b) / 2, z, false, length + 0.35);
    }

    // A shallow cutaway plinth keeps the entire working floor readable.
    box(0, -0.38, 0, 48.55, 0.62, 30.5, C.edge);
    box(0, -0.075, 0, 48.2, 0.14, 30.1, C.concrete);
    box(0, -0.018, 0, 48, 0.036, 30, C.floor);
    box(-8, 0.006, -9.0, 24.6, 0.012, 10.5, C.machining);
    box(18.65, 0.006, -5.65, 9.55, 0.012, 14.1, C.machining);
    box(5.75, 0.007, 9.3, 14.4, 0.014, 10.7, C.quality);
    box(17.1, 0.007, 10.1, 7.2, 0.014, 8.0, C.storage);
    box(-11.8, 0.007, 11.6, 12.4, 0.014, 6.4, C.storage);
    box(-21.7, 0.007, -7.9, 3.7, 0.014, 12.6, C.storage);
    box(-21.5, 0.007, 7.8, 3.9, 0.014, 11.7, C.storage);
    for (let xx = -20; xx < 24; xx += 4) box(xx, 0.016, 0, 0.016, 0.012, 29.4, C.seam);
    for (let zz = -12; zz < 15; zz += 4) box(0, 0.016, zz, 47.4, 0.012, 0.016, C.seam);
    for (const x of [-23.9, 23.9]) box(x, 0.07, 0, 0.16, 0.14, 30, C.light);
    box(0, 0.07, 14.9, 47.6, 0.14, 0.16, C.light);
    box(0, -0.25, 15.28, 45, 0.045, 0.016, C.silver);

    // Rear elevation with panels, strip windows and a visible steel frame.
    box(0, 0.67, -14.65, 48, 1.34, 0.20, '#b7c6c0');
    box(0, 1.40, -14.65, 48, 0.13, 0.25, C.steel);
    box(0, 4.15, -14.65, 48, 0.18, 0.32, C.dark);
    box(0, 3.75, -14.68, 48, 0.12, 0.20, C.steel);
    const glassMat = new THREE.MeshStandardMaterial({color:'#9bb8ba',transparent:true,opacity:0.42,roughness:0.25,metalness:0.12,side:THREE.DoubleSide,depthWrite:false});
    const paneGeo = new THREE.PlaneGeometry(3.73, 2.08);
    for (let i = 0; i < 12; i++) {
      const x = -22 + 4 * i;
      const pane = new THREE.Mesh(paneGeo, glassMat);
      pane.position.set(x, 2.53, -14.64);
      hall.add(pane);
      box(x, 2.55, -14.58, 0.045, 2.1, 0.055, C.steel);
      box(x, 2.56, -14.59, 3.8, 0.045, 0.055, C.steel);
    }
    for (let xx = -24; xx <= 24; xx += 4) {
      box(xx, 2.15, -14.57, 0.18, 4.3, 0.20, C.dark);
      box(xx, 0.7, -14.42, 0.22, 1.1, 0.24, C.yellow);
      box(xx, 0.40, -14.28, 0.22, 0.17, 0.035, C.dark);
      box(xx, 0.78, -14.28, 0.22, 0.17, 0.035, C.dark);
      box(xx, 4.15, -13.85, 0.13, 0.15, 1.7, C.steel);
      beam(xx, 3.39, -14.45, xx, 4.1, -13.08, 0.055, C.steel);
    }
    for (const x of [-23.85, 23.85]) {
      box(x, 0.54, -8.8, 0.20, 1.08, 11.7, '#b7c6c0');
      box(x, 1.15, -8.8, 0.23, 0.10, 11.7, C.steel);
      for (const z of [-10.5, -6.3]) {
        box(x, 1.9, z, 0.17, 3.8, 0.19, C.dark);
        box(x, 0.65, z, 0.22, 1.1, 0.22, C.yellow);
      }
      box(x, 3.85, -8.7, 0.22, 0.16, 11.9, C.dark);
      box(x, 0.38, 10.0, 0.18, 0.76, 9.2, '#bbc8c0');
    }
    label('PRECISION MACHINING  /  01', -1.5, 3.16, -14.35, 7.5, 0.58, C.dark, C.light);
    label('RAW MATERIALS', -20.9, 1.0, -14.48, 3.3, 0.34, C.dark);
    label('MACHINING  /  02', 20.0, 1.0, -14.48, 4.1, 0.34, C.dark);
    for (const y of [3.46, 3.64]) {
      beam(-22.8, y, -14.13, 22.8, y, -14.13, 0.045, y < 3.5 ? C.blue : C.silver);
      for (const x of [-17, -3, 11, 22]) beam(x, y, -14.1, x, 0.65, -14.1, 0.033, C.silver);
    }
    box(0, 3.92, -12.9, 45, 0.07, 0.62, C.steel);
    for (const x of [-19, -12, -5, 2, 9, 16]) {
      box(x, 3.84, -12.88, 2.2, 0.12, 0.24, C.white);
      box(x, 4.1, -12.91, 0.035, 0.5, 0.035, C.steel);
    }

    // Open-front fenced cells preserve the AGV access lane.
    for (const x of [-13, -6, 1]) {
      outline(x, -8.45, 6.55, 9.55, C.yellow);
      fence(x - 3.23, -12.65, -5.9);
      fence(x + 3.23, -12.65, -5.9);
      stripes(x, -12.64, false, 6.5);
      box(x + 2.72, 0.21, -11.5, 0.43, 0.42, 0.85, C.steel);
      box(x + 2.72, 0.43, -11.5, 0.46, 0.06, 0.9, C.dark);
    }
    // The second machining island faces west, leaving both loading bays open.
    for (const z of [-9.15, -2.15]) {
      outline(18.65, z, 9.55, 6.55, C.yellow);
      fenceAcross(z - 3.23, 16.1, 22.85);
      fenceAcross(z + 3.23, 16.1, 22.85);
      stripes(22.84, z, true, 6.5);
      box(21.7, 0.21, z + 2.72, 0.85, 0.42, 0.43, C.steel);
      box(21.7, 0.43, z + 2.72, 0.9, 0.06, 0.46, C.dark);
    }
    for (const x of [2.25, 9.25]) {
      outline(x, 9.0, 6.5, 9.9, C.white);
      fence(x - 3.2, 6.1, 12.8);
      fence(x + 3.2, 6.1, 12.8);
      stripes(x, 13.95, false, 6.3);
    }
    floorText('QC  /  MEASUREMENT', 5.75, 14.35, 12.2, 0.45);
    floorText('FINISHED GOODS', -11.6, 14.3, 10.8, 0.44);
    floorText('RECEIVING', -21.35, 1.12, 3.4, 0.52);

    // Stored stock is static scenery. The animated transfer tables are separate.
    rack(-22.35, -8.8, Math.PI / 2, 3, 4.25, 'RAW  /  A', [0.23, 1.66, 3.09]);
    rack(-22.18, 8.45, Math.PI / 2, 2, 3.0, 'RAW  /  B', [0.23, 1.66]);
    rack(-11.45, 12.78, 0, 4, 2.68, 'FINISHED GOODS', [0.22, 1.53]);
    for (const point of [[-20.0, 3.25], [-20.0, 12.3], [-17.9, 11.6]]) bollard(point[0], point[1]);
    outline(-7.7, 8.48, 2.45, 2.5, C.orange, 0.10);
    floorText('HOLD', -7.7, 6.95, 2.2, 0.38);
    outline(-11, 8.48, 2.55, 2.5, C.yellow, 0.08);
    floorText('RECEIPT', -11, 6.95, 2.3, 0.38);
    // An open packing workshop occupies the front-right corner.
    outline(17.10, 10.1, 7.2, 8.0, C.white, 0.075);
    rack(17.15, 13.13, 0, 2, 2.46, 'PACKAGING', [0.22, 1.32]);
    for (const [x,z] of [[19.6,10.1],[19.6,11.5]]) {
      pallet(mesh,x,0,z);
      carton(mesh,x-0.26,0.34,z,0.48,0.63,0.85,0);
      carton(mesh,x+0.26,0.34,z,0.48,0.63,0.85,1);
      if(z<11) carton(mesh,x,0.98,z,1.0,0.45,0.85,1);
    }
    outline(19.6, 10.8, 1.55, 3.15, C.yellow, 0.055);
    // A waist-high packing desk and its inspection terminal.
    for (const x of [14.4,16.8]) for (const z of [10.1,11.5]) box(x,0.44,z,0.09,0.88,0.09,C.steel);
    box(15.6,0.91,10.8,2.7,0.12,1.65,C.light);
    carton(mesh,14.85,0.98,10.8,0.65,0.48,0.63,1);
    box(16.3,1.27,11.2,0.52,0.42,0.06,C.dark);
    box(16.3,1.05,11.21,0.06,0.28,0.09,C.steel);
    box(16.3,0.99,10.9,0.51,0.025,0.19,C.steel);
    label('PACKING',15.55,1.7,11.55,2.8,0.4,C.dark,C.white);
    // Roller bed and waiting totes keep the aisle-facing edge low and visible.
    for (const z of [6.7,9.0]) for(const x of [14.0,15.4]) box(x,0.39,z,0.09,0.78,0.09,C.steel);
    for (const x of [13.92,15.48]) box(x,0.83,7.85,0.12,0.22,2.55,C.steel);
    for(let z=6.65;z<9.1;z+=0.19) beam(14.0,0.91,z,15.4,0.91,z,0.058,C.silver);
    for (const x of [17.3,18.2,19.1]) {
      box(x,0.35,7.8,0.64,0.70,0.68,C.blue);
      box(x,0.72,7.8,0.7,0.07,0.72,C.steel);
      box(x,0.55,8.15,0.3,0.16,0.015,C.white);
    }
    floorText('PACKING  /  DISPATCH', 17.1, 6.18, 6.4, 0.42);
    for (const x of [13.65,20.55]) bollard(x,13.8,0.7);

    // Compact services stay against the perimeter and behind the equipment.
    function cabinet(x,z,w,h,d,colour=C.light) {
      box(x,h/2,z,w,h,d,colour);
      box(x,0.09,z,w+0.12,0.18,d+0.10,C.steel);
      box(x,h/2,z+d/2+0.018,w-0.12,h-0.14,0.035,C.silver);
      box(x+w*0.3,h*0.55,z+d/2+0.055,0.035,0.22,0.045,C.dark);
      for (let i=0;i<7;i++) box(x,h*0.25+i*0.06,z+d/2+0.047,w*0.65,0.025,0.02,C.dark);
      box(x-w*0.28,h*0.79,z+d/2+0.055,0.13,0.16,0.02,C.yellow);
    }
    // A compact utility island sits inside the route, below the sightline.
    box(9.445,0.008,-4.65,2.95,0.016,9.3,C.quality);
    outline(9.445, -4.65, 2.95, 9.3, C.white, 0.075);
    cabinet(9.42,-7.75,1.80,1.62,1.10);
    cabinet(9.42,-5.72,1.80,1.35,1.10);
    for (const z of [-7.75,-5.72]) {
      box(9.42,0.16,z,1.94,0.10,1.22,C.orange);
      box(9.42,1.60+(z>-7?-.27:0),z,1.87,0.075,1.17,C.orange);
    }
    cyl(9.42,0.76,-3.55,0.51,1.35,C.blue,24);
    cyl(9.42,1.46,-3.55,0.47,0.12,C.steel,24);
    cyl(9.42,0.10,-3.55,0.56,0.20,C.dark,24);
    beam(9.42,1.58,-3.55,9.42,1.85,-3.55,0.048,C.silver);
    beam(9.42,1.85,-3.55,10.38,1.85,-3.55,0.048,C.silver);
    beam(10.38,1.85,-3.55,10.38,1.85,-8.6,0.048,C.silver);
    for(const z of [-8.6,-5.4,-2.2]) box(10.38,0.62,z,0.05,1.24,0.05,C.steel);
    floorText('UTILITIES',9.44,-1.03,2.5,0.40);
    cabinet(22.0,11.65,1.8,1.95,1.35,C.blue);
    box(22.0,1.98,11.65,1.85,0.10,1.4,C.steel);
    for(const x of [21.6,22.4]) cyl(x,2.05,11.65,0.29,0.08,C.dark,18);
    box(22.3,0.65,7.7,0.82,1.3,0.7,C.green);
    label('SERVICE',22.0,2.43,11.66,2.7,0.42,C.dark,C.white);
    // Small fire stations are generic fixtures, with no real operational claims.
    for(const x of [-18.8,19.2]) {
      box(x,1.05,-14.32,0.7,0.9,0.25,'#b64939');
      box(x,1.05,-14.17,0.53,0.65,0.04,C.light);
      cyl(x,0.62,-13.9,0.13,0.60,'#b64939',12);
      beam(x,0.94,-13.9,x+0.16,1.03,-13.9,0.025,C.dark);
    }

    if (wire.length) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(wire,3));
      const grid = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({color:C.dark,transparent:true,opacity:0.58}));
      hall.add(grid);
    }
    K.batch(mesh);
    return hall;
  };
})();
