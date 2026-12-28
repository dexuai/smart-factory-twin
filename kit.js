// Geometry helpers shared by procedural models. Merge paint into vertex colors
// so a railing with a hundred bars costs the same draw call as a solid panel.
(function(T){
  'use strict';
  const cube=new T.BoxGeometry(), cylinders=new Map(), colors=new Map();
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.08});
  const up=new T.Vector3(0,1,0);
  function mat(c){
    if (c && c.isMaterial) return c;
    if(!colors.has(c))colors.set(c,new T.MeshStandardMaterial({color:c,roughness:.74,metalness:.08}));
    return colors.get(c);
  }
  function attach(p,m,x,y,z){
    m.position.set(x,y,z);
    if(p)p.add(m);
    return m;
  }
  function group(p,x=0,y=0,z=0){return attach(p,new T.Group(),x,y,z)}
  function solid(p,geo,c,x,y,z,w,h,d){
    const m=attach(p,new T.Mesh(geo,mat(c)),x,y,z);
    m.userData.flat=!c?.isMaterial;
    m.castShadow=h>.045 && w<32 && d<25;
    m.receiveShadow=true;
    m.scale.set(w,h,d);
    return m;
  }
  const box=(p,x,y,z,w,h,d,c)=>solid(p,cube,c,x,y,z,w,h,d);
  function cyl(p,x,y,z,r,h,c,s=24){
    if(!cylinders.has(s))cylinders.set(s,new T.CylinderGeometry(1,1,1,s));
    return solid(p,cylinders.get(s),c,x,y,z,r,h,r);
  }
  function beam(p,x,y,z,a,b,d,r,c){
    const v=new T.Vector3(a-x,b-y,d-z);
    const m=cyl(p,(x+a)/2,(y+b)/2,(z+d)/2,r,v.length(),c,8);
    m.quaternion.setFromUnitVectors(up,v.normalize());
    return m;
  }
  function label(p,text,x,y,z,w,h,c='#142b32',bg=null){
    const canvas=document.createElement('canvas');
    canvas.width=Math.min(1024,Math.max(120,Math.round(96*w/h)));canvas.height=96;
    const ctx=canvas.getContext('2d');
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,96)}
    ctx.fillStyle=c;ctx.font='bold 70px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,canvas.width/2,50,canvas.width*.92);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
    return attach(p,m,x,y,z);
  }
  function batch(parent){
    const parts=[];
    parent.updateWorldMatrix(true,true);
    const inverse=parent.matrixWorld.clone().invert();
    parent.traverse(m=>{if(m.userData.flat&&m.isMesh&&m.visible)parts.push(m)});
    if(!parts.length)return parent;
    const pos=[],norm=[],color=[],index=[];
    const v=new T.Vector3(),M=new T.Matrix4(),N=new T.Matrix3();
    for(const m of parts){
      const g=m.geometry, a=g.attributes.position,n=g.attributes.normal,c=m.material.color;
      M.multiplyMatrices(inverse,m.matrixWorld);N.getNormalMatrix(M);
      const offset=pos.length/3;
      for(let k=0;k<a.count;k++){
        v.fromBufferAttribute(a,k).applyMatrix4(M);pos.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,k).applyNormalMatrix(N);norm.push(v.x,v.y,v.z);
        color.push(c.r,c.g,c.b);
      }
      for(let j=0;j<(g.index?g.index.count:a.count);j++)index.push(offset+(g.index?g.index.getX(j):j));
      m.removeFromParent();
    }
    const geo=new T.BufferGeometry();
    for(const [key,data] of Object.entries({position:pos,normal:norm,color}))
      geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
    geo.setIndex(index);
    const mesh=new T.Mesh(geo,paint);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return parent;
  }
  window.Kit={group,box,cyl,beam,label,mat,batch};
})(THREE);
