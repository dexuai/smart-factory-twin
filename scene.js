// Offline WebGL view. The scene reads a snapshot and never owns production state.
(function(T,K,F,E){
  'use strict';
  const {box,cyl,group,label}=K;
  const V=T.Vector3, pi=Math.PI, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  function docks(parent){
    const floor=group(parent), asphalt=0x54656b,yellow=0xebbc47,white=0xe1e9e2;
    const plate=(x,z,w,d,c,y=.058)=>box(floor,x,y,z,w,.01,d,c);
    const strips=[];
    function lane(x,z,w,d){strips.push([x,z,w,d]);}
    // North branch rounds a utilities island to reach the east machining cell.
    lane(-5.67,-2.15,26.76,2.5);lane(-2.725,2.15,32.65,2.5);
    lane(-17.8,0,2.5,4.3);lane(6.46,-6.5,2.5,11.2);
    lane(9.405,-10.85,8.39,2.5);lane(12.35,-4.35,2.5,15.5);
    const spurs=[...F.machines.map(m=>m.east?[14.25,m.z,true]:[m.x,-4.05,false]),
      ...[-11,...F.inspections].map(x=>[x,4.05,false])];
    for(const [x,z,east] of spurs)lane(x,z,east?3.65:2.5,east?2.5:3.65);
    strips.forEach(([x,z,w,d])=>plate(x,z,w+.14,d+.14,yellow,.053));
    strips.forEach(([x,z,w,d],i)=>plate(x,z,w,d,asphalt,.068+(i%3)*.002));
    function dashes(x,z,a,b) {
      const n=Math.round(Math.hypot(a-x,b-z)/1.08);
      for(let j=0;j<n;j++)plate(x+(a-x)*(j+.5)/n,z+(b-z)*(j+.5)/n,x===a?.045:.54,x===a?.54:.045,white,.09);
    }
    const road=[[-17.8,-2.15],[6.46,-2.15],[6.46,-10.85],[12.35,-10.85],[12.35,2.15],[-17.8,2.15],[-17.8,-2.15]];
    for(let i=1;i<road.length;i++)dashes(...road[i-1],...road[i]);
    for(const [i,[u,v,side]] of spurs.entries()){
      const x=side?14.68:u,z=side?v:Math.sign(v)*4.48;
      for(const a of [-1,1]){
        if(side){
          plate(x,z+a*1.015,2.41,.043,white,.09);
          plate(x+a*1.19,z,.043,2.07,white,.09);
        }else{
          plate(x+a*1.015,z,.043,2.41,white,.09);
          plate(x,z+a*1.19,2.07,.043,white,.09);
        }
      }
      label(floor,'D'+String(i+1).padStart(2,'0'),x,.104,z,1.53,.51,'#dce8df').rotation.x=-pi/2;
    }
    for(const x of [-9,4.48])for(const s of [1,-1]){
      if(x<0&&s>0)continue;
      for(let j=-2;j<=2;j++)plate(x+j*.24,s*2.15,.13,1.83,white,.086);
    }
    for(let j=-2;j<=2;j++)plate(12.35,-5.8+j*.24,1.83,.13,white,.086);
    for(const [x,z,s] of [[-2.3,-2.68,1],[9.3,-11.44,1],[-1,2.66,-1],[7.2,2.66,-1],[-15,2.66,-1]]){
      plate(x,z,.92,.092,white,.091);
      for(const j of [-1,1])plate(x+.32*s,z+j*.11,.42,.089,white,.091).rotation.y=s*j*.67;
    }
    // Transfer platforms. The rollers are independent of the floor lanes.
    for (const [x,y,z] of [F.docks.raw,F.docks.good,F.docks.bad]){
      const c=x===-7.7?0xb54d39:0x136a62;
      const mid=z+.77;
      for(const a of [-.76,.76]){
        box(floor,x+a,y-.16,mid,.13,.28,3.22,c);
        for (const b of [-1.34,0,1.34])box(floor,x+a,.41,mid+b,.12,.82,.12,0x526567);
      }
      for(let i=0;i<16;i++)cyl(floor,x,y-.084,mid-1.5+i*.2,.084,1.45,0xb7c8cc,12).rotation.z=pi/2;
    }
    for(const cell of F.machines){
      const [x,,z]=cell.point(-2.38,0,4.18);
      box(floor,x,.47,z,.9,.94,.9,0x485c5e);
      box(floor,x,.975,z,1.08,.11,1.08,0xe5ad42);
      cyl(floor,x,1.034,z,.45,.008,0x3e5150);
    }
    K.batch(floor);
    floor.traverse(m=>{m.castShadow=false});
  }
  function slug(){
    const part=group(null);
    const body=cyl(part,0,.18,0,.38,.35,0xd68e32,32);
    const cap=cyl(part,0,.357,0,.35,.045,0xf5bd63,32);
    const bore=cyl(part,0,.382,0,.118,.014,0x504432,20);
    const holes=group(part);
    for(let i=0;i<6;i++)cyl(holes,.248*Math.sin(i*pi/3),.383,.248*Math.cos(i*pi/3),.035,.014,0x5c584c,10);
    K.batch(holes);
    return {part,set(machined,result){
      bore.visible=holes.visible=machined;
      cap.material=K.mat(machined?0xffd37b:0xeabb73);
      body.material=K.mat(result==='reject'?0xcf482a:result==='pass'?0x1da284:0xd68e32);
    }};
  }
  function create(canvas,overlay,select,tr){
    const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
    const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,260);
    const sceneColor=0xc9d9da;
    scene.background=new T.Color(sceneColor);
    const base=new T.Mesh(new T.PlaneGeometry(400,400),new T.ShadowMaterial({opacity:.13}));
    base.position.y=-.7;base.rotation.x=-pi/2;base.receiveShadow=true;scene.add(base);
    scene.add(new T.HemisphereLight(0xffffff,0xbecac9,1.83));
    const key=new T.DirectionalLight(0xfff9ec,2.05);
    key.position.set(-19,37,18);
    key.castShadow=true;
    Object.assign(key.shadow.camera,{left:-31,right:31,top:30,bottom:-30,near:.5,far:95});
    key.shadow.mapSize.set(2048,2048);
    key.shadow.bias=-.00021;key.shadow.normalBias=.026;scene.add(key);
    const fill=new T.DirectionalLight(0xd7eeff,.63);fill.position.set(15,9,-14);scene.add(fill);
    window.buildHall(scene);docks(scene);
    const hotspots=[], detectors=[], labels=[];
    function pointer(root,kind,i){
      root.userData.target={kind,i};
      detectors.push(root);
    }
    function tag(text,kind,i,x,y,z,cls=''){
      const el=document.createElement('button');
      el.type='button';el.className='tag '+cls;el.textContent=text;
      el.onclick=()=>select(kind,item.i);
      overlay.appendChild(el);
      const item={el,x,y,z,kind,i};labels.push(item);return item;
    }
    function station(kind,i,x,z,angle,model){
      model.root.position.set(x,0,z);
      model.root.rotation.y=angle;
      scene.add(model.root);pointer(model.root,kind,i);
      return model;
    }
    const mills=F.machines.map((m,i)=>station('cnc',i,m.x,m.z,m.angle,E.cnc(i+1)));
    const gauges=F.inspections.map((x,i)=>station('qc',i,x,9.8,pi,E.qc(i+1)));
    const robots=F.bases.map(([x,,z],i)=>station('arm',i,x,z,0,E.arm(i+1)));
    const cars=Array.from({length:4},(_,i)=>station('agv',i,0,0,0,E.agv(i+1)));
    const parts=[];
    const machineTags=F.machines.map((m,i)=>tag(F.id('CNC',i),'cnc',i,m.x,4,m.z));
    F.inspections.forEach((x,i)=>tag(F.id('QC',i),'qc',i,x,3.5,9.8));
    const carTags=cars.map((_,i)=>tag(F.id('AGV',i),'agv',i,0,1.92,0,'cart'));
    const rawTag=tag('','raw',0,-21,3.68,-2,'area');
    const storeTag=tag('','store',0,-12.6,3.45,11.8,'area');
    function translate(){
      rawTag.el.textContent=tr('原料库');
      storeTag.el.textContent=tr('成品库');
    }
    const focusTag=tag('','part',0,0,0,0,'part');
    const ring=new T.Mesh(new T.RingGeometry(1.27,1.34,64),new T.MeshBasicMaterial({color:0x27faad,side:T.DoubleSide}));
    ring.rotation.x=-pi/2;scene.add(ring);
    const tracks=new Map();
    for(const r of F.routes)for(const path of [r.a,r.b,r.c,r.back]){
      if(tracks.has(path))continue;
      const points=path.pts.map(([x,z])=>new V(x,.125,z));
      const curve=new T.CurvePath();for(let i=1;i<points.length;i++)curve.add(new T.LineCurve3(points[i-1],points[i]));
      const mesh=new T.Mesh(new T.TubeGeometry(curve,160,.068,5,false),new T.MeshBasicMaterial({color:0x56ffba}));
      mesh.visible=false;scene.add(mesh);tracks.set(path,mesh);
    }
    const point=new V(),target=new V(0,1,0);
    let w=1,h=1,mode='all',idx=0,trace=0,first=true,follow=false,autoAngle=true;
    let yaw=-.165,pitch=.739,zoom=1,span=54,showTags=true,showRoute=true;
    const goal={yaw,pitch,zoom:1,x:0,z:0,y:1,span:56};
    function focus(kind,i=0){
      idx=i;mode=kind;follow=false;autoAngle=true;
      const aim=(x,y,z,width,bearing=.28,elevation=.54)=>Object.assign(goal,{x,y,z,span:width,yaw:bearing,pitch:elevation,zoom:1});
      if(kind==='all')aim(0,1,0,56,-.165,.739);
      if(kind==='top')aim(0,1,0,56,0,1.54);
      if(kind==='cnc'){const m=F.machines[i];aim(...m.point(-.39,1.35,2.2),11.9,m.angle+.32,.43)}
      if(kind==='arm'){const [x,,z]=F.bases[i];aim(x,1.38,z,9.8,i>=6?2.79:i===4||i===5?-1.27:.37,.56)}
      if(kind==='raw')aim(-19.7,1,-1,12,.83,.6);
      if(kind==='store')aim(-9.8,1,7.3,13,2.72,.64);
      if(kind==='qc')aim(F.inspections[i]+.45,1.3,7.6,10.6,2.78,.55);
      if(kind==='agv'||kind==='part'){
        follow=true;goal.span=kind==='part'?11:12;goal.zoom=1;goal.y=1;
        goal.yaw=.35;goal.pitch=.69;
      }
      if(kind==='part')trace=i;
    }
    function track(i){trace=i;focus('part',i)}
    function resize(){
      w=Math.max(canvas.clientWidth,1);h=Math.max(canvas.clientHeight,1);
      renderer.setSize(w,h,false);
    }
    new ResizeObserver(resize).observe(canvas);resize();
    function scale(ratio){goal.zoom=clamp(goal.zoom*ratio,.46,9)}
    const cursor=new Map(), ray=new T.Raycaster();
    let dragged=false;
    const distance=()=>{const [a,b]=Array.from(cursor.values());return Math.hypot(a.x-b.x,a.y-b.y)};
    canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-clamp(e.deltaY,-180,180)*.0019))};
    canvas.oncontextmenu=e=>e.preventDefault();
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);
      cursor.set(e.pointerId,{x:e.clientX,y:e.clientY});dragged=cursor.size>1;
    };
    canvas.onpointermove=e=>{
      const p=cursor.get(e.pointerId);if(!p)return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if(!dragged && Math.hypot(dx,dy)<3)return;
      dragged=true;
      const prev=cursor.size===2?distance():0;
      p.x=e.clientX;p.y=e.clientY;
      if(prev){scale(distance()/prev);return}
      if(e.buttons===2||e.shiftKey){
        follow=false;
        const s=(camera.right-camera.left)/w;
        goal.x=clamp(goal.x-s*(dx*Math.cos(yaw)+dy*Math.sin(yaw)),-27,27);
        goal.z=clamp(goal.z-s*(-dx*Math.sin(yaw)+dy*Math.cos(yaw)),-18,18);
      }else{
        autoAngle=false;goal.yaw-=dx*.006;goal.pitch=clamp(goal.pitch+dy*.006,.12,1.555);
      }
    };
    canvas.onpointercancel=e=>cursor.delete(e.pointerId);
    canvas.onpointerup=e=>{
      cursor.delete(e.pointerId);if(dragged||e.button!==0)return;
      const b=canvas.getBoundingClientRect();
      ray.setFromCamera({x:(e.clientX-b.left)*2/w-1,y:1-(e.clientY-b.top)*2/h},camera);
      for(const hit of ray.intersectObjects(detectors,true)){
        let obj=hit.object,found=null,visible=true;
        while(obj){if(!obj.visible)visible=false;if(obj.userData.target)found=obj.userData.target;obj=obj.parent}
        if(visible&&found){select(found.kind,found.i);return}
      }
    };
    function draw(state,plan,dt){
      const {t,goods}=state;
      const traced=goods[trace]||goods[0],part=plan.parts[trace]||plan.parts[0];
      for(const m of tracks.values())m.visible=false;
      function highlight(line){if(showRoute)tracks.get(line).visible=true}
      state.cars.forEach((c,i)=>{
        const model=cars[i];model.root.position.set(c.x,.077,c.z);model.root.rotation.y=c.yaw;
        model.update(c.d,c.moving,t);
        carTags[i].x=c.x;carTags[i].z=c.z;
        if(mode==='agv'?i===idx:mode==='part'?c.carry===trace:c.moving&&c.carry!==null)highlight(c.line);
      });
      state.mills.forEach((s,i)=>{
        mills[i].update(s.open,s.state==='加工',s.progress,t);
        machineTags[i].el.classList.toggle('run',s.state==='加工');
      });
      state.checks.forEach((q,i)=>gauges[i].update(q.state==='尺寸检测',q.progress,q.result,t));
      state.arms.forEach((a,i)=>{
        const [x,,z]=F.bases[i];robots[i].update(a.tip[0]-x,a.tip[1],a.tip[2]-z,a.grip);
      });
      while(parts.length<goods.length){
        const piece=slug();scene.add(piece.part);pointer(piece.part,'part',parts.length);parts.push(piece);
      }
      parts.forEach(({part:mesh,set},i)=>{
        const item=goods[i];
        mesh.visible=!!item?.position;
        if(!mesh.visible)return;
        mesh.position.set(...item.position);
        set(t>=plan.parts[i].take,item.result);
      });
      const visible=traced.position||F.docks[traced.stage===0?'raw':part.reject?'bad':'good'];
      if(follow){
        const [x,,z]=mode==='agv'?[state.cars[idx].x,0,state.cars[idx].z]:visible;
        goal.x=x;goal.z=z;
        if(mode==='part'&&autoAngle){
          const atMachine=traced.stage===2||traced.stage===3||state.t>=part.take&&state.t<part.take+4;
          goal.yaw=atMachine?F.machines[part.machine].angle+.42:traced.stage>=5?2.71:.36;
          goal.pitch=atMachine?.36:.64;
        }
      }
      focusTag.x=visible[0];focusTag.z=visible[2];focusTag.y=visible[1]+1.26;focusTag.i=part.i;
      focusTag.el.textContent=part.code+' · '+tr(traced.detail);
      const k=first?1:1-Math.exp(-dt*9);
      first=false;
      yaw+=Math.atan2(Math.sin(goal.yaw-yaw),Math.cos(goal.yaw-yaw))*k;
      pitch+=(goal.pitch-pitch)*k;
      span+=(goal.span-span)*k;zoom+=(goal.zoom-zoom)*k;
      target.lerp(point.set(goal.x,goal.y,goal.z),follow?Math.min(1,k*1.55):k);
      const wide=span>33;
      const width=Math.max(span,(span/54)*(wide?34:35)*w/h)/zoom;
      const height=width*h/w;
      Object.assign(camera,{left:-width/2,right:width/2,bottom:-height/2,top:height/2});
      camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(85).add(target);
      camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();
      ring.visible=mode!=='all'&&mode!=='top';
      ring.position.set(goal.x,.118,goal.z);
      hotspots.length=0;
      for(const l of [focusTag,...labels.slice(0,-1)]){
        const isFocus=l===focusTag;
        const chosen=l.kind===mode&&l.i===idx;
        let hide=isFocus?mode!=='part'||!traced.position:!showTags||(!chosen&&width<18);
        point.set(l.x,l.y,l.z).project(camera);
        const x=(.5+.5*point.x)*w,y=(.5-.5*point.y)*h;
        const rw=isFocus?70:w<650?23:36;
        if(x<rw||x>w-rw||y<15||y>h-14)hide=true;
        if(!hide&&!chosen&&hotspots.some(([a,b,d])=>Math.abs(a-x)<d+rw&&Math.abs(b-y)<22))hide=true;
        l.el.hidden=hide;
        if(!hide){l.el.style.transform='translate(-50%,-100%) translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
          hotspots.push([x,y,rw]);l.el.classList.toggle('chosen',chosen)}
      }
      renderer.render(scene,camera);
    }
    return {draw,focus,track,scale,translate,tags(b){showTags=b},paths(b){showRoute=b}};
  }
  window.makeWorkshop=create;
})(THREE,Kit,FactoryFlow,Equipment);
