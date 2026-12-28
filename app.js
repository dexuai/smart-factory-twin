(function(F){
  'use strict';
  const $=id=>document.getElementById(id);
  const many=s=>Array.from(document.querySelectorAll(s));
  const pad=n=>String(n).padStart(2,'0');
  const clock=n=>pad(Math.floor(n/60))+':'+pad(Math.floor(n%60));
  let plan=F.plan(),time=plan.warm,playing=true,rate=2,batch=1;
  let wakeUntil=0;
  let tab='summary',kind='all',chosen=0,partIndex=0,lastPaint=-1,events=[];
  let view, beforeModal=true;
  const marks=['原料出库','毛坯运输','暂存毛坯','机械臂上料','CNC 加工','机械臂下料','送入检测台','尺寸检测','取回工件','回库卸料','入库'];
  function setText(el,text){if(el.textContent!==String(text))el.textContent=text}
  function setup(){
    $('seek').max=plan.duration;
    $('batch').textContent='WO-'+String(batch).padStart(3,'0');
    $('of').textContent='/ '+plan.parts.length+' 件';
    $('part').innerHTML=plan.parts.map(p=>'<option value="'+p.i+'">'+p.code+'</option>').join('');
    events=plan.parts.flatMap(p=>p.marks.map((t,k)=>({i:p.i,k,t,desc:p.code+' · '+(k===10?(p.reject?'不良隔离':'成品入库'):marks[k])}))).sort((a,b)=>b.t-a.t);
    $('ledger').innerHTML=F.names.map((n,i)=>'<div class="bucket">'+n+'<b id="v'+i+'">0</b></div>').join('');
    const defs=[['cnc','加工中心',5],['agv','AGV 调度',4],['qc','质量检测',2],['arm','机械臂',9]];
    $('devices').innerHTML=defs.map(([key,label,count])=>
      '<div class="device-group"><div class="section-title">'+label+'<small id="count-'+key+'"></small></div>'+
      Array.from({length:count},(_,i)=>'<button class="device" data-type="'+key+'" data-index="'+i+'"><span class="indicator">'+F.id(key==='arm'?'ROB':key.toUpperCase(),i)+'</span>'+
        (key==='cnc'?'<span class="mini"><i></i></span>':'')+'<span></span></button>').join('')+'</div>').join('');
    for(const b of many('.device'))b.onclick=()=>focus(b.dataset.type,Number(b.dataset.index));
    partIndex=0;buildSteps();
  }
  function buildSteps(){
    const p=plan.parts[partIndex];
    $('part').value=p.i;
    $('steps').innerHTML=p.marks.map((t,k)=>'<button class="step"><small>'+clock(t)+'</small>'+
      (k===10?(p.reject?'隔离入库':'成品入库'):marks[k])+'</button>').join('');
    many('#steps button').forEach((b,i)=>b.onclick=()=>visit(p.i,i));
  }
  function visit(i,k){
    const p=plan.parts[i];
    const offsets=[1.92,.7,1.95,1.95,4,1.94,2,2,2,1.96,0];
    time=Math.min(plan.duration,p.marks[k]+offsets[k]);playing=false;
    focus('part',i);panel('parts');
  }
  function panel(key){
    tab=key;
    for(const b of many('[data-tab]')){
      b.classList.toggle('active',b.dataset.tab===key);$(b.dataset.tab).hidden=b.dataset.tab!==key;
    }
    lastPaint=-1;
  }
  function focus(type,i=0){
    kind=type;chosen=i;
    if(type==='part'){
      partIndex=i;buildSteps();view.track(i);panel('parts');
    }else{
      view.focus(kind,i);
      if(!['all','top'].includes(kind))panel('summary');
    }
    many('[data-camera]').forEach(b=>b.classList.toggle('active',b.dataset.camera===kind));
    $('follow').lastChild.textContent=type==='part'?'返回全厂':'跟拍一件';
    lastPaint=-1;
  }
  function play(){
    if(time>=plan.duration)time=0;
    playing=!playing;lastPaint=-1;
  }
  function withPart(i){return i===null?'':plan.parts[i].code+' · '}
  function info(s,key,i){
    if(key==='cnc'){
      const c=s.mills[i];
      return [F.id('CNC',i),c.state+(c.state==='加工'?' '+Math.floor(100*c.progress)+'%':''),withPart(c.n)+c.state+' · '+c.rpm+' rpm',c.n!==null];
    }
    if(key==='qc'){
      const q=s.checks[i],status=q.result?(q.result==='pass'?'合格':'隔离'):q.state;
      return [F.id('QC',i),status,withPart(q.n)+status,q.n!==null];
    }
    if(key==='agv'){
      const c=s.cars[i];
      return [F.id('AGV',i),c.status,(c.carry===null?'空载 · ':withPart(c.carry))+c.status,c.moving||c.carry!==null];
    }
    if(key==='arm'){
      const a=s.arms[i],status=a.part===null?'待命':a.grip>.5?'夹持':'取放';
      return [F.id('ROB',i),status,withPart(a.part)+status,a.part!==null];
    }
    if(key==='part')return [plan.parts[i].code,'',s.goods[i].detail];
    if(key==='raw')return ['原料库','','待出库及交接 '+s.totals[0]+' 件'];
    if(key==='store')return ['成品库','','入库 '+s.totals[7]+' · 隔离 '+s.totals[8]];
    return ['', '', ''];
  }
  function paint(s){
    const complete=time>=plan.duration;
    const status=complete?'工单完成':playing?'仿真运行中':'已暂停';
    setText($('status'),status);$('status').classList.toggle('stopped',!playing);
    const label=complete?'重播':playing?'暂停':'播放';
    if($('play').dataset.text!==label){
      $('play').dataset.text=label;$('play').setAttribute('aria-label',label);
      $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M6 3v18l15-9z')+'"/></svg>';
    }
    $('seek').value=time;
    $('time').innerHTML=clock(time)+' <span>/ '+clock(plan.duration)+'</span>';
    s.totals.forEach((n,i)=>setText($('v'+i),n));
    const count=s.totals[7]+s.totals[8],pct=Math.floor(count/plan.parts.length*100);
    setText($('done'),count);setText($('pct'),pct+'%');
    $('progress').style.width=pct+'%';
    $('quality').innerHTML='<span>已结算</span><span>合格入库 '+s.totals[7]+'　隔离 '+s.totals[8]+'</span>';
    if(tab==='summary'){
      const num={cnc:0,agv:0,qc:0,arm:0};
      for(const b of many('.device')){
        const k=b.dataset.type,i=Number(b.dataset.index),[,text,,active]=info(s,k,i);
        b.classList.toggle('selected',k===kind&&i===chosen);
        b.firstElementChild.classList.toggle('idle',!active);
        if(k==='cnc')b.querySelector('i').style.width=(s.mills[i].progress*100)+'%';
        if(active)num[k]++;
        setText(b.lastElementChild,text);
      }
      setText($('count-cnc'),num.cnc+' / 5 作业中');
      setText($('count-agv'),num.agv+' / 4 运行中');
      setText($('count-qc'),num.qc+' / 2 检测中');
      setText($('count-arm'),num.arm+' / 9 取放中');
    }
    if(tab==='parts'){
      const p=plan.parts[partIndex],v=s.goods[partIndex];
      $('partNow').innerHTML='<strong>'+v.detail+'</strong><br>'+F.id('AGV',p.first)+' → '+F.id('CNC',p.machine)+' → '+F.id('AGV',p.last)+' → '+F.id('QC',p.qc);
      const current=p.marks.filter(t=>t<=time).length-1;
      many('#steps .step').forEach((b,k)=>{b.classList.toggle('active',k===current);b.classList.toggle('past',k<current)});
    }
    if(tab==='log'){
      const list=events.filter(e=>e.t<=time);
      if($('log').dataset.id!==batch+'-'+list.length){
        $('log').dataset.id=batch+'-'+list.length;
        $('log').innerHTML=list.map(e=>'<button class="step"><small>'+clock(e.t)+'</small>'+e.desc+'</button>').join('');
        many('#log .step').forEach((b,i)=>b.onclick=()=>visit(list[i].i,list[i].k));
      }
    }
    $('focusInfo').hidden=['all','top'].includes(kind);
    if(!$('focusInfo').hidden){
      const [name,,detail]=info(s,kind,chosen);
      $('focusInfo').innerHTML='<b>'+name+'</b>'+detail;
    }
  }
  function restart(){
    time=0;playing=true;focus('all');panel('summary');
  }
  function follow(){
    time=plan.parts[partIndex].start;playing=true;focus('part',partIndex);
  }
  function modal(id){
    beforeModal=playing;playing=false;$(id).showModal();lastPaint=-1;
  }
  try{view=window.makeWorkshop($('webgl'),$('labels'),focus)}
  catch(err){$('error').hidden=false;$('status').textContent='场景未启动';console.error(err);return}
  setup();
  many('[data-camera]').forEach(b=>b.onclick=()=>focus(b.dataset.camera));
  many('[data-tab]').forEach(b=>b.onclick=()=>panel(b.dataset.tab));
  $('home').onclick=()=>focus('all');
  $('follow').onclick=()=>kind==='part'?focus('all'):follow();
  $('track').onclick=follow;
  $('part').onchange=()=>focus('part',Number($('part').value));
  $('in').onclick=()=>view.scale(1.34);$('out').onclick=()=>view.scale(1/1.34);
  for(const name of ['tags','routes'])$(name).onclick=()=>{
    const b=$(name),on=b.getAttribute('aria-pressed')!=='true';
    b.setAttribute('aria-pressed',on);view[name==='tags'?'tags':'paths'](on);
  };
  $('expand').onclick=()=>{
    const full=document.body.classList.toggle('expanded');
    $('expand').setAttribute('aria-label',full?'还原场景':'展开场景');$('expand').title=$('expand').getAttribute('aria-label');
  };
  $('play').onclick=play;
  $('seek').oninput=e=>{
    // A range input can round its own maximum down when serialized to text.
    const value=Number(e.target.value);
    time=plan.duration-value<1e-7?plan.duration:value;
    playing=false;lastPaint=-1;
  };
  $('restart').onclick=restart;
  many('#rates button').forEach(b=>b.onclick=()=>{
    rate=parseFloat(b.textContent);
    many('#rates button').forEach(v=>v.classList.toggle('active',b===v));
  });
  $('help').onclick=()=>modal('guide');
  $('order').onclick=()=>modal('newOrder');
  many('dialog').forEach(d=>{
    d.onclose=()=>{playing=beforeModal&&time<plan.duration;lastPaint=-1};
    d.querySelector('[data-close]').onclick=()=>d.close();
  });
  $('start').onclick=()=>{
    if(!$('qty').reportValidity())return;
    plan=F.plan(Number($('qty').value),Number($('qualityMode').value));batch++;
    $('newOrder').close();beforeModal=true;setup();restart();
  };
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){if(document.body.classList.contains('expanded'))$('expand').click();focus('all')}
    if(e.code==='Space'&&!['INPUT','BUTTON','SELECT'].includes(e.target.tagName)){e.preventDefault();play()}
  });
  // Stop redrawing the 3D scene after a paused camera has settled.
  function wake(){wakeUntil=performance.now()+1500}
  for(const event of ['wheel','pointerdown','pointerup','pointermove','keydown','click','change','resize','input'])
    window.addEventListener(event,wake,{passive:true});
  let last=0;
  function frame(now){
    if(!playing&&lastPaint!==-1&&now>wakeUntil){
      last=now;requestAnimationFrame(frame);return;
    }
    const dt=last?Math.min(.16,(now-last)/1000):.016;
    last=now;
    if(playing)time=Math.min(plan.duration,time+dt*rate);
    if(time>=plan.duration&&playing){playing=false;lastPaint=-1;wake()}
    const snap=plan.at(time);
    if(now-lastPaint>=90||lastPaint===-1){
      paint(snap);lastPaint=now;
    }
    view.draw(snap,plan,dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})(FactoryFlow);
