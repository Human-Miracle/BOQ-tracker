// The 3D model. Each block starts as a white paper model with pencil lines.
// A stage turns orange while it is in progress and into real materials when it is finished.
// When nothing moves, many softly lit frames are averaged to get natural shade.
const Scene=(()=>{
  let T,ren,scene,cam,host,canvas,tip,ro,sun,sky,hemi,rtD,rtS,rtA,rtB,quad,qcam,qs,parts=[],opt={},hover=null,states={},shown=['A','B'],mode='today',raf=0,last=0,n=0,dirty=true,slow=0,lag=0,lite=false,hq=true,key='';
  let yaw=-1.25,yawTo=-.62,ex=0,exTo=0,rise=0,zoom=1,sx=0,sy=0,el=.6;
  const SAMPLES=self.sceneN||56,still=matchMedia('(prefers-reduced-motion: reduce)');
  const IDS=['s1','s2','s3','s4','s5','s6','s7','s8','s9'];
  const LIFT={s1:-5,s2:-2.6,s3:0,s4:0,s5:8,s6:0,s7:0,s8:0,s9:0},PUSH={s4:0,s7:7,s8:3.4,s9:10.5};
  const AT={A:[-14,0,6],B:[12.8,0,-7]},BAYS={A:3,B:4},FL={A:2,B:3},BW=5.2,DP=9,H=3.1,BASE=.7;
  const C=h=>new T.Color(h).convertSRGBToLinear();
  const rnd=(s=>()=>((s=Math.imul(s^s>>>15,s|1))^(s+=Math.imul(s^s>>>7,s|61)),((s^s>>>14)>>>0)/4294967296))(7);

  /* materials */
  const tex=(px,draw,rep)=>{const c=document.createElement('canvas');c.width=c.height=px;draw(c.getContext('2d'),px);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/rep,1/rep);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t};
  const grain=(g,p,a,k)=>{for(let i=0;i<k;i++){const v=rnd()>.5?255:0;g.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;const r=rnd()*p/40+1;g.fillRect(rnd()*p,rnd()*p,r*(1+rnd()*3),r)}};
  const TEX={
    conc:()=>tex(512,(g,p)=>{g.fillStyle='#c6c4bf';g.fillRect(0,0,p,p);grain(g,p,.05,2600);g.strokeStyle='rgba(60,58,54,.16)';g.lineWidth=2;g.strokeRect(0,0,p,p)},2.4),
    block:()=>tex(512,(g,p)=>{g.fillStyle='#a19e97';g.fillRect(0,0,p,p);const r=8,h=p/r,w=p/4;for(let y=0;y<r;y++)for(let x=-1;x<5;x++){const v=186+rnd()*24|0;g.fillStyle=`rgb(${v},${v-3},${v-9})`;g.fillRect(x*w+(y%2?w/2:0)+2.5,y*h+2.5,w-5,h-5)}grain(g,p,.07,2200)},1.9),
    wood:()=>tex(512,(g,p)=>{g.fillStyle='#5f3517';g.fillRect(0,0,p,p);for(let i=0;i<12;i++){const v=rnd()*26-10;g.fillStyle=`rgb(${176+v|0},${110+v|0},${62+v*.7|0})`;g.fillRect(i*p/12+3,0,p/12-5,p);for(let k=0;k<8;k++){g.fillStyle=`rgba(60,26,6,${rnd()*.16})`;g.fillRect(i*p/12+3+rnd()*(p/12-8),0,1.5,p)}}},1.7),
    roof:()=>tex(256,(g,p)=>{g.fillStyle='#565d63';g.fillRect(0,0,p,p);for(let i=0;i<4;i++){g.fillStyle='rgba(255,255,255,.16)';g.fillRect(i*p/4,0,7,p);g.fillStyle='rgba(0,0,0,.32)';g.fillRect(i*p/4+7,0,9,p)}},1.5),
    pave:()=>tex(256,(g,p)=>{g.fillStyle='#d3cfc6';g.fillRect(0,0,p,p);grain(g,p,.04,900);g.strokeStyle='rgba(90,84,74,.28)';g.lineWidth=2;g.strokeRect(0,0,p,p)},1.6)};
  const MAT={conc:{r:.9,tex:'conc'},block:{r:.95,tex:'block'},plast:{c:0xf6f2ea,r:.85},clad:{r:.62,tex:'wood'},roof:{r:.42,m:.35,tex:'roof'},dark:{c:0x2b2e31,r:.45,m:.4},glass:{c:0x8fa9b8,r:.06,m:.88},wood:{r:.55,tex:'wood'},pave:{r:.95,tex:'pave'},white:{c:0xf4f4f1,r:.5}};
  const cache={};
  const material=(name,y0,y1)=>{const d=MAT[name],map=d.tex?(cache[d.tex]??=TEX[d.tex]()):null,u={uReal:{value:0},uWork:{value:0},uY:{value:new T.Vector2(y0,Math.max(y1,y0+.01))},uOr:{value:C(0xff8838)},uPaper:{value:C(0xf6f6f5)}};
    const m=new T.MeshStandardMaterial({color:d.c?C(d.c):0xffffff,map,roughness:d.r,metalness:d.m||0,envMapIntensity:name==='glass'?1.15:d.m?.7:.24,transparent:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});m.userData=u;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader='varying float vLy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLy=position.y;');
      s.fragmentShader='varying float vLy;uniform float uReal,uWork;uniform vec2 uY;uniform vec3 uOr,uPaper;float kReal;\n'+s.fragmentShader
        .replace('#include <color_fragment>','float hh=clamp((vLy-uY.x)/(uY.y-uY.x),0.,1.);kReal=smoothstep(hh,hh+.08,uReal*1.08);float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,uOr*(.74+lum*.5),uWork);diffuseColor.rgb=mix(uPaper,diffuseColor.rgb,kReal);diffuseColor.rgb=mix(diffuseColor.rgb,uOr*1.5,4.*kReal*(1.-kReal)*step(.01,uReal)*step(uReal,.99));')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,roughnessFactor,kReal);')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=kReal*(1.-uWork);')};
    m.customProgramCacheKey=()=>'part'+(map?1:0);return m};
  const lineMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:C(0x2a2f34)},o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float o;varying float v;void main(){gl_FragColor=vec4(c,o*v);}'});

  /* geometry: S(stage, material, centre x y z, size w h d, pencil lines) */
  const spec=b=>{
    const bays=BAYS[b],fl=FL[b],W=bays*BW,D=DP,x0=-W/2,top=BASE+fl*H,out=[],F=D/2,side=b==='A'?-1:1;
    const S=(s,m,x,y,z,w,h,d,l=1)=>out.push({s,m,b:[x,y,z,w,h,d],l});
    const win=(X,y,z,w,h,bars=1)=>{S('s7','glass',X,y,z-.04,w-.08,h-.08,.04,0);const t=.07;S('s7','dark',X-w/2+t/2,y,z,t,h,.13,0);S('s7','dark',X+w/2-t/2,y,z,t,h,.13,0);S('s7','dark',X,y+h/2-t/2,z,w,t,.13,0);S('s7','dark',X,y-h/2+t/2,z,w,t,.13,1);for(let i=1;i<=bars;i++)S('s7','dark',X-w/2+w*i/(bars+1),y,z,t*.8,h,.12,1)};
    const wall=(x,y,z,w,h,d)=>{S('s4','block',x,y,z,w,h,d);S('s8','plast',x,y,z,w+(w<1?.07:.05),h+.01,d+.07,0)};
    S('s1','pave',.6,-.12,1,W+7,.24,D+8);for(const i of [-1,1])for(const j of [-1,1])S('s1','dark',.6+i*(W/2+3.3),.5,1+j*(D/2+3.8),.12,1,.12);
    S('s2','conc',0,.35,0,W+.7,.7,D+.7);for(let k=0;k<bays;k++)for(let j=0;j<3;j++)S('s2','conc',x0+BW*k+1.5,.11+j*.2,F+1.35-j*.35,1.9,.22+j*.01,1.05-j*.2);
    for(let k=0;k<=bays;k++)for(const z of [-1,1])S('s2','conc',x0+k*BW,.12,z*(F+.6),1,.24,.8);
    for(let k=0;k<=bays;k++){for(const z of [-1,0,1])S('s3','conc',x0+k*BW,BASE+fl*H/2,z*(F-.2),.4,fl*H,.4,2)}
    for(let f=1;f<=fl;f++){S('s3','conc',0,BASE+f*H-.12,.4,W+.8,.24,D+1.7,2);for(const z of [-1,1])S('s3','conc',0,BASE+f*H-.36,z*(F-.2),W,.26,.32)}
    for(let f=0;f<fl;f++){const y=BASE+f*H,h=H-.24;
      for(const s of [-1,1]){const X=s*(-x0-.1);wall(X,y+h/2,-F/2-.45,.2,h,F-1.3);wall(X,y+h/2,F/2+.45,.2,h,F-1.3);wall(X,y+.45,0,.2,.9,2.2);wall(X,y+h-.2,0,.2,.4,2.2)
        const g=X+s*.02;S('s7','glass',g,y+1.7,0,.05,1.5,2,0);for(const q of [-1,0,1])S('s7','dark',g,y+1.7,q*1,.14,1.56,.07,1);for(const q of [-1,1])S('s7','dark',g,y+1.7+q*.76,0,.14,.07,2.06,0);S('s9','clad',s*(-x0+.05),y+h/2,-1.75,.07,h,1.1,0);S('s9','clad',s*(-x0+.05),y+h/2,1.75,.07,h,1.1,0)}
      wall(0,y+h/2,-F+.2,W-.4,h,.2);
      for(let k=0;k<bays;k++){const X=x0+k*BW+BW/2,z=F-.25;if(k)S('s4','block',x0+k*BW,y+h/2,0,.2,h,D-.8);
        if(!f){wall(X-2.1,y+h/2,z,.62,h,.2);wall(X-.32,y+h/2,z,.5,h,.2);wall(X+2.25,y+h/2,z,.34,h,.2);wall(X-1.18,y+h-.2,z,1.24,.4,.2);wall(X+1,y+h-.2,z,2.16,.4,.2);wall(X+1,y+.25,z,2.16,.5,.2);
          S('s7','wood',X-1.18,y+1.22,z,1.1,2.4,.09);S('s7','dark',X-.78,y+1.2,z+.08,.05,.7,.05,0);win(X+1,y+1.48,z+.03,2.12,1.94,2)}
        else{wall(X-2.2,y+h/2,z,.44,h,.2);wall(X+2.2,y+h/2,z,.44,h,.2);wall(X,y+h-.18,z,3.98,.36,.2);wall(X+1.2,y+h/2-.1,z,.34,h-.4,.2);win(X-.48,y+1.27,z+.03,3,2.46,2);win(X+1.67,y+1.55,z+.03,.6,1.9,0);wall(X+1.67,y+.3,z,.62,.6,.2)
          S('s7','dark',X,y+1.02,F+1.12,BW-.34,.06,.07,1);S('s7','dark',X,y+.12,F+1.12,BW-.34,.05,.05,0);for(let i=0;i<=20;i++)S('s7','dark',X-BW/2+.2+i*(BW-.4)/20,y+.57,F+1.12,.028,.9,.028,0)}
        S('s8','plast',X,y+h-.03,F+.62,BW-.3,.05,1.15,0)}
      for(let k=0;k<=bays;k++){S('s4','block',x0+k*BW,y+h/2,F+.6,.2,h,1.15);S('s9','clad',x0+k*BW,y+h/2,F+.61,.27,h+.01,1.24,0)}
      S('s9','dark',0,y+h+.12,F+1.27,W+.86,.27,.05,0)}
    const tx=side*(W/2+2.1),tz=-1.6;for(const i of [-1,1])for(const j of [-1,1])S('s6','dark',tx+i*.75,2.7,tz+j*.75,.13,5.4,.13);S('s6','dark',tx,5.45,tz,2,.14,2);S('s6','dark',tx,2.8,tz,1.6,.07,.07);S('s6','conc',tx,.18,tz+5,1.8,.36,2.3);
    for(let f=0;f<fl;f++)for(const s of [-1,1]){const Y=BASE+f*H+2.2;S('s6','white',s*(W/2+.36),Y,-3.1,.42,.66,.95);S('s6','dark',s*(W/2+.58),Y,-3.1,.03,.5,.5,0)}
    for(const s of [-1,1])S('s6','dark',s*(W/2+.12),BASE+fl*H/2,3.95,.1,fl*H,.1);
    const w=W/2+1.15,d=F+1.75,r=W/2-3.4,y=top+.24;S('s5','dark',0,top+.12,.3,2*w+.12,.26,2*d-.5);
    const v=[[-w,y,d+.05],[w,y,d+.05],[w,y,-d+.6],[-w,y,-d+.6],[-r,y+2.7,.3],[r,y+2.7,.3]],f=[0,1,5,0,5,4,2,3,4,2,4,5,1,2,5,3,0,4];
    const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(f.flatMap(i=>v[i]),3));g.computeVertexNormals();
    out.push({s:'s5',m:'roof',g,e:[[0,1],[1,2],[2,3],[3,0],[4,5],[0,4],[3,4],[1,5],[2,5]].map(e=>e.map(i=>v[i]))},{s:'s6',m:'white',g:new T.CylinderGeometry(.95,.95,1.9,32).translate(tx,6.47,tz),e:[]});
    const pin={s1:[-side*(W/2+2),.1,F+3],s2:[x0+BW,.5,F+.4],s3:[x0+BW*(bays-1),BASE+H*fl*.55,F],s4:[x0+BW*(bays-1),BASE+H*1.5,F],s5:[0,top+2,F*.5],s6:[tx,6.6,tz],s7:[x0+BW*1.4,BASE+H*1.45,F+.2],s8:[x0,BASE+H*(fl-.5),0],s9:[x0+BW*2,BASE+H*(fl-.6),F+1],top:[0,top+2.9,0]};
    return {out,pin};
  };
  const push=(o,e,ov,j=0)=>{const [p,q]=e,L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])||1,u=[0,1,2].map(i=>(q[i]-p[i])/L),J=()=>(rnd()-.5)*j,A=p.map((x,i)=>x+J()),B=q.map(x=>x+J());
    o.p.push(...A,...B);o.a.push(1,1);if(ov){const a=A.map((x,i)=>x-u[i]*ov),b=B.map((x,i)=>x+u[i]*ov);o.p.push(...a,...A,...B,...b);o.a.push(0,.8,.8,0)}};
  const boxEdges=([x,y,z,w,h,d])=>{const c=(i,j,k)=>[x+i*w/2,y+j*h/2,z+k*d/2],r=[];for(const a of [-1,1])for(const b of [-1,1])r.push([c(-1,a,b),c(1,a,b)],[c(a,-1,b),c(a,1,b)],[c(a,b,-1),c(a,b,1)]);return r};
  const segs=o=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('a',new T.Float32BufferAttribute(o.a,1));return g};
  const merge=gs=>{const P=[],N=[],U=[];for(let g of gs){g=g.index?g.toNonIndexed():g;const p=g.attributes.position.array,m=g.attributes.normal.array;for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2],a=Math.abs(m[i]),b=Math.abs(m[i+1]),c=Math.abs(m[i+2]);P.push(x,y,z);N.push(m[i],m[i+1],m[i+2]);if(b>a&&b>c)a>c?U.push(z,x):U.push(x,z);else a>c?U.push(z,y):U.push(x,y)}}
    const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g};
  const pins={},face={value:null};
  const build=()=>{
    for(const b of ['A','B']){const {out,pin}=spec(b),grp=new T.Group;grp.position.set(...AT[b]);scene.add(grp);pins[b]=pin;
      for(const s of IDS){const mine=out.filter(o=>o.s===s),by={},ln={p:[],a:[]},g=new T.Group;let y0=1e9,y1=-1e9;
        for(const o of mine){const geo=o.g||new T.BoxGeometry(o.b[3],o.b[4],o.b[5]).translate(o.b[0],o.b[1],o.b[2]);(by[o.m]??=[]).push(geo);geo.computeBoundingBox();y0=Math.min(y0,geo.boundingBox.min.y);y1=Math.max(y1,geo.boundingBox.max.y);
          if(o.b&&o.l){const big=Math.max(o.b[3],o.b[4],o.b[5]),ov=big>8?1.5:big>2?.55:.12;for(const e of boxEdges(o.b)){push(ln,e,ov);if(o.l>1)push(ln,e,ov*1.5,.13)}}
          if(o.e)for(const e of o.e){push(ln,e,1.6);push(ln,e,2.4,.2)}}
        const ms=Object.entries(by).map(([m,gs])=>{const x=new T.Mesh(merge(gs),material(m,y0,y1));x.castShadow=x.receiveShadow=true;x.userData={s,b};g.add(x);return x}),l=new T.LineSegments(segs(ln),lineMat());l.renderOrder=3;g.add(l);grp.add(g);parts.push({s,b,g,ms,l,o:0,e:0,real:0,work:0})}}
    // Drawing grid on the ground, and pale neighbours that fade out.
    const gr={p:[],a:[]};for(const b of ['A','B']){const [X,,Z]=AT[b],W=BAYS[b]*BW;for(let k=0;k<=BAYS[b];k++){const x=X-W/2+k*BW;push(gr,[[x,.02,Z+DP/2+3],[x,.02,Z+DP/2+9.5]],3);ring(gr,x,Z+DP/2+13.4)}for(const z of [-1,0,1])push(gr,[[X-W/2-13,.02,Z+z*(DP/2-.2)],[X+W/2+13,.02,Z+z*(DP/2-.2)]],5)}
    const L=new T.LineSegments(segs(gr),lineMat());L.material.uniforms.o.value=.2;L.renderOrder=1;scene.add(L);
    face.value=new T.Vector2(-.58,.81);
    const cm=new T.MeshStandardMaterial({color:C(0xf3f4f5),roughness:1,envMapIntensity:.24,transparent:true});cm.onBeforeCompile=s=>{s.uniforms.uF=face;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');s.fragmentShader='varying vec3 vW;uniform vec2 uF;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=.62*(1.-smoothstep(28.,66.,length(vW.xz)))*(1.-smoothstep(4.,22.,dot(vW.xz,uF)));if(diffuseColor.a<.01)discard;')};
    const gs=[];for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){const x=i*13+(rnd()-.5)*4,z=j*13+(rnd()-.5)*4,r=Math.hypot(x,z);if(r<34||r>80||rnd()<.2)continue;const h=2.5+rnd()*5*(r>46?1.4:.8),w=6+rnd()*4,d=5+rnd()*4;gs.push(new T.BoxGeometry(w,h,d).translate(x,h/2,z));if(rnd()>.5)gs.push(new T.BoxGeometry(w*.5,h*.4,d*.6).translate(x+w*.2,h*1.2,z))}
    const city=new T.Mesh(merge(gs),cm);city.renderOrder=-1;scene.add(city);
    const tg=[],wood=[];for(const [x,z,r] of [[-27,-1,1.5],[-29,5,1.1],[1.6,13,1.25],[4.4,16.2,.95],[28.8,1.4,1.3],[29.6,-7,1.6],[27.6,6,1],[-5.4,-15.5,1.7],[-3.4,-8,1.1],[8,-18.6,1.6],[22,-18.8,1.9],[-15,-7.4,1.3],[-22,-8,1.7]]){const y=r*1.5+.9;for(const [a,b2,c,k] of [[0,0,0,1],[.5,-.25,.3,.7],[-.45,-.2,-.3,.72],[.1,.45,-.1,.68]]){const g=new T.SphereGeometry(r*k,26,18),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),f=1+.07*Math.sin(X*5+x)*Math.sin(Y*6+z)*Math.cos(Z*5)+.05*Math.sin(X*13)*Math.sin(Z*12+Y*9);p.setXYZ(i,X*f,Y*f,Z*f)}g.computeVertexNormals();tg.push(g.translate(x+a*r,y+b2*r,z+c*r))}wood.push(new T.CylinderGeometry(.09,.14,y,8).translate(x,y/2,z))}
    for(const [g,c] of [[tg,0xc2cdb4],[wood,0xb9ada0]]){const m=new T.Mesh(merge(g),new T.MeshStandardMaterial({color:C(c),roughness:1,envMapIntensity:.24}));m.castShadow=m.receiveShadow=true;scene.add(m)}
  };
  const ring=(o,x,z)=>{for(let i=0;i<24;i++){const a=i/12*Math.PI,b=(i+1)/12*Math.PI;o.p.push(x+Math.cos(a)*.9,.02,z+Math.sin(a)*.9,x+Math.cos(b)*.9,.02,z+Math.sin(b)*.9);o.a.push(1,1)}};

  const stateOf=(s,b)=>mode==='done'?'done':states[s]?.[b]||'todo';
  const target=p=>{
    const st=stateOf(p.s,p.b),f=hover||opt.focus,skin=p.s==='s8'||p.s==='s9',begun=mode==='done'||IDS.some(s=>stateOf(s,p.b)!=='todo');
    let real=+(st!=='todo'),work=+(st==='doing'),o=real?1:begun?.1:1,e=real?(work?.55:.13):begun?.34:.5;
    if(!real&&p.s==='s1')o=.5;
    if(!real&&skin){o=0;e=0}
    if(f){if(f===p.s){real=1;o=1;e=.6}else{o=p.s==='s1'?.4:skin?0:.07;e=skin?0:.17;if(real&&!skin)o=.16}}
    if(exTo&&!f&&!real&&!skin){o=.55}
    if(!shown.includes(p.b)){o*=.05;e*=.18}
    return {o,e,real,work:work*.86};
  };
  const place=(jx=0,jy=0)=>{
    const w=host.clientWidth||1,h=host.clientHeight||1,a=w/h,two=shown.length>1,fw=opt.fit||1;
    const V=Math.max(two?15:11,(two?23:15)/(a*fw))*(1+ex*.42)/zoom,R=V/Math.tan(cam.fov*Math.PI/360),c=two?[-.6,4.4,-.5]:[AT[shown[0]][0]*.94,4,AT[shown[0]][2]];
    face.value.set(Math.sin(yaw),Math.cos(yaw));cam.aspect=a;cam.position.set(c[0]+Math.sin(yaw)*Math.cos(el)*R,c[1]+ex*1.5+Math.sin(el)*R,c[2]+Math.cos(yaw)*Math.cos(el)*R);cam.lookAt(c[0],c[1]+ex*1.5,c[2]);
    cam.near=Math.max(1,R-120);cam.far=R+140;cam.setViewOffset(w,h,-sx*w+jx,-sy*h+jy,w,h);cam.updateMatrixWorld();
  };
  const v3=()=>new T.Vector3;
  const pin=()=>{if(!opt.pins)return;const w=host.clientWidth,h=host.clientHeight,v=v3();for(const p of opt.pins){const q=pins[p.b][p.s||'top'],o=AT[p.b],s=p.s;v.set(q[0]+o[0],q[1]+o[1]+(s?ex*LIFT[s]:ex*LIFT.s5),q[2]+o[2]+(s?ex*(PUSH[s]||0):0)).project(cam);const x=(v.x+1)/2*w,y=(1-v.y)/2*h;p.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;p.el.style.opacity=rise<1?Math.max(0,rise*5-4):1}};
  const lights=(a,b,c,d)=>{sun.position.set(22+a*4.5,34+b*4.5,42-a*4.5);if(c==null){sky.position.set(-6,60,4);sky.intensity=.25;hemi.intensity=.34}else{const r=Math.sqrt(c),t=d*6.2832;sky.position.set(60*r*Math.cos(t),60*Math.sqrt(1-c)+.5,60*r*Math.sin(t));sky.intensity=.54;hemi.intensity=.1}};
  const draw=(q,rt)=>{quad.material=q;ren.setRenderTarget(rt);ren.render(qs,qcam)};
  const show=w=>{Q.out.uniforms.w.value=w;draw(Q.out,null)};
  const Q={};
  const frac=x=>x-Math.floor(x);
  const frame=t=>{raf=0;if(!host?.isConnected)return;
    const raw=t-(last||t-16),dt=Math.min(110,raw);last=t;const k=still.matches?1:1-Math.pow(.003,dt/1000),lin=still.matches?1:dt/1100;let busy=dirty;dirty=false;
    const near=(a,b,z=.0015)=>{const m=a+(b-a)*k;if(Math.abs(b-m)>z){busy=true;return m}return b},go1=(a,b)=>{if(a===b)return a;busy=true;return a<b?Math.min(b,a+lin):Math.max(b,a-lin)};
    yaw=near(yaw,yawTo);ex=near(ex,exTo);zoom=near(zoom,opt.zoom||1);sx=near(sx,opt.shift?.[0]||0);sy=near(sy,opt.shift?.[1]||0);el=near(el,opt.el||.34);
    if(rise<1){rise=still.matches?1:Math.min(1,rise+dt/2200);busy=true}
    for(const p of parts){const g=target(p),i=IDS.indexOf(p.s),q=Math.max(0,Math.min(1,rise*2.4-i*.15-.1)),z=1-Math.pow(1-q,4),pen=Math.min(1,rise*3.2-i*.09);
      p.o=near(p.o,g.o*z);p.e=near(p.e,g.e*Math.max(0,pen));p.real=rise<.45+i*.05?0:go1(p.real,g.real);p.work=near(p.work,g.work);
      const vis=p.o>.012;for(const m of p.ms){m.visible=vis;const u=m.material.userData;u.uReal.value=p.real;u.uWork.value=p.work;m.material.opacity=p.o;const solid=p.o>.97;m.material.depthWrite=solid;m.castShadow=p.o>.45;m.renderOrder=solid?0:2}
      p.l.visible=p.e>.01;p.l.material.uniforms.o.value=p.e;p.l.material.uniforms.c.value.lerp(p.work>.4?C(0xa33a00):C(0x2a2f34),.2);
      p.g.position.y=(1-z)*(2+i*1.1)+ex*LIFT[p.s];p.g.position.z=ex*(PUSH[p.s]||0)}
    if(busy){if(raw>70&&raw<1500&&!self.sceneHQ&&++lag===8){lite=true;W0=0;size()}n=0;slow=0;ren.shadowMap.needsUpdate=true;lights(0,0);place();pin();ren.setRenderTarget(rtD);ren.clear();ren.render(scene,cam);show(0);go();return}
    if(!hq||n>=SAMPLES)return;
    if(n>1&&raw>170&&!self.sceneHQ&&++slow>3){hq=false;show(0);return}
    for(let j=0;j<2&&n<SAMPLES;j++){n++;lights((frac(n*.7549)-.5)*2,(frac(n*.5698)-.5)*2,frac(n*.6180)*.97,frac(n*.4142+.3));place(frac(n*.7549)-.5,frac(n*.5698)-.5);ren.shadowMap.needsUpdate=true;ren.setRenderTarget(rtS);ren.clear();ren.render(scene,cam);Q.add.uniforms.k.value=1/n;Q.add.uniforms.p.value=rtA.texture;draw(Q.add,rtB);[rtA,rtB]=[rtB,rtA];Q.out.uniforms.a.value=rtA.texture}
    const w=n/SAMPLES;show(w*w*(3-2*w));if(n<SAMPLES)go()};
  const go=()=>{if(ren&&host&&!raf)raf=requestAnimationFrame(frame)};
  const wake=()=>{dirty=true;if(!raf)last=0;go()};
  let W0=0,H0=0;
  const size=()=>{if(!ren||!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h||(w===W0&&h===H0))return;W0=w;H0=h;let d=lite?1:Math.min(2,devicePixelRatio||1);d=Math.min(d,Math.sqrt(3.2e6/(w*h)));ren.setPixelRatio(Math.max(1,d));ren.setSize(w,h,false);const x=canvas.width,y=canvas.height;for(const r of [rtD,rtS,rtA,rtB])r.setSize(x,y);wake()};
  const pick=e=>{const r=canvas.getBoundingClientRect(),v=new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),c=new T.Raycaster;place();c.setFromCamera(v,cam);return c.intersectObjects(parts.filter(p=>shown.includes(p.b)&&p.s!=='s1'&&p.o>.05).flatMap(p=>p.ms))[0]?.object.userData};
  const listen=()=>{let d=null,moved=0,tm=0;
    canvas.addEventListener('pointerdown',e=>{d={x:e.clientX,y:yawTo};moved=0});
    addEventListener('pointermove',e=>{if(!d)return;const m=e.clientX-d.x;moved=Math.max(moved,Math.abs(m));if(moved>4){yawTo=d.y-m*.007;tip.hidden=true;wake()}});
    addEventListener('pointerup',e=>{if(d&&moved<=4&&e.target===canvas&&opt.open){const h=pick(e);if(h)opt.open(h.s)}d=null});addEventListener('pointercancel',()=>d=null);
    canvas.addEventListener('pointermove',e=>{if(d||e.pointerType!=='mouse'||!opt.open||e.timeStamp-tm<50)return;tm=e.timeStamp;const h=pick(e),r=host.getBoundingClientRect(),s=h?.s||null;canvas.style.cursor=h?'pointer':'grab';if(s!==hover){hover=s;opt.onHover?.(s);wake()}tip.hidden=!h;if(h){tip.textContent=opt.label(h.s,h.b);tip.style.transform=`translate(${Math.min(e.clientX-r.left+16,r.width-210)}px,${e.clientY-r.top+16}px)`}});
    canvas.addEventListener('pointerleave',()=>{tip.hidden=true;if(hover){hover=null;opt.onHover?.(null);wake()}});
  };
  const studio=()=>{const s=new T.Scene,box=(c,k,x,y,z,w,h,d,side)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side}));m.position.set(x,y,z);s.add(m)};
    box(0xc9d2da,.75,0,0,0,40,40,40,T.BackSide);box(0xffffff,2.4,0,18,0,26,.5,26);box(0xffffff,1.8,-14,6,14,10,10,.5);box(0xffd9b0,1.4,16,3,12,.5,8,14);box(0x5d6468,.6,0,-14,0,40,.5,40);const p=new T.PMREMGenerator(ren),e=p.fromScene(s,.03).texture;p.dispose();return e};
  return {
    ok:()=>!!ren,
    start(){ if(ren||!self.THREE)return !!ren;T=THREE;
      try{canvas=document.createElement('canvas');ren=new T.WebGLRenderer({canvas,antialias:false,alpha:true,preserveDrawingBuffer:true});if(!ren.capabilities.isWebGL2||!(ren.extensions.get('EXT_color_buffer_float')||ren.extensions.get('EXT_color_buffer_half_float')))throw 0}catch{ren=null;return false}
      ren.autoClear=false;ren.setClearColor(0,0);ren.shadowMap.enabled=true;ren.shadowMap.autoUpdate=false;ren.shadowMap.type=T.PCFSoftShadowMap;ren.outputEncoding=T.LinearEncoding;
      const o={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter};rtD=new T.WebGLMultisampleRenderTarget(4,4,o);rtD.samples=4;rtS=new T.WebGLRenderTarget(4,4,o);rtA=new T.WebGLRenderTarget(4,4,{...o,depthBuffer:false});rtB=rtA.clone();
      const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',base={vertexShader:vs,depthTest:false,depthWrite:false};
      // Running average: new = old*(1-k) + frame*k, for all four channels.
      Q.add=new T.ShaderMaterial({...base,uniforms:{t:{value:rtS.texture},p:{value:null},k:{value:1}},blending:T.NoBlending,fragmentShader:'uniform sampler2D t,p;uniform float k;varying vec2 u;void main(){gl_FragColor=mix(texture2D(p,u),texture2D(t,u),k);}'});
      Q.out=new T.ShaderMaterial({...base,uniforms:{d:{value:rtD.texture},a:{value:rtA.texture},w:{value:0}},blending:T.NoBlending,fragmentShader:'uniform sampler2D d,a;uniform float w;varying vec2 u;void main(){vec4 c=mix(texture2D(d,u),texture2D(a,u),w);float A=clamp(c.a,0.,1.);vec3 x=clamp(c.rgb/max(A,.0001),0.,1.);x=mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));gl_FragColor=vec4(x*A,A);}'});
      qs=new T.Scene;qcam=new T.Camera;quad=new T.Mesh(new T.PlaneGeometry(2,2),Q.out);quad.frustumCulled=false;qs.add(quad);
      scene=new T.Scene;scene.environment=studio();cam=new T.PerspectiveCamera(17,1,1,400);
      hemi=new T.HemisphereLight(0xffffff,C(0xc3c9ce),.5);sun=new T.DirectionalLight(C(0xfff0dc),.66);sky=new T.DirectionalLight(C(0xe9f1fa),.3);scene.add(hemi,sun,sky);
      for(const l of [sun,sky]){l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-44,right:44,top:40,bottom:-40,near:1,far:150});l.shadow.bias=-.0006;l.shadow.normalBias=.05}
      const g=new T.Mesh(new T.PlaneGeometry(500,500),new T.ShadowMaterial({opacity:.3,color:C(0x222b36)}));g.rotation.x=-Math.PI/2;g.position.y=-.25;g.receiveShadow=true;g.renderOrder=-2;scene.add(g);
      build();tip=document.createElement('div');tip.className='tip';tip.hidden=true;ro=new ResizeObserver(size);canvas.setAttribute('aria-hidden','true');listen();return true},
    mount(e,o){const s=JSON.stringify([o.focus,o.shift,o.zoom,o.el,o.fit]);opt=o;if(host!==e||!canvas.isConnected){ro.disconnect();host=e;e.prepend(canvas);e.append(tip);tip.hidden=true;hover=null;ro.observe(e)}size();if(s!==key){key=s;wake()}else if(rise>=1&&W0){place();pin()}},
    set(st,sh){const k=JSON.stringify([st,sh]);states=st;shown=sh;if(k!==Scene.k){Scene.k=k;wake()}},
    hover(s){hover=s;wake()}, look(m){mode=m==='done'?'done':'today';exTo=+(m==='apart');wake()}, turn(d){yawTo+=d;wake()}, face(y){yawTo=y;wake()}, settled:()=>rise>=1&&(n>=SAMPLES||!hq)
  };
})();
