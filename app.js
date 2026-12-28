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
  // Translate presentation only. Simulation states and replay times stay unchanged.
  const preference='sft.language';
  const known=value=>value==='zh'||value==='en';
  const browserLanguage=()=>/^zh(?:[-_]|$)/i.test(navigator.languages?.[0]||navigator.language||'en')?'zh':'en';
  let manual=null;
  try{const saved=localStorage.getItem(preference);if(known(saved))manual=saved}catch{}
  let english=(manual||browserLanguage())==='en';
  const en={
    'GitHub 开源仓库，查看并下载源码（在新标签页打开）':'GitHub source repository (opens in a new tab)',
    '在 GitHub 查看并下载源码':'View and download the source on GitHub',
    '五台数控机床、AGV、机械臂与质检线的可旋转三维场景':'Interactive 3D factory with five CNCs, AGVs, robotic arms and inspection stations',
    '场景视角':'Camera views','显示或隐藏设备编号':'Show or hide equipment labels','显示或隐藏运输路线':'Show or hide AGV routes',
    '展开场景':'Expand view','还原场景':'Restore view','放大':'Zoom in','缩小':'Zoom out','回到全厂':'Return to factory view',
    '仿真控制':'Playback controls','仿真进度':'Simulation time','整单在制分布':'Parts by stage',
    '场景未启动':'3D unavailable','仿真运行中':'Running','已暂停':'Paused','工单完成':'Order complete',
    '暂停':'Pause','播放':'Play','重播':'Replay','跟拍一件':'Follow part','返回全厂':'Factory view',
    '加工中心':'CNC machines','AGV 调度':'AGV fleet','质量检测':'Quality control','机械臂':'Robotic arms',
    '作业中':'active','运行中':'active','检测中':'inspecting','取放中':'handling',
    '原料库':'Materials','成品库':'Finished goods','合格':'Passed','隔离':'Quarantine',
    '加工':'Machining','上料':'Loading','下料':'Unloading','备料':'Preparing','待机':'Idle',
    '待命':'Standby','夹持':'Gripping','取放':'Handling','空载':'Empty',
    '原料出库':'Material pickup','毛坯运输':'Blank transport','暂存毛坯':'Stage blank',
    '机械臂上料':'Robot loading','CNC 加工':'CNC machining','机械臂下料':'Robot unloading',
    '送入检测台':'Load QC station','尺寸检测':'Dimensional check','取回工件':'Retrieve part',
    '回库卸料':'Unload at storage','隔离入库':'Quarantine','成品入库':'Finished goods storage',
    '不良隔离':'Quarantined','空车接料':'To pickup','机旁交接':'CNC handoff',
    '空车等待':'Waiting','空车回程':'Returning empty','检验交接':'QC handoff',
    '运回仓库':'To storage','入库交接':'Storage handoff','返回原料库':'To materials',
    '空车循环':'Empty run','已停止':'Stopped','等待出库':'Awaiting pickup',
    '毛坯暂存':'Staging blank','等待装夹':'Awaiting loading','机械臂装夹':'Robot loading',
    '检测下料':'Unloading from QC','检测后回库':'Returning to storage','送料':'Delivering blank','送检':'To QC'
  };
  function tr(text){
    if(!english)return text;
    if(text.startsWith('前往 '))return 'To '+text.slice(3);
    const device=/^((?:AGV|CNC)-\d+) (.+)$/.exec(text);
    if(device)return device[1]+' · '+tr(device[2]);
    return en[text]??text;
  }
  // Preserve controls, icons and links nested inside translated elements.
  const copy=many('[data-en]').map(el=>[el.firstChild,el.firstChild.data,el.dataset.en]);
  const attributes=many('[title],[aria-label]').flatMap(el=>
    ['title','aria-label'].filter(key=>el.hasAttribute(key)).map(key=>[el,key,el.getAttribute(key)]));
  const groups=[['cnc','加工中心',5,'作业中'],['agv','AGV 调度',4,'运行中'],['qc','质量检测',2,'检测中'],['arm','机械臂',9,'取放中']];
  const ledger=['Stock','Transit','Loading','Cutting','To QC','QC','Return','Stored','Isolated'];
  function expandLabel(){
    const label=tr(document.body.classList.contains('expanded')?'还原场景':'展开场景');
    $('expand').setAttribute('aria-label',label);$('expand').title=label;
  }
  function translatePage(){
    document.documentElement.lang=english?'en':'zh-CN';
    for(const [node,zh,eng] of copy)node.data=english?eng:zh;
    for(const [el,key,text] of attributes)el.setAttribute(key,tr(text));
    const btn=$('language'),label=btn.querySelector('span');
    label.textContent=english?'中文':'English';label.lang=english?'zh-CN':'en';
    btn.title=english?'Switch to Chinese':'切换到英文';
    btn.setAttribute('aria-label',english?'中文 · Switch to Chinese':'English · 切换到英文');
    $('follow').lastChild.textContent=tr(kind==='part'?'返回全厂':'跟拍一件');
    $('status').textContent=tr($('error').hidden?'仿真运行中':'场景未启动');
    expandLabel();
    if(!view)return;
    view.translate();
    $('of').textContent='/ '+plan.parts.length+(english?(plan.parts.length===1?' part':' parts'):' 件');
    many('.bucket').forEach((el,i)=>el.firstChild.data=english?ledger[i]:F.names[i]);
    many('.section-title').forEach((el,i)=>el.firstChild.data=tr(groups[i][1]));
    buildSteps();
    $('log').replaceChildren();delete $('log').dataset.id;
    $('partNow').replaceChildren();
    paint(plan.at(time));lastPaint=-1;wake();
  }
  function updateLanguage(){
    const next=(manual||browserLanguage())==='en';
    if(english!==next){english=next;translatePage()}
  }
  $('language').onclick=()=>{
    manual=english?'zh':'en';
    try{localStorage.setItem(preference,manual)}catch{}
    updateLanguage();
  };
  window.addEventListener('languagechange',updateLanguage);
  window.addEventListener('storage',e=>{
    if(e.key!==preference&&e.key!==null)return;
    manual=known(e.newValue)?e.newValue:null;
    updateLanguage();
  });

  function setup(){
    $('seek').max=plan.duration;
    $('batch').textContent='WO-'+String(batch).padStart(3,'0');
    $('part').innerHTML=plan.parts.map(p=>'<option value="'+p.i+'">'+p.code+'</option>').join('');
    events=plan.parts.flatMap(p=>p.marks.map((t,k)=>({i:p.i,k,t}))).sort((a,b)=>b.t-a.t);
    $('ledger').innerHTML=F.names.map((n,i)=>'<div class="bucket">'+(english?ledger[i]:n)+'<b id="v'+i+'">0</b></div>').join('');
    $('devices').innerHTML=groups.map(([key,label,count])=>
      '<div class="device-group"><div class="section-title">'+tr(label)+'<small id="count-'+key+'"></small></div>'+
      Array.from({length:count},(_,i)=>'<button class="device" data-type="'+key+'" data-index="'+i+'"><span class="indicator">'+F.id(key==='arm'?'ROB':key.toUpperCase(),i)+'</span>'+
        (key==='cnc'?'<span class="mini"><i></i></span>':'')+'<span></span></button>').join('')+'</div>').join('');
    for(const b of many('.device'))b.onclick=()=>focus(b.dataset.type,Number(b.dataset.index));
    partIndex=0;translatePage();
  }
  function buildSteps(){
    const p=plan.parts[partIndex];
    $('part').value=p.i;
    $('steps').innerHTML=p.marks.map((t,k)=>'<button class="step"><small>'+clock(t)+'</small>'+
      tr(k===10?(p.reject?'隔离入库':'成品入库'):marks[k])+'</button>').join('');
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
    $('follow').lastChild.textContent=tr(type==='part'?'返回全厂':'跟拍一件');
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
      return [F.id('CNC',i),tr(c.state)+(c.state==='加工'?' '+Math.floor(100*c.progress)+'%':''),withPart(c.n)+tr(c.state)+' · '+c.rpm+' rpm',c.n!==null];
    }
    if(key==='qc'){
      const q=s.checks[i],status=tr(q.result?(q.result==='pass'?'合格':'隔离'):q.state);
      return [F.id('QC',i),status,withPart(q.n)+status,q.n!==null];
    }
    if(key==='agv'){
      const c=s.cars[i];
      return [F.id('AGV',i),tr(c.status),(c.carry===null?tr('空载')+' · ':withPart(c.carry))+tr(c.status),c.moving||c.carry!==null];
    }
    if(key==='arm'){
      const a=s.arms[i],status=tr(a.part===null?'待命':a.grip>.5?'夹持':'取放');
      return [F.id('ROB',i),status,withPart(a.part)+status,a.part!==null];
    }
    if(key==='part')return [plan.parts[i].code,'',tr(s.goods[i].detail)];
    if(key==='raw')return [tr('原料库'),'',english?'Awaiting pickup · '+s.totals[0]:'待出库及交接 '+s.totals[0]+' 件'];
    if(key==='store')return [tr('成品库'),'',(english?'Stored ':'入库 ')+s.totals[7]+(english?' · Isolated ':' · 隔离 ')+s.totals[8]];
    return ['', '', ''];
  }
  function paint(s){
    const complete=time>=plan.duration;
    const status=complete?'工单完成':playing?'仿真运行中':'已暂停';
    setText($('status'),tr(status));$('status').classList.toggle('stopped',!playing);
    const label=tr(complete?'重播':playing?'暂停':'播放');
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
    $('quality').innerHTML=english?
      '<span>Completed</span><span>Stored '+s.totals[7]+' · Isolated '+s.totals[8]+'</span>':
      '<span>已结算</span><span>合格入库 '+s.totals[7]+'　隔离 '+s.totals[8]+'</span>';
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
      for(const [key,,total,action] of groups)setText($('count-'+key),num[key]+' / '+total+' '+tr(action));
    }
    if(tab==='parts'){
      const p=plan.parts[partIndex],v=s.goods[partIndex];
      $('partNow').innerHTML='<strong>'+tr(v.detail)+'</strong><br>'+F.id('AGV',p.first)+' → '+F.id('CNC',p.machine)+' → '+F.id('AGV',p.last)+' → '+F.id('QC',p.qc);
      const current=p.marks.filter(t=>t<=time).length-1;
      many('#steps .step').forEach((b,k)=>{b.classList.toggle('active',k===current);b.classList.toggle('past',k<current)});
    }
    if(tab==='log'){
      const list=events.filter(e=>e.t<=time);
      if($('log').dataset.id!==batch+'-'+list.length){
        $('log').dataset.id=batch+'-'+list.length;
        $('log').innerHTML=list.map(e=>'<button class="step"><small>'+clock(e.t)+'</small>'+plan.parts[e.i].code+' · '+tr(e.k===10?(plan.parts[e.i].reject?'不良隔离':'成品入库'):marks[e.k])+'</button>').join('');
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
  $('contact').onclick=()=>modal('inquiry');
  many('dialog').forEach(d=>{
    d.onclose=()=>{playing=beforeModal&&time<plan.duration;lastPaint=-1};
    d.querySelector('[data-close]').onclick=()=>d.close();
  });
  translatePage();
  try{view=window.makeWorkshop($('webgl'),$('labels'),focus,tr)}
  catch(err){$('error').hidden=false;$('status').textContent=tr('场景未启动');console.error(err);return}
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
    document.body.classList.toggle('expanded');expandLabel();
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
  $('start').onclick=()=>{
    if(!$('qty').reportValidity())return;
    plan=F.plan(Number($('qty').value),Number($('qualityMode').value));batch++;
    $('newOrder').close();beforeModal=true;restart();setup();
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
