/* Original procedural equipment for the offline community demonstration. */
(function (root) {
  'use strict';
  const T = root.THREE, K = root.Kit;
  const C = {shell:0xd9e0df, white:0xf1f3ef, edge:0x9eaead, steel:0x697c7d,
    dark:0x253a3c, black:0x14262a, orange:0xde742d, yellow:0xf2be36,
    green:0x23b79a, red:0xe15d45, blue:0x88c4d0, copper:0xa2825b};
  const clamp = (n,a=0,b=1) => Math.max(a,Math.min(b,n));
  const box = (...args) => K.box(...args), cyl = (...args) => K.cyl(...args);
  function batch(g) { if (K.batch) K.batch(g); return g; }
  function wheel(g,x,y,z,r,h,color) { const m=cyl(g,x,y,z,r,h,color);m.rotation.z=Math.PI/2;return m; }
  function bolts(g,x,y,z,orientation='front') {
    for (const dx of [-.075,.075]) for (const dy of [-.075,.075]) {
      const m=cyl(g,x+dx,y+dy,z,.016,.016,C.steel,8);
      if(orientation==='front')m.rotation.x=Math.PI/2;
    }
  }
  function slit(g,x,y,z,count,width) {
    for(let n=0;n<count;n++)box(g,x,y+n*.085,z,width,.024,.012,C.dark);
  }
  function number(g,text,x,y,z,w=.8) { return K.label(g,text,x,y,z,w,.18,'#e8f2ee','#253a3c'); }
  function stack(parent,x,y,z) {
    const group=K.group(parent,x,y,z), fixed=K.group(group);
    cyl(fixed,0,0,0,.065,.4,C.dark);
    cyl(fixed,0,.61,0,.095,.035,C.dark,12);
    for(const h of [.19,.335,.465])cyl(fixed,0,h,0,.095,.025,C.dark,12);
    batch(fixed);
    const colors=[C.red,C.yellow,C.green];
    const lamps=colors.map((color,n)=>{
      const mesh=cyl(group,0,.27+n*.13,0,.09,.105,color,12);
      mesh.material=mesh.material.clone();
      mesh.material.emissive.setHex(color);
      return mesh;
    });
    return {update(mode,time) {
      const lit=mode==='run'?2:mode==='fault'?0:1;
      lamps.forEach((lamp,n)=>{
        lamp.material.color.setHex(colors[n]).multiplyScalar(n===lit?1:.20);
        lamp.material.emissiveIntensity=n===lit?.42:0;
      });
    }};
  }
  function glass(parent,x,y,z,w,h) {
    const m=new T.Mesh(new T.BoxGeometry(w,h,.032),new T.MeshStandardMaterial({
      color:0x93b7b6,transparent:true,opacity:.24,roughness:.16,metalness:.1,depthWrite:false
    }));m.position.set(x,y,z);parent.add(m);return m;
  }
  function cnc(index) {
    const root=new T.Group();root.name='CNC-'+String(index).padStart(2,'0');
    const fixed=K.group(root);
    // Cast base, levelling feet, chip trough and enclosure.
    for(const x of [-1.88,1.88])for(const z of [-1.26,1.33])cyl(fixed,x,.12,z,.18,.24,C.dark,12);
    box(fixed,0,.33,.12,4.55,.37,3.65,C.dark);
    box(fixed,0,.55,.12,4.50,.15,3.58,C.edge);
    box(fixed,0,.80,.05,4.40,.35,3.45,C.shell);
    box(fixed,0,1.92,-1.52,4.4,2.34,.2,C.shell);
    box(fixed,-2.12,1.92,.08,.22,2.34,3.32,C.white);
    box(fixed,2.12,1.92,.08,.22,2.34,3.32,C.white);
    box(fixed,0,3.18,.08,4.47,.24,3.4,C.shell);
    box(fixed,0,3.32,-.43,3.72,.075,2.10,C.dark);
    box(fixed,0,3.39,-.43,3.56,.055,2.0,C.edge);
    box(fixed,0,3.17,1.82,4.47,.24,.18,C.white);
    box(fixed,0,3.04,1.925,4.48,.045,.025,C.orange);
    box(fixed,0,.75,1.84,4.4,.30,.22,C.dark);
    box(fixed,-1.91,1.92,1.72,.62,2.18,.21,C.white);
    box(fixed,1.91,1.92,1.72,.62,2.18,.21,C.white);
    for(const x of [-1.51,1.51])box(fixed,x,1.92,1.78,.1,2.19,.14,C.steel);
    for(let j=0;j<6;j++)box(fixed,-2.238,1.8+j*.11,-.45,.012,.035,1.1,C.steel);
    // Workbed and accessible fixture at the declared pickup coordinate.
    box(fixed,0,1.07,.79,2.55,.32,1.68,C.dark);
    box(fixed,0,1.22,.84,2.62,.12,1.70,C.steel);
    for(let j=-3;j<=3;j++)box(fixed,j*.3,1.284,.84,.025,.012,1.62,C.dark);
    box(fixed,0,1.20,1.32,1.20,.15,.84,C.edge);
    box(fixed,-.62,1.37,1.32,.16,.28,.78,C.dark);
    box(fixed,.62,1.37,1.32,.16,.28,.78,C.dark);
    box(fixed,0,1.283,1.32,.82,.018,.82,C.steel);
    box(fixed,0,2.12,-.65,.82,1.83,.30,C.dark);
    for(const x of [-.26,.26])box(fixed,x,2.13,-.43,.08,1.73,.08,C.steel);
    box(fixed,0,2.66,.08,.65,.57,1.12,C.edge);
    // Side control, touch screen, keypad, switches and emergency stop.
    box(fixed,1.93,2.11,1.93,.55,1.25,.20,C.dark);
    box(fixed,1.93,2.34,2.04,.42,.57,.025,C.black);
    for(let j=0;j<5;j++)box(fixed,1.9,2.52-j*.088,2.058,.28-j%2*.08,.019,.008,j===0?C.green:C.edge);
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(fixed,1.78+i*.15,1.91-j*.075,2.045,.10,.045,.015,j===3?C.steel:C.edge);
    const emergency=cyl(fixed,1.81,1.51,2.08,.075,.06,C.red,16);emergency.rotation.x=Math.PI/2;
    const power=cyl(fixed,2.05,1.51,2.08,.046,.06,C.green,12);power.rotation.x=Math.PI/2;
    box(fixed,-1.93,2.10,1.839,.22,.50,.018,C.edge);
    slit(fixed,-1.93,2.0,1.86,4,.16);
    box(fixed,-1.93,1.48,1.84,.31,.16,.015,C.yellow);
    number(fixed,'CNC-'+String(index).padStart(2,'0'),-.72,3.18,1.94,1.12);
    const signal=stack(root,1.70,2.90,-.7);
    batch(fixed);
    const doors=[];
    for(const side of [-1,1]) {
      const door=K.group(root,side*.70,0,1.865), metal=K.group(door);
      // The transparent aperture is surrounded by a four-strip frame.
      box(metal,0,.98,0,1.34,.22,.09,C.shell);
      box(metal,0,2.91,0,1.34,.20,.09,C.shell);
      for(const x of [-.60,.60])box(metal,x,1.94,0,.14,1.74,.09,C.shell);
      for(const x of [-.515,.515])box(metal,x,1.94,.025,.035,1.70,.07,C.dark);
      for(const y of [1.1,2.79])box(metal,0,y,.025,1.04,.04,.07,C.dark);
      box(metal,-side*.40,1.87,.115,.055,.53,.06,C.dark);
      box(metal,-side*.40,1.60,.08,.055,.04,.15,C.dark);
      box(metal,-side*.40,2.14,.08,.055,.04,.15,C.dark);
      batch(metal);glass(door,0,1.94,.015,1.02,1.68);doors.push(door);
    }
    const spindle=K.group(root,0,2.5,1.32), head=K.group(spindle);
    box(head,0,.27,0,.62,.62,.58,C.white);
    box(head,0,.30,.31,.48,.37,.035,C.edge);
    cyl(head,0,-.105,0,.19,.24,C.dark,20);
    cyl(head,0,-.26,0,.09,.12,C.steel,16);
    batch(head);
    const bit=cyl(spindle,0,-.355,0,.032,.11,C.copper,8);
    const fixture=K.group(root), jaws=[];
    for(const side of [-1,1]) {
      const jaw=K.group(fixture,side*.44,1.40,1.32), body=K.group(jaw);
      box(body,0,0,0,.14,.23,.72,C.steel);
      box(body,-side*.07,.04,0,.025,.14,.68,C.edge);batch(body);jaws.push(jaw);
    }
    return {root,update(open,cut,progress,time) {
      open=clamp(open);progress=clamp(progress);
      doors[0].position.x=-.70-.96*open;doors[1].position.x=.70+.96*open;
      // Pull clear of the gripper before the doors reopen.
      const travel=cut?clamp(Math.min(progress,1-progress)*52):0;
      const depth=clamp(travel*2-1);
      spindle.position.z=-.12+1.44*clamp(travel*2);
      spindle.position.y=2.40-depth*(.365-.025*Math.sin(time*8));
      signal.update(cut?'run':'idle',time);
      for(let j=0;j<2;j++)jaws[j].position.x=(j?1:-1)*(.44+.16*open);
      // Rotation is visible on the faceted cutting tool.
      bit.rotation.y=cut?time*18:0;
      root.userData.status=cut?'machining':open>.5?'loading':'ready';
    }};
  }
  function qc(index) {
    const root=new T.Group();root.name='QC-'+String(index).padStart(2,'0');
    const fixed=K.group(root);
    for(const x of [-1.50,1.50])for(const z of [-.70,1.64])cyl(fixed,x,.13,z,.12,.26,C.dark,12);
    box(fixed,0,.63,.45,3.25,.95,2.65,C.white);
    box(fixed,0,1.12,.45,3.43,.22,2.83,C.dark);
    box(fixed,0,1.255,.45,3.30,.05,2.69,C.steel);
    for(const x of [-1.45,1.45]) {
      box(fixed,x,2.10,.45,.20,1.64,.24,C.edge);
      box(fixed,x,2.12,.60,.12,1.5,.07,C.dark);
      box(fixed,x,1.32,.45,.40,.10,.48,C.white);
    }
    box(fixed,0,2.97,.45,3.30,.28,.42,C.white);
    box(fixed,0,2.80,.50,2.90,.055,.12,C.dark);
    box(fixed,0,.66,1.786,3.14,.026,.02,C.edge);
    for(const x of [-.80,.80]) {
      box(fixed,x,.65,1.79,1.40,.70,.035,C.shell);
      box(fixed,x+.46,.70,1.82,.06,.25,.07,C.dark);
    }
    box(fixed,1.06,1.65,1.75,.44,.58,.17,C.dark);
    box(fixed,1.06,1.70,1.85,.34,.35,.02,C.black);
    for(let i=0;i<3;i++)box(fixed,1.055,1.82-i*.09,1.87,.24,.02,.01,C.green);
    number(fixed,'QC-'+String(index).padStart(2,'0'),-.56,2.98,.68,.90);
    const signal=stack(root,1.44,2.95,.45);
    batch(fixed);
    const carriage=K.group(root), cb=K.group(carriage);
    box(cb,0,2.72,.57,.45,.36,.49,C.edge);
    cyl(cb,0,2.33,.57,.10,.48,C.steel,16);
    box(cb,0,2.06,.57,.24,.15,.25,C.dark);
    cyl(cb,0,1.94,.57,.034,.16,C.copper,12);
    batch(cb);
    const scan=new T.Mesh(new T.PlaneGeometry(.87,.87),new T.MeshBasicMaterial({color:C.green,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}));
    scan.rotation.x=-Math.PI/2;scan.position.set(0,1.67,1.32);root.add(scan);
    return {root,update(active,progress,result,time) {
      carriage.position.set(active?.22*Math.sin(progress*Math.PI*4):0,active?-.12:0,active?.75:-.66);
      signal.update(active?'run':result==='reject'?'fault':'idle',time);
      scan.visible=!!active;scan.material.opacity=.11+.08*Math.sin(time*6);
      scan.position.y=1.67+.045*Math.sin(time*3);
      root.userData.status=active?'inspecting':result||'ready';
    }};
  }
  function agv(index) {
    const root=new T.Group();root.name='AGV-'+String(index).padStart(2,'0');
    const fixed=K.group(root);
    box(fixed,0,.33,0,1.45,.38,1.88,C.dark);
    box(fixed,0,.54,0,1.55,.28,1.94,C.yellow);
    box(fixed,0,.71,-.05,1.39,.10,1.64,C.yellow);
    box(fixed,0,.19,0,1.25,.12,1.53,C.black);
    for(const z of [-.99,.99])box(fixed,0,.31,z,1.35,.15,.055,C.black);
    for(const x of [-.79,.79])box(fixed,x,.35,0,.055,.14,1.36,C.black);
    cyl(fixed,0,.81,0,.49,.13,C.dark,32);
    cyl(fixed,0,.90,0,.45,.05,C.edge,32);
    cyl(fixed,0,.929,0,.39,.022,C.dark,24);
    for(let a=0;a<6;a++){const t=a*Math.PI/3;cyl(fixed,.33*Math.cos(t),.946,.33*Math.sin(t),.025,.025,C.steel,8)}
    cyl(fixed,0,.77,.69,.12,.12,C.black,16);
    cyl(fixed,0,.85,.69,.11,.045,C.blue,16);
    for(const x of [-.54,.54]) {
      box(fixed,x,.50,.987,.18,.065,.022,C.white);
      box(fixed,x,.50,-.987,.15,.055,.022,C.red);
      cyl(fixed,x,.76,-.57,.05,.065,C.red,12);
    }
    box(fixed,0,.49,.993,.30,.12,.018,C.dark);
    number(fixed,'AGV-'+String(index).padStart(2,'0'),0,.62,1.003,.66);
    for(const x of [-.65,.65])for(const z of [-.72,.72])cyl(fixed,x,.776,z,.018,.01,C.dark,8);
    batch(fixed);
    const wheels=[];
    for(const x of [-.65,.65])for(const z of [-.61,.61]) {
      const g=K.group(root,x,.27,z), w=K.group(g);
      wheel(w,0,0,0,.265,.19,C.black);
      wheel(w,Math.sign(x)*.105,0,0,.16,.015,C.steel);
      wheel(w,Math.sign(x)*.118,0,0,.065,.025,C.dark);
      box(w,Math.sign(x)*.13,0,0,.016,.27,.055,C.edge);
      batch(w);wheels.push(g);
    }
    const glow=new T.Mesh(new T.RingGeometry(.57,.60,32),new T.MeshBasicMaterial({color:C.green,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}));
    glow.rotation.x=-Math.PI/2;glow.position.y=.025;root.add(glow);
    return {root,update(distance,moving,time) {
      for(const wheel of wheels)wheel.rotation.x=distance/.265;
      glow.material.opacity=moving?.38+.18*Math.sin(time*4):.16;
      root.userData.status=moving?'moving':'docked';
    }};
  }
  function arm(index) {
    const root=new T.Group();root.name='ROB-'+String(index).padStart(2,'0');
    const fixed=K.group(root);
    box(fixed,0,.08,0,1.10,.16,1.10,C.dark);
    cyl(fixed,0,.20,0,.47,.20,C.steel,24);
    cyl(fixed,0,.33,0,.43,.12,C.dark,24);
    for(const x of [-.43,.43])for(const z of [-.43,.43])cyl(fixed,x,.17,z,.042,.06,C.steel,8);
    batch(fixed);
    const yaw=K.group(root), column=K.group(yaw);
    cyl(column,0,.55,0,.37,.43,C.orange,24);
    box(column,0,.82,0,.55,.38,.50,C.orange);
    box(column,0,.70,-.28,.34,.35,.16,C.dark);
    wheel(column,0,1.05,0,.29,.66,C.orange);
    wheel(column,-.36,1.05,0,.19,.095,C.dark);
    wheel(column,.36,1.05,0,.19,.095,C.steel);
    batch(column);
    const l1=2.05,l2=1.95,sy=1.05;
    function link(length,upper) {
      const g=K.group(yaw), f=K.group(g);
      const w=upper?.42:.32;
      box(f,0,length*.50,0,w,length-.28,w*.92,C.orange);
      cyl(f,0,length*.49,0,w*.45,length-.24,C.orange,10);
      box(f,0,length*.49,-w*.51,w*.60,length*.60,.045,C.dark);
      for(const v of [.23,.68])box(f,w*.53,length*v,0,.04,.075,w*.7,C.shell);
      wheel(f,0,length,0,upper?.25:.20,w+.16,C.orange);
      wheel(f,-w*.65,length,0,upper?.16:.13,.065,C.dark);
      wheel(f,w*.65,length,0,upper?.16:.13,.065,C.steel);
      // Narrow service conduit along the back of the casting.
      K.beam(f,-w*.36,.18,-w*.58,-w*.36,length-.20,-w*.58,.038,C.dark);
      batch(f);return g;
    }
    const upper=link(l1,true),lower=link(l2,false);
    upper.position.y=sy;
    const wrist=K.group(yaw), wf=K.group(wrist);
    cyl(wf,0,.35,0,.18,.16,C.orange,20);
    cyl(wf,0,.24,0,.16,.075,C.dark,20);
    cyl(wf,0,.18,0,.13,.065,C.steel,16);
    box(wf,0,.105,0,1.03,.11,.27,C.dark);
    box(wf,0,.172,0,.66,.04,.23,C.steel);
    batch(wf);
    const fingers=[];
    for(const side of [-1,1]) {
      const finger=K.group(wrist), ff=K.group(finger);
      box(ff,0,-.06,0,.10,.31,.22,C.steel);
      box(ff,-side*.025,-.17,0,.15,.055,.25,C.dark);
      box(ff,0,.087,0,.17,.09,.29,C.edge);
      batch(ff);fingers.push(finger);
    }
    const result={root,update(x,y,z,grip) {
      const r=Math.hypot(x,z),wy=y+.40,h=wy-sy;
      const d=Math.hypot(r,h);
      // The declared work envelope is strictly inside this linkage's reach.
      const cosA=clamp((l1*l1+d*d-l2*l2)/(2*l1*Math.max(d,.001)),-1,1);
      const angle=Math.atan2(h,r)+Math.acos(cosA);
      const ey=sy+l1*Math.sin(angle),ez=l1*Math.cos(angle);
      yaw.rotation.y=Math.atan2(x,z);
      upper.rotation.x=Math.PI/2-angle;
      lower.position.set(0,ey,ez);
      lower.rotation.x=Math.atan2(r-ez,wy-ey);
      wrist.position.set(0,y,r);
      for(let n=0;n<2;n++)fingers[n].position.x=(n?1:-1)*(.43+.17*(1-clamp(grip)));
      root.userData.tip={x,y,z};
    }};
    result.update(0,1.7,1.6,0);
    return result;
  }
  root.Equipment=Object.freeze({cnc,qc,agv,arm});
})(window);
