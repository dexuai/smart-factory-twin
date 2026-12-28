// One clock, four carts. Every fifth visit swaps the waiting blank for a finished part.
// All dimensions and times are illustrative, with no device protocols or site data.
(function (global) {
  'use strict';
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = x => (x=clamp(x), x*x*(3-2*x));
  const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
  const id = (prefix,n) => prefix+'-'+String(n+1).padStart(2,'0');
  const names = ['原料库','送料','上料','加工','送检','质检','回库','已入库','隔离'];
  const inspections=[2.25,9.25];
  // West and east cells share local tooling, rotated by a quarter turn.
  const machines=[[-13,-9.8],[-6,-9.8],[1,-9.8],[20,-9.15],[20,-2.15]].map(([x,z],i)=>{
    const east=i>=3;
    const point=(u,y,v)=>east?[x-v,y,z+u]:[x+u,y,z+v];
    return {x,z,east,point,angle:east?-Math.PI/2:0};
  });
  const start=[-17.8,-.5], end=[-11,4.6], speed=3.6;
  const docks = {
    raw: [-21.35,1,-.5], good: [-11,1,8.48], bad: [-7.7,1,8.48],
    feed: [-17.8,1.017,-.5], store: [-11,1.017,4.6]
  };
  const bases = [[-19.7,0,-2],...machines.map(m=>m.point(-1.55,0,3.15)),
    ...inspections.map(x=>[x+1.55,0,6.65]),[-9.45,0,6.65]];

  // Round each corner with a quadratic arc, then sample by arc length.
  function path(v) {
    const pts=[v[0]], lengths=[0];
    for(let i=1;i<v.length-1;i++){
      const a=v[i-1], b=v[i], c=v[i+1];
      const tangent=p=>mix(b,p,.62/Math.hypot(p[0]-b[0],p[1]-b[1]));
      const l=tangent(a), r=tangent(c);
      for(let j=0;j<=10;j++){
        const u=j/10;
        pts.push(mix(mix(l,b,u),mix(b,r,u),u));
      }
    }
    pts.push(v[v.length-1]);
    for(let i=1;i<pts.length;i++)
      lengths.push(lengths[i-1]+Math.hypot(...pts[i].map((x,k)=>x-pts[i-1][k])));
    const length=lengths[lengths.length-1];
    const seconds=length/speed+.42;
    function pose(t){
      // Carts brake before reaching a dock.
      t=Math.max(0,Math.min(t,seconds));
      const d=t<.42 ? speed*t*t/.84 : t>seconds-.42 ? length-speed*(seconds-t)**2/.84 : (t-.21)*speed;
      let n=1;
      while(lengths[n]<d && n<pts.length-1)n++;
      const a=pts[n-1],b=pts[n],p=mix(a,b,(d-lengths[n-1])/(lengths[n]-lengths[n-1]));
      return {x:p[0],z:p[1],yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),d};
    }
    return {pts,seconds,length,pose};
  }
  const back=path([end,[-11,2.15],[-17.8,2.15],start]);
  const routes=Array.from({length:10},(_,j)=>{
    const cell=machines[j%5],q=inspections[j%2];
    const west=[start,[-17.8,-2.15]];
    const island=[[6.46,-2.15],[6.46,-10.85],[12.35,-10.85]];
    const south=[[12.35,2.15],[q,2.15],[q,4.6]];
    const junction=cell.east?[12.35,cell.z]:[cell.x,-2.15];
    const dock=cell.east?[14.8,cell.z]:[cell.x,-4.6];
    const a=path([...west,...(cell.east?island:[]),junction,dock]);
    const b=path([dock,junction,...(cell.east?[]:island),...south]);
    const c=path([[q,4.6],[q,2.15],[-11,2.15],end]);
    const cnc=4+a.seconds, qc=cnc+12+b.seconds, store=qc+12+c.seconds;
    return {a,b,c,back,cnc,qc,store,seconds:store+4+back.seconds,cell,q};
  });
  const period=routes[0].seconds, gap=period/4;
  const route=i=>routes[(i%10+10)%10];
  function cart(j,age,count){
    const r=route(j), has=j>=0&&j<count, pickup=j>=5&&j<count+5;
    let line,local,status,n=null,reverse=false;
    if(age<4){
      line=r.a;local=0;status=has?'原料出库':'待命';
    }else if(age<r.cnc){
      line=r.a;local=age-4;status=has?'前往 '+id('CNC',j%5):'空车接料';
      if(has)n=j;
    }else if(age<r.cnc+12){
      line=r.a;local=r.a.seconds;status=has||pickup?'机旁交接':'空车等待';
    }else if(age<r.qc){
      line=r.b;local=age-r.cnc-12;reverse=local<1.02;
      status=pickup?'前往 '+id('QC',j%2):'空车回程';if(pickup)n=j-5;
    }else if(age<r.qc+12){
      line=r.b;local=line.seconds;status=pickup?'检验交接':'空车等待';
    }else if(age<r.store){
      line=r.c;local=age-r.qc-12;reverse=local<1.02;
      status=pickup?'运回仓库':'空车回程';if(pickup)n=j-5;
    }else if(age<r.store+4){
      line=r.c;local=line.seconds;status=pickup?'入库交接':'待命';
    }else{
      line=back;local=age-r.store-4;reverse=local<1.02;status='返回原料库';
    }
    const p=line.pose(local);
    // Preserve vehicle orientation when reversing out of a loading bay.
    if(reverse) p.yaw=line===r.b&&r.cell.east ? -p.yaw : Math.atan2(Math.sin(p.yaw),-Math.cos(p.yaw));
    return {...p,line,local,status,job:j,carry:n,moving:local>0&&local<line.seconds};
  }

  function plan(count=18, failureEvery=7) {
    if(!Number.isInteger(count)||count<1||count>60||!Number.isInteger(failureEvery)||failureEvery<0)throw Error('Invalid teaching batch');
    const parts=Array.from({length:count},(_,i)=>{
      const from=route(i),to=route(i+5),start=i*gap, delivery=(i+5)*gap;
      const load=start+from.cnc, take=delivery+to.cnc+4;
      const qc=delivery+to.qc, home=delivery+to.store;
      const cell=from.cell,q=to.q;
      const reject=!!failureEvery&&((i+1)%failureEvery===0);
      return {i,code:id('P',i),machine:i%5,qc:(i+5)%2,first:i%4,last:(i+5)%4,reject,
        start,load,cut:load+12,take,qtime:qc,home,finish:home+4,
        machineDock:cell.point(0,1.017,5.2),shelf:cell.point(-2.38,1.03,4.18),bed:cell.point(0,1.28,1.32),
        qcDock:[q,1.017,4.6],gauge:[q,1.28,8.48],
        marks:[start,start+4,load,load+8,load+12,take,qc,qc+4,qc+8,home,home+4]};
    });
    const duration=parts[count-1].finish;
    const warm=count>=11?10*gap-1:parts[0].cut;
    function at(sec){
      const t=Math.min(duration,Math.max(0,sec));
      const cars=Array.from({length:4},(_,k)=>{
        const pass=Math.floor((t-k*gap)/period);
        const job=k+4*pass;
        const car=cart(job,t-job*gap,count);
        if(job>=count+5||job<0)car.status='空车循环';
        if(t===duration){car.moving=false;car.status='已停止'}
        return car;
      });
      const arms=bases.map(([x,,z],i)=>({tip:i===4||i===5?[x-.38,2.48,z+1]:[x+(i>=6&&i<=7?-1:1),2.48,z+(i>5?-1:1)*.38],grip:0,part:null}));
      const mills=machines.map(()=>({state:'待机',progress:0,open:0,rpm:0,n:null}));
      const checks=inspections.map(()=>({state:'待机',progress:0,result:null,n:null}));
      const totals=names.map(()=>0);
      function transfer(i,n,begin,a,b){
        const arm=arms[i],f=clamp((t-begin)/4);
        // Enter the open machine horizontally rather than through its roof.
        const isBed=pos=>pos===parts[n].bed;
        const high=pos=>isBed(pos)?machines[parts[n].machine].point(0,2.07,2.66):[pos[0],2.54,pos[2]];
        const low=([x,y,z])=>[x,y+.38,z];
        function approach(pos,k){
          if(!isBed(pos))return mix(high(pos),low(pos),ease(k));
          const safe=[pos[0],2.07,pos[2]];
          return k<.68 ? mix(high(pos),safe,ease(k/.68)) : mix(safe,low(pos),ease((k-.68)/.32));
        }
        const home=arm.tip;
        // Sweep around the pedestal instead of moving straight through its axis.
        function sweep(a,b,u){
          const [cx,,cz]=bases[i];
          const angle=([x,,z])=>Math.atan2(z-cz,x-cx);
          const radius=([x,,z])=>Math.hypot(x-cx,z-cz);
          const start=angle(a), delta=angle(b)-start;
          const rot=start+Math.atan2(Math.sin(delta),Math.cos(delta))*u;
          const r=radius(a)+(radius(b)-radius(a))*u;
          return [cx+r*Math.cos(rot),a[1]+(b[1]-a[1])*u,cz+r*Math.sin(rot)];
        }
        let tip;
        if(f<.13)tip=sweep(home,high(a),ease(f/.13));
        else if(f<.24)tip=approach(a,(f-.13)/.11);
        else if(f<.29)tip=low(a);
        else if(f<.41)tip=approach(a,(.41-f)/.12);
        else if(f<.59)tip=sweep(high(a),high(b),ease((f-.41)/.18));
        else if(f<.71)tip=approach(b,(f-.59)/.12);
        else if(f<.76)tip=low(b);
        else if(f<.87)tip=approach(b,(.87-f)/.11);
        else tip=sweep(high(b),home,ease((f-.87)/.13));
        arm.tip=tip; arm.grip=ease((f-.24)/.05)*(1-ease((f-.71)/.05));arm.part=n;
        return f<.29?a:f>=.71?b:[tip[0],tip[1]-.38,tip[2]];
      }
      const goods=parts.map(p=>{
        const {i,start,load,cut,take,qtime,home,finish,first,last,machine:mi,qc:qi}=p;
        const mill=mills[mi],check=checks[qi];
        let stage=0,position=null,detail='等待出库',result=null;
        const carried=k=>[cars[k].x,1.017,cars[k].z];
        if(t<start){
          if(start-t<gap-4)position=mix([-21.35,1,1.34],docks.raw,ease((t-start+gap-4)/2.8));
        }else if(t<start+4){
          position=transfer(0,i,start,docks.raw,docks.feed);detail='原料出库';
        }else if(t<load){
          position=carried(first);stage=1;detail=id('AGV',first)+' 送料';
        }else if(t<cut){
          stage=2;
          const a=t-load;
          if(a<4){position=transfer(mi+1,i,load,p.machineDock,p.shelf);detail='毛坯暂存'}
          else if(a<8){position=p.shelf;detail='等待装夹'}
          else{position=transfer(mi+1,i,load+8,p.shelf,p.bed);detail='机械臂装夹'}
          if(a>=8 || mill.n===null)Object.assign(mill,{state:a>=8?'上料':'备料',open:(i>=5?1:ease((a-7)/1.2))*(1-ease((a-11.48)/.52)),n:i});
        }else if(t<take){
          stage=3;position=p.bed;detail=id('CNC',mi)+' 加工';
          const progress=(t-cut)/(take-cut);
          Object.assign(mill,{n:i,state:'加工',progress,rpm:Math.round(2800*Math.min(1,(t-cut)/1.6,(take-t)/1.6))});
        }else if(t<take+4){
          position=transfer(mi+1,i,take,p.bed,p.machineDock);stage=4;detail='机械臂下料';
          Object.assign(mill,{n:i,state:'下料',progress:1,open:ease((t-take)/.51)*(i+5<count?1:1-ease((t-take-3)/1))});
        }else if(t<qtime){
          stage=4;position=carried(last);detail=id('AGV',last)+' 送检';
        }else if(t<qtime+12){
          stage=5;
          const a=t-qtime;
          check.n=i;check.progress=clamp((a-4)/4);
          if(a<4){position=transfer(6+qi,i,qtime,p.qcDock,p.gauge);detail='送入检测台'}
          else if(a<8){position=p.gauge;detail='尺寸检测'}
          else{result=p.reject?'reject':'pass';check.result=result;position=transfer(6+qi,i,qtime+8,p.gauge,p.qcDock);detail='检测下料'}
          check.state=detail;
        }else{
          result=p.reject?'reject':'pass';
          const dest=p.reject?docks.bad:docks.good;
          if(t<home){stage=6;position=carried(last);detail='检测后回库'}
          else if(t<finish){stage=6;position=transfer(8,i,home,docks.store,dest);detail='回库卸料'}
          else{
            stage=p.reject?8:7;detail=p.reject?'不良隔离':'成品入库';
            if(t<finish+3)position=mix(dest,[dest[0],1,9.94],ease((t-finish)/3));
          }
        }
        // Ownership changes where the fingers close or release at the deck.
        if(t>=start+2.84&&t<load+1.16)cars[first].carry=i;
        if((t>=take+2.84&&t<qtime+1.16)||(t>=qtime+10.84&&t<home+1.16))cars[last].carry=i;
        totals[stage]++;
        return {stage,position,detail,result};
      });
      return {t,cars,mills,checks,arms,goods,totals};
    }
    return {parts,at,duration,warm};
  }
  const api={plan,machines,inspections,bases,routes,docks,gap,period,id,names};
  global.FactoryFlow=api;
  if(typeof module==='object')module.exports=api;
})(globalThis);
