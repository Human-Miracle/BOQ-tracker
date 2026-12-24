// The 3D model. Every stage owns some parts of each block:
// see-through = not started, blue = in progress, solid = finished.
const Scene=(()=>{
  let T,ren,scene,cam,host,canvas,parts=[],opt={focus:null,shift:[0,0],zoom:1},hover=null,states={},shown=['A','B'],yaw=.62,yawTo=.62,ex=0,exTo=0,rise=0,raf=0,ro,tip,last=0;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const SOLID={s1:0x8d8f86,s2:0xa9aba4,s3:0xd8d9d3,s4:0xf4f3ee,s5:0x24262a,s6:0x4d5358,s7:0x1b1d21,s8:0xffffff,s9:0xe0482b},BLUE=0x1f3dff,INK=0x111111;
  const LIFT={s1:-5,s2:-2.5,s3:0,s4:0,s5:9,s6:0,s7:0,s8:0,s9:0},PUSH={s4:5,s7:9,s8:13,s9:17};
  const spec=(b)=>{ // lists of boxes [x,y,z,w,h,d], centre based
    const bays=b==='A'?3:4,fl=b==='A'?2:3,bw=5.2,W=bays*bw,Dp=9,H=3.1,x0=-W/2,P=Object.fromEntries(Object.keys(SOLID).map(k=>[k,[]])),base=.7;
    P.s1.push([1.2,-.15,1,W+8,.3,Dp+8]);for(const i of [-1,1])for(const j of [-1,1])P.s1.push([1.2+i*(W/2+3.6),.45,1+j*(Dp/2+3.6),.18,1.2,.18]);
    P.s2.push([0,.35,0,W+1,.7,Dp+1]);for(let k=0;k<bays;k++)P.s2.push([x0+bw*(k+.3),.18,Dp/2+1.1,1.9,.36,1.2]);
    for(let k=0;k<=bays;k++)for(const z of [-1,1])P.s2.push([x0+k*bw,.12,z*(Dp/2+.75),1.1,.24,.9]);
    for(let k=0;k<=bays;k++)for(const z of [-1,0,1])P.s3.push([x0+k*bw,base+fl*H/2,z*(Dp/2-.2),.42,fl*H,.42]);
    for(let f=1;f<=fl;f++)P.s3.push([0,base+f*H-.14,.35,W+.7,.28,Dp+1.4]);
    for(let f=0;f<fl;f++){const y=base+f*H,h=H-.28;
      P.s4.push([x0+.1,y+h/2,0,.22,h,Dp-.6],[-x0-.1,y+h/2,0,.22,h,Dp-.6],[0,y+h/2,-Dp/2+.2,W-.4,h,.22]);
      for(let k=0;k<bays;k++){const X=x0+k*bw+bw/2,z=Dp/2-.25;
        if(k)P.s4.push([x0+k*bw,y+h/2,0,.22,h,Dp-.8]);
        const door=!f;
        if(door){P.s4.push([X-2.05,y+h/2,z,.7,h,.22],[X-.1,y+h/2,z,.8,h,.22],[X+2.2,y+h/2,z,.5,h,.22],[X-1.1,y+h-.25,z,1.2,.5,.22],[X+1.12,y+h-.25,z,1.66,.5,.22],[X+1.12,y+.45,z,1.66,.9,.22]);
          P.s7.push([X-1.1,y+1.15,z,1.1,2.25,.1],[X+1.12,y+1.6,z,1.6,1.4,.1])}
        else{P.s4.push([X-2.05,y+h/2,z,.7,h,.22],[X,y+h/2,z,.7,h,.22],[X+2.05,y+h/2,z,.7,h,.22]);for(const s of [-1,1]){P.s4.push([X+s*1.03,y+.35,z,1.36,.7,.22],[X+s*1.03,y+h-.2,z,1.36,.4,.22]);P.s7.push([X+s*1.03,y+1.55,z,1.3,1.7,.1])}
          P.s9.push([X,y+.55,Dp/2+.98,bw-.9,.95,.08])}
        P.s8.push([X,y+h-.2,z+.17,bw-.5,.34,.08]);if(k)P.s9.push([x0+k*bw,y+H/2-.1,Dp/2+.35,.16,H-.3,1.1])}
      for(const s of [-1,1]){P.s8.push([s*(W/2+.08),y+h/2,-2.6,.08,h-.1,3],[s*(W/2+.08),y+h/2,2.6,.08,h-.1,3]);P.s7.push([s*(W/2+.02),y+1.6,0,.12,1.5,1.5])}}
    const tx=W/2+3,tz=-2;for(const i of [-1,1])for(const j of [-1,1])P.s6.push([tx+i*.8,2.6,tz+j*.8,.16,5.2,.16]);P.s6.push([tx,5.25,tz,2.2,.16,2.2],[tx,.3,tz+4.6,2,.6,2.6],[W/2+.2,base+fl*H/2,-4,.14,fl*H,.14]);
    for(let f=0;f<fl;f++)P.s6.push([W/2+.45,base+f*H+1.1,3.9,.5,.7,.9]);
    return {P,W,Dp,top:base+fl*H,tank:[tx,6.4,tz]};
  };
  const merge=(gs)=>{const p=[],n=[];for(let g of gs){g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g};
  const lines=gs=>{const p=[];for(const g of gs)p.push(...new T.EdgesGeometry(g,30).attributes.position.array);const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g};
  const build=()=>{
    for(const [b,x] of [['A',-14.6],['B',11.6]]){const {P,W,Dp,top,tank}=spec(b),grp=new T.Group;grp.position.x=x;scene.add(grp);
      for(const s in P){const gs=P[s].map(([X,y,z,w,h,d])=>new T.BoxGeometry(w,h,d).translate(X,y,z));
        if(s==='s6')gs.push(new T.CylinderGeometry(1.05,1.05,2,20).translate(...tank));
        if(s==='s5'){const w=W/2+1.1,d=Dp/2+1.4,r=W/2-3.2,y=top+.02,h=3,v=[[-w,y,d],[w,y,d],[w,y,-d],[-w,y,-d],[-r,y+h,0],[r,y+h,0]],f=[0,1,5,0,5,4,2,3,4,2,4,5,1,2,5,3,0,4,0,3,2,0,2,1],g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(f.flatMap(i=>v[i]),3));g.computeVertexNormals();gs.push(g,new T.BoxGeometry(2*w+.2,.35,2*d+.2).translate(0,y,0))}
        const m=new T.Mesh(merge(gs),new T.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:0,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})),l=new T.LineSegments(lines(gs),new T.LineBasicMaterial({color:INK,transparent:true,opacity:0}));
        m.castShadow=m.receiveShadow=true;m.userData={s,b};const g=new T.Group;g.add(m,l);grp.add(g);parts.push({s,b,g,m,l,c:new T.Color(0xffffff),o:0,e:0})}}
  };
  const target=p=>{
    const st=states[p.s]?.[p.b]||'todo',f=hover||opt.focus,out=!shown.includes(p.b),off=f&&f!==p.s;
    let c=st==='done'?SOLID[p.s]:st==='doing'?BLUE:0xffffff,o=st==='todo'?.2:1,e=st==='todo'?.62:st==='doing'?.5:.28;
    if(st==='todo'&&(p.s==='s8'||p.s==='s9')&&f!==p.s)e=.16;
    if(f===p.s&&st==='todo'){o=.95;e=1}
    if(off){o=st==='todo'?.05:.16;e=.13}
    if(out){o=.03;e=.07}
    return {c,o,e};
  };
  const place=()=>{
    const w=host.clientWidth||1,h=host.clientHeight||1,a=w/h,need=Math.max(17,(shown.length>1?31:19)/a)*(1+ex*.32)/opt.zoom,V=need,cx=shown.length>1?0:shown[0]==='A'?-14.6:11.6;
    cam.left=-V*a;cam.right=V*a;cam.top=V;cam.bottom=-V;const sx=opt.shift[0]*V*a*2,sy=opt.shift[1]*V*2;cam.left-=sx;cam.right-=sx;cam.top+=sy;cam.bottom+=sy;
    const el=.46,R=90,tx=cx*(shown.length>1?0:1);cam.position.set(tx+Math.sin(yaw)*Math.cos(el)*R,Math.sin(el)*R+4,Math.cos(yaw)*Math.cos(el)*R);cam.lookAt(tx,4,0);cam.updateProjectionMatrix();
  };
  const frame=t=>{raf=0;if(!host?.isConnected)return;const dt=Math.min(50,t-(last||t-16));last=t;const k=still.matches?1:1-Math.pow(.0025,dt/1000);let busy=false;
    const near=(a,b)=>{const n=a+(b-a)*k;if(Math.abs(b-n)>.002)busy=true;return n};
    yaw=near(yaw,yawTo);ex=near(ex,exTo);if(rise<1){rise=still.matches?1:Math.min(1,rise+dt/1500);busy=true}
    for(const p of parts){const g=target(p),i=Object.keys(SOLID).indexOf(p.s),q=Math.max(0,Math.min(1,rise*2.1-i*.13)),z=1-Math.pow(1-q,3);
      p.o=near(p.o,g.o*z);p.e=near(p.e,g.e*z);const tc=new T.Color(g.c);p.c.lerp(tc,k);if(Math.abs(p.c.r-tc.r)+Math.abs(p.c.g-tc.g)+Math.abs(p.c.b-tc.b)>.01)busy=true;
      p.m.material.color.copy(p.c);p.m.material.opacity=p.o;p.m.material.depthWrite=p.o>.9;p.m.castShadow=p.o>.12;p.m.renderOrder=p.o>.9?0:1;p.l.material.opacity=p.e;
      p.g.position.y=(1-z)*(4+i*1.4)+ex*LIFT[p.s];p.g.position.z=ex*(PUSH[p.s]||0)}
    place();ren.render(scene,cam);if(busy)go()};
  const go=()=>{if(ren&&host&&!raf){raf=requestAnimationFrame(frame)}};
  const wake=()=>{last=0;go()};
  const size=()=>{if(!ren||!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;ren.setSize(w,h,false);wake()};
  const pick=e=>{const r=canvas.getBoundingClientRect(),v=new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),c=new T.Raycaster;c.setFromCamera(v,cam);const hit=c.intersectObjects(parts.filter(p=>shown.includes(p.b)&&p.s!=='s1').map(p=>p.m)).find(h=>true);return hit?.object.userData};
  const listen=()=>{let d=null,moved=0;
    canvas.addEventListener('pointerdown',e=>{d={x:e.clientX,y:yawTo};moved=0});
    addEventListener('pointermove',e=>{if(!d)return;const m=e.clientX-d.x;moved=Math.max(moved,Math.abs(m));if(moved>4){yawTo=d.y-m*.007;tip.hidden=true;wake()}});
    addEventListener('pointerup',e=>{if(d&&moved<=4&&e.target===canvas&&opt.open){const h=pick(e);if(h)opt.open(h.s)}d=null});addEventListener('pointercancel',()=>d=null);
    canvas.addEventListener('pointermove',e=>{if(d||e.pointerType!=='mouse'||!opt.open)return;const h=pick(e),r=host.getBoundingClientRect();canvas.style.cursor=h?'pointer':'grab';if((h?.s||null)!==hover){hover=h?.s||null;opt.onHover?.(hover);wake()}tip.hidden=!h;if(h){tip.textContent=opt.label(h.s,h.b);tip.style.transform=`translate(${Math.min(e.clientX-r.left+14,r.width-190)}px,${e.clientY-r.top+14}px)`}});
    canvas.addEventListener('pointerleave',()=>{if(tip)tip.hidden=true;if(hover){hover=null;opt.onHover?.(null);wake()}});
  };
  return {
    ok:()=>!!ren,
    start(){ if(ren||!self.THREE)return !!ren;T=THREE;
      try{canvas=document.createElement('canvas');ren=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})}catch{ren=null;return false}
      ren.setPixelRatio(Math.min(2,devicePixelRatio||1));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
      scene=new T.Scene;cam=new T.OrthographicCamera(-1,1,1,-1,1,260);scene.add(new T.HemisphereLight(0xffffff,0xffe2a0,.72));
      const s=new T.DirectionalLight(0xffffff,.55);s.position.set(-30,46,34);s.castShadow=true;s.shadow.mapSize.set(2048,2048);Object.assign(s.shadow.camera,{left:-42,right:42,top:34,bottom:-34,near:1,far:140});s.shadow.bias=-.0012;scene.add(s);
      const g=new T.Mesh(new T.PlaneGeometry(400,400),new T.ShadowMaterial({opacity:.2}));g.rotation.x=-Math.PI/2;g.position.y=-.32;g.receiveShadow=true;scene.add(g);
      build();tip=document.createElement('div');tip.className='tip';tip.hidden=true;ro=new ResizeObserver(size);canvas.setAttribute('aria-hidden','true');listen();return true},
    mount(el,o){opt={focus:null,shift:[0,0],zoom:1,...o};hover=null;if(host!==el||!canvas.isConnected){ro.disconnect();host=el;el.append(canvas,tip);tip.hidden=true;ro.observe(el);exTo=0}size()},
    set(st,sh){states=st;shown=sh;wake()},
    hover(s){hover=s;wake()}, apart(v){exTo=v??(exTo?0:1);wake();return !!exTo}, turn(d){yawTo+=d;wake()}
  };
})();
