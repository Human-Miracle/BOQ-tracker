// The 3D model, drawn from the architect's picture: Block A at the back and Block B down the right,
// around a paved yard. Each block starts as a white paper model with pencil lines.
// A stage turns orange while it is in progress and into real materials when it is finished.
// When nothing moves, many softly lit frames are averaged to get natural shade.
const Scene=(()=>{
  let T,ren,scene,cam,host,canvas,tip,ro,sun,sky,hemi,rtD,rtS,rtA,rtB,quad,qcam,qs,parts=[],opt={},hover=null,states={},shown=['A','B'],mode='today',at=0,raf=0,last=0,n=0,dirty=true,slow=0,lag=0,lite=false,hq=true,key='';
  let yaw=-1.25,yawTo=-.62,ex=0,exTo=0,rise=0,zoom=1,sx=0,sy=0,el=.6;
  const SAMPLES=self.sceneN||56,still=matchMedia('(prefers-reduced-motion: reduce)');
  const IDS=['s1','s2','s3','s4','s5','s6','s7','s8','s9'];
  const LIFT={s0:0,s1:0,s2:2.4,s3:5.6,s4:5.6,s5:13,s6:5.6,s7:5.6,s8:5.6,s9:5.6},PUSH={s4:0,s7:4,s8:2,s9:6};
  const AT={A:[-5,0,-16.3],B:[10,0,4]},ROT={A:0,B:-Math.PI/2},BAYS={A:3,B:4},FL={A:2,B:3},BW=6,DP=12,BD=1.9,H=3.1,BASE=.6;
  const C=h=>new T.Color(h).convertSRGBToLinear();
  const rnd=(s=>()=>((s=Math.imul(s^s>>>15,s|1))^(s+=Math.imul(s^s>>>7,s|61)),((s^s>>>14)>>>0)/4294967296))(7);

  /* materials */
  const tex=(px,draw,rep)=>{const c=document.createElement('canvas');c.width=c.height=px;draw(c.getContext('2d'),px);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/rep,1/rep);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t};
  const grain=(g,p,a,k)=>{for(let i=0;i<k;i++){const v=rnd()>.5?255:0;g.fillStyle=`rgba(${v},${v},${v},${rnd()*a})`;const r=rnd()*p/40+1;g.fillRect(rnd()*p,rnd()*p,r*(1+rnd()*3),r)}};
  const TEX={
    conc:()=>tex(512,(g,p)=>{g.fillStyle='#c6c4bf';g.fillRect(0,0,p,p);grain(g,p,.05,2600);g.strokeStyle='rgba(60,58,54,.16)';g.lineWidth=2;g.strokeRect(0,0,p,p)},2.4),
    block:()=>tex(512,(g,p)=>{g.fillStyle='#a19e97';g.fillRect(0,0,p,p);const r=8,h=p/r,w=p/4;for(let y=0;y<r;y++)for(let x=-1;x<5;x++){const v=186+rnd()*24|0;g.fillStyle=`rgb(${v},${v-3},${v-9})`;g.fillRect(x*w+(y%2?w/2:0)+2.5,y*h+2.5,w-5,h-5)}grain(g,p,.07,2200)},1.9),
    wood:()=>tex(512,(g,p)=>{g.fillStyle='#5f3517';g.fillRect(0,0,p,p);for(let i=0;i<12;i++){const v=rnd()*26-10;g.fillStyle=`rgb(${176+v|0},${110+v|0},${62+v*.7|0})`;g.fillRect(i*p/12+3,0,p/12-5,p);for(let k=0;k<8;k++){g.fillStyle=`rgba(60,26,6,${rnd()*.16})`;g.fillRect(i*p/12+3+rnd()*(p/12-8),0,1.5,p)}}},1.7),
    roof:()=>tex(256,(g,p)=>{g.fillStyle='#8f7a60';g.fillRect(0,0,p,p);for(let i=0;i<4;i++){g.fillStyle='rgba(255,244,222,.3)';g.fillRect(0,i*p/4,p,10);g.fillStyle='rgba(50,34,16,.42)';g.fillRect(0,i*p/4+10,p,9)}g.fillStyle='rgba(50,34,16,.12)';for(let i=0;i<8;i++)g.fillRect(i*p/8,0,4,p)},1.7),
    pave:()=>tex(512,(g,p)=>{g.fillStyle='#6d666a';g.fillRect(0,0,p,p);const k=8,h=p/k;for(let y=0;y<k;y++)for(let x=-1;x<k;x++){const v=rnd()*34-17;g.fillStyle=`rgb(${150+v|0},${139+v|0},${143+v|0})`;g.fillRect(x*h+(y%2?h/2:0)+2,y*h+2,h-4,h-4)}grain(g,p,.06,1500)},3.6),
    brick:()=>tex(512,(g,p)=>{g.fillStyle='#4a382f';g.fillRect(0,0,p,p);const k=16,h=p/k,w=p/6;for(let y=0;y<k;y++)for(let x=-1;x<6;x++){const v=rnd()*34-17;g.fillStyle=`rgb(${124+v|0},${88+v*.8|0},${70+v*.7|0})`;g.fillRect(x*w+(y%2?w/2:0)+2,y*h+2,w-4,h-4)}},1.5),
    tile:()=>tex(256,(g,p)=>{g.fillStyle='#8b5a44';g.fillRect(0,0,p,p);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=rnd()*26-13;g.fillStyle=`rgb(${184+v|0},${122+v|0},${94+v|0})`;g.fillRect(x*p/4+2,y*p/4+2,p/4-4,p/4-4)}},1.3),
    lawn:()=>tex(512,(g,p)=>{g.fillStyle='#88a052';g.fillRect(0,0,p,p);for(let i=0;i<9000;i++){const v=rnd();g.fillStyle=`rgba(${v>.5?186:60},${v>.5?204:92},${v>.5?110:34},.2)`;g.fillRect(rnd()*p,rnd()*p,2,3+rnd()*4)}},6)};
  // Finished colours. o is see-through glass, e is a glow.
  const MAT={conc:{r:.9,tex:'conc'},block:{r:.95,tex:'block'},plast:{c:0xc9c5bd,r:.95},white:{c:0xfbfaf8,r:.6},warm:{c:0xfff1df,r:.7,e:0xffb060,k:.1},char:{c:0x55514f,r:.75},brick:{r:.85,tex:'brick'},tile:{r:.7,tex:'tile'},roof:{r:.6,m:.1,tex:'roof'},dark:{c:0x2b2e31,r:.45,m:.4},bron:{c:0x4b372b,r:.45,m:.3},glass:{c:0x54626b,r:.06,m:.85},rail:{c:0xa9c9cc,r:.05,m:.6,o:.34},wood:{r:.55,tex:'wood'},pave:{r:.95,tex:'pave'},lawn:{r:1,tex:'lawn'},lamp:{c:0xffd79a,r:.5,e:0xffb45c,k:1.3},
    leaf:{c:0x587d38,r:.9},pot:{c:0xb67a55,r:.8},tank:{c:0x34383b,r:.6},chair:{c:0x7a45a8,r:.8},cush:{c:0xe6dcc9,r:.9},carT:{c:0x23778c,r:.24,m:.45},carN:{c:0x24344f,r:.24,m:.45},carG:{c:0x2c5358,r:.24,m:.45},carW:{c:0xe6e8ea,r:.24,m:.3},carK:{c:0x565d58,r:.24,m:.45},rub:{c:0x1b1c1e,r:.8}};
  const cache={};
  const material=(name,y0,y1)=>{const d=MAT[name],map=d.tex?(cache[d.tex]??=TEX[d.tex]()):null,u={uReal:{value:0},uWork:{value:0},uY:{value:new T.Vector2(y0,Math.max(y1,y0+.01))},uOr:{value:C(0xff8838)},uPaper:{value:C(0xf6f6f5)}};
    const m=new T.MeshStandardMaterial({color:d.c?C(d.c):0xffffff,map,roughness:d.r,metalness:d.m||0,emissive:d.e?C(d.e):0,emissiveIntensity:d.k||0,envMapIntensity:name==='glass'||name==='rail'?1.15:d.m?.7:.24,transparent:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});m.userData=u;m.sheer=d.o||0;
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
      s.vertexShader='varying float vLy;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLy=position.y;');
      s.fragmentShader='varying float vLy;uniform float uReal,uWork;uniform vec2 uY;uniform vec3 uOr,uPaper;float kReal;\n'+s.fragmentShader
        .replace('#include <color_fragment>','float hh=clamp((vLy-uY.x)/(uY.y-uY.x),0.,1.);kReal=smoothstep(hh,hh+.08,uReal*1.08);float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,uOr*(.74+lum*.5),uWork);diffuseColor.rgb=mix(uPaper,diffuseColor.rgb,kReal);diffuseColor.rgb=mix(diffuseColor.rgb,uOr*1.5,4.*kReal*(1.-kReal)*step(.01,uReal)*step(uReal,.99));')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,roughnessFactor,kReal);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=kReal*(1.-uWork);')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=kReal*(1.-uWork);')};
    m.customProgramCacheKey=()=>'part'+(map?1:0);return m};
  const lineMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:C(0x2a2f34)},o:{value:0}},vertexShader:'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float o;varying float v;void main(){gl_FragColor=vec4(c,o*v);}'});

  /* geometry: S(stage, material, centre x y z, size w h d, pencil lines). Local z points out of the front door. */
  const TH=.4,CR=.95; // the white ribbon: thickness, and radius of its curves
  // From a high point on the left, down, along the balcony, and down again on the right.
  const ribbon=(xl,xr,y,ya,yb,t,grow=0)=>{const P=[[xl,ya,1,0]],K=14;for(let i=0;i<=K;i++){const a=Math.PI*(1+i/K/2);P.push([xl+CR+CR*Math.cos(a),y+CR+CR*Math.sin(a),-Math.cos(a),-Math.sin(a)])}for(let i=0;i<=K;i++){const a=Math.PI/2*(1-i/K);P.push([xr-CR+CR*Math.cos(a),y-CR+CR*Math.sin(a),Math.cos(a),Math.sin(a)])}P.push([xr,yb,1,0]);
    const o=k=>P.map(p=>[p[0]+p[2]*k,p[1]+p[3]*k]);return [o(t/2+grow),o(-t/2-grow)]};
  const slab=(pts,z,d)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:d,bevelEnabled:false}).translate(0,0,z);
  const turn=(g,x,y,z)=>g.rotateY(y).rotateX(x).rotateZ(z);
  const palm=(G,x,y,z,k,pot='pot')=>{G('s0',pot,new T.CylinderGeometry(.27*k,.19*k,.5*k,12).translate(x,y+.25*k,z));for(let i=0;i<13;i++){const a=i*2.4,u=.35+(i%4)*.24;G('s0','leaf',new T.SphereGeometry(1,7,4).scale(.52*k,.018,.085*k).translate(.5*k,0,0).rotateZ(u).rotateY(a).translate(x,y+.62*k+(i%3)*.09*k,z))}};
  const bush=(G,x,y,z,w,d,h)=>{const n=Math.max(3,Math.min(16,Math.round(w*d*6)));for(let i=0;i<n;i++)G('s0','leaf',new T.IcosahedronGeometry(h*(.42+rnd()*.3),1).translate(x+(rnd()-.5)*w,y+h*.35+rnd()*h*.2,z+(rnd()-.5)*d))};
  const car=(G,m,x,z,a)=>{const put=g=>turn(g,0,a,0).translate(x,.12,z),L=(p,d,b)=>{const q=new T.Shape;q.moveTo(...p[0]);q.splineThru(p.slice(1).map(v=>new T.Vector2(...v)));return new T.ExtrudeGeometry(q,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b*.6,bevelSegments:2,curveSegments:12}).translate(0,0,-d/2)};
    G('s0',m,put(L([[-2.15,.3],[-2.22,.72],[-2.05,1],[-1,1.04],[.9,.98],[1.95,.8],[2.2,.55],[2.12,.28],[0,.24],[-2.15,.3]],1.5,.16)));G('s0','glass',put(L([[-1.75,.98],[-1.1,1.42],[-.2,1.5],[.45,1.38],[1.15,.96],[0,.92],[-1.75,.98]],1.24,.16)));G('s0',m,put(new T.BoxGeometry(1.25,.05,1.3).translate(-.35,1.6,0)));
    for(const i of [-1.32,1.36])for(const j of [-1,1])G('s0','rub',put(new T.CylinderGeometry(.36,.36,.24,18).rotateX(Math.PI/2).translate(i,.3,j*.8)));
    for(const j of [-1,1]){G('s0','lamp',put(new T.BoxGeometry(.06,.1,.36).translate(2.2,.66,j*.55)))}};
  const chair=(G,x,y,z)=>{G('s0','chair',new T.BoxGeometry(.62,.1,.62).translate(x,y+.38,z));G('s0','chair',new T.BoxGeometry(.62,.8,.1).rotateX(-.28).translate(x,y+.78,z-.38));for(const i of [-1,1])G('s0','wood',new T.BoxGeometry(.06,.36,.6).translate(x+i*.3,y+.2,z));G('s0','cush',new T.BoxGeometry(.4,.34,.12).rotateX(-.3).translate(x,y+.62,z-.2))};
  const spec=b=>{
    const bays=BAYS[b],fl=FL[b],W=bays*BW,D=DP,x0=-W/2,top=BASE+fl*H,out=[],F=D/2,Z=F+BD,A=b==='A',far=A?-1:1,DK=A?1.55:1.15;
    const S=(s,m,x,y,z,w,h,d,l=1)=>out.push({s,m,b:[x,y,z,w,h,d],l}),G=(s,m,g,e)=>out.push({s,m,g,e});
    // The yard is laid out in the site's own directions, then turned to match the block.
    const Y=(s,m,x,y,z,w,h,d,l=1)=>A?S(s,m,x-AT.A[0],y,z-AT.A[2],w,h,d,l):S(s,m,z-AT.B[2],y,AT.B[0]-x,d,h,w,l),YG=(s,m,g)=>{const [X,,Q]=AT[b];G(s,m,A?g.translate(-X,0,-Q):g.translate(-X,0,-Q).rotateY(-ROT.B))};
    const YL=(s,m,g)=>YG(s,m,g);
    const win=(X,y,z,w,h,bars=1,fr='bron')=>{S('s7','glass',X,y,z-.04,w-.08,h-.08,.04,0);const t=.08;S('s7',fr,X-w/2+t/2,y,z,t,h,.14,0);S('s7',fr,X+w/2-t/2,y,z,t,h,.14,0);S('s7',fr,X,y+h/2-t/2,z,w,t,.14,0);S('s7',fr,X,y-h/2+t/2,z,w,t,.14,1);for(let i=1;i<=bars;i++)S('s7',fr,X-w/2+w*i/(bars+1),y,z,t,h,.13,1)};
    const wall=(x,y,z,w,h,d,c='white',s='s4')=>{S(s,'block',x,y,z,w,h,d);S('s8','plast',x,y,z,w+.04,h+.01,d+.04,0);S('s9',c,x,y,z,w+.08,h+.02,d+.08,0)};
    const X=k=>x0+k*BW,LV=f=>BASE+f*H-.2;
    /* foundation */
    S('s2','conc',0,.3,0,W+.5,.6,D+.5);S('s9','char',0,.34,-.1,W+.62,.56,D+.5,0);
    for(let k=0;k<=bays;k++)for(const z of [-1,1])S('s2','conc',X(k),.1,z*(F+.5),1,.2,.8);
    for(let k=0;k<bays;k++){const p=X(k)+4.35;for(let j=0;j<3;j++){S('s2','conc',p,.1+j*.17,Z+.75-j*.36,2.3,.2+j*.01,1.1);S('s8','tile',p,.12+j*.17,Z+.75-j*.36,2.34,.2+j*.01,1.14,0)}S('s2','conc',p,.27,F+BD/2,2.3,.54,BD+.4);S('s8','tile',p,.29,F+BD/2,2.34,.54,BD+.42,0)}
    /* frame */
    for(let k=0;k<=bays;k++)for(const z of [-1,0,1])S('s3','conc',X(k),BASE+fl*H/2,z*(F-.2),.38,fl*H,.38,2);
    for(let f=1;f<=fl;f++){S('s3','conc',0,BASE+f*H-.12,0,W+.1,.24,D,2);for(const z of [-1,1])S('s3','conc',0,BASE+f*H-.36,z*(F-.2),W,.26,.3)}
    S('s3','conc',0,top-.12,F+BD/2-.1,W,.24,BD-.3);
    /* the ribbons: raw concrete, then plaster, then white paint */
    for(let f=1;f<fl;f++)for(let k=0;k<bays;k++){const y=LV(f),up=f===fl-1,ya=up?top+1.3:k?LV(f+1)-CR:LV(f+1)+CR,yb=f===1?.02:k===bays-1?LV(f-1)-CR:LV(f-1)+CR;
      for(const [s,m,g] of [['s3','conc',0],['s8','plast',.02],['s9','white',.04]]){const [a,c]=ribbon(X(k),X(k+1),y,ya,yb,TH,g);G(s,m,slab([...a,...c.reverse()],F-.1,BD+.1+g),g?null:[a,c].flatMap(q=>[[0,1],[15,16],[q.length-2,q.length-1]].map(e=>e.map(i=>[...q[i],Z])).concat(q.slice(1,-2).map((p,i)=>[[...p,Z],[...q[i+2],Z]]).filter((_,i)=>i!==14))))}
      if(k||up)for(const [s,m,g] of [['s3','conc',0],['s9','white',.04]])if(k)S(s,m,X(k),y,F+BD/2-.06,.42+g,.42+g,BD+g,0);
      S('s8','tile',(X(k)+X(k+1))/2,y+TH/2+.04,F+BD/2-.05,BW-1.7,.05,BD-.1,0)}
    /* front, one home at a time */
    for(let k=0;k<bays;k++){const l=X(k),R=X(k+1),z=F-.12;
      for(let f=0;f<fl;f++){const y=BASE+f*H,h=H-.24;
        if(!f){wall(l+.6,y+h/2,z,.9,h,.2,'warm');wall(l+1.9,y+h/2,z,.4,h,.2,'warm');wall(l+3.15,y+h/2,z,.8,h,.2,'warm');wall(l+5.4,y+h/2,z,.9,h,.2,'warm');for(const p of [1.38,2.42]){wall(l+p,y+.3,z,.7,.6,.2,'warm');wall(l+p,y+h-.24,z,.7,.48,.2,'warm');win(l+p,y+1.48,z+.03,.68,1.8,0)}wall(l+4.25,y+h-.2,z,1.45,.4,.2,'warm');S('s7','wood',l+4.25,y+1.22,z,1.36,2.42,.1);S('s7','dark',l+4.75,y+1.2,z+.09,.05,.8,.05,0)}
        else{wall(l+.85,y+h/2,z,1.4,h,.2,'warm');wall(l+5.2,y+h/2,z,1.4,h,.2,'warm');wall(l+3.03,y+h-.2,z,2.98,.4,.2,'warm');win(l+3.03,y+1.23,z+.03,2.94,2.44,3)}}
      wall(R-TH/2-DK/2,(LV(1)-.15+top+1.05)/2,F+BD/2-.1,DK,top+1.05-LV(1)+.15,BD-.1,'char');
      const pw=BW-TH-DK;wall(l+TH/2+pw/2,top+.18,Z-.36,pw,1.5,.18,'white','s5');S('s5','conc',l+TH/2+pw/2,top+1,Z-.36,pw,.12,.3,0);
      for(let f=1;f<fl;f++){const y=BASE+f*H,g0=l+TH/2+.12,g1=R-TH/2-DK,w=g1-g0;S('s7','rail',(g0+g1)/2,y+.56,Z-.14,w,.86,.035,1);S('s7','dark',(g0+g1)/2,y+1.02,Z-.14,w,.045,.06,1);for(let i=0;i<=3;i++)S('s7','dark',g0+w*i/3,y+.5,Z-.14,.045,1,.045,0);
        S('s6','lamp',l+.62,y+2.15,F+.05,.16,.26,.1,0);if(f===fl-1){chair(G,l+2,y+.02,F+1.05);chair(G,l+3.5,y+.02,F+1.05)}else palm(G,l+1.5,y+.02,F+1,1.35)}
      S('s6','lamp',R-.02,2.1,Z+.09,.15,.24,.1,0);
      // the plant bed beside the steps
      S('s0','white',l+1.75,.3,Z+.75,2.5,.6,1.1,0);bush(G,l+1.75,.55,Z+.75,2.2,.8,.42);if(k%2)palm(G,l+1.2,.4,Z+.7,1.7,'leaf');else{for(let i=0;i<3;i++)G('s0','leaf',new T.IcosahedronGeometry(.42-i*.09,2).translate(l+1.1,1.25+i*.62,Z+.7));G('s0','wood',new T.CylinderGeometry(.05,.06,2,6).translate(l+1.1,1.3,Z+.7))}}
    /* back and ends */
    for(let f=0;f<fl;f++){const y=BASE+f*H,h=H-.24;wall(0,y+h/2,-F+.1,W-.3,h,.2);for(let k=0;k<bays;k++){win(X(k)+1.7,y+1.55,-F-.06,1.3,1.3,1);win(X(k)+4.4,y+1.55,-F-.06,1.3,1.3,1);if(k)S('s4','block',X(k),y+h/2,0,.2,h,D-.8)}}
    const E=W/2+.12,ez=(BD-.45)/2,ed=D+BD-.45;
    for(const q of [-1,1]){wall(q*E,BASE+fl*H/2,ez,.24,fl*H,ed);
      for(let f=1;f<=fl;f++)for(const o of [0,.42])S('s9','char',q*(E+.165),BASE+f*H-.5-o,ez,.01,.05,ed,0);
      // roof-level wall that rises with the roof
      const p=[[F+BD-.45,top],[F+BD-.45,top+1],[F-.4,top+1],[F-.4,top+.75],[-F-.1,top+2],[-F-.1,top]],mk=(t,g)=>slab(p.map(([a,c])=>[-a,c]),0,t).rotateY(Math.PI/2).translate(q*E-t/2,0,0);
      G('s5','block',mk(.24),p.map((a,i)=>[a,p[(i+1)%6]].map(v=>[q*(E+.12),v[1],v[0]])));G('s8','plast',mk(.28));G('s9','white',mk(.32))}
    wall(0,top+.95,-F-.02,W,1.9,.2,'white','s5');
    S('s4','block',far*(E+.27),BASE+(fl*H-.7)/2-.2,-.4,.3,fl*H-.5,3.1);S('s9','brick',far*(E+.3),BASE+(fl*H-.7)/2-.2,-.4,.36,fl*H-.48,3.16,0);S('s9','white',far*(E+.3),BASE+fl*H-.7,-.4,.46,.14,3.3,0);
    for(const o of [-1.2,1.2])S('s6','lamp',far*(E+.55),2.3,-.4+o,.1,.24,.15,0);
    /* roof */
    const zf=Z-.5,yf=top+.3,yb=top+1.65,v=[[-W/2,yf,zf],[W/2,yf,zf],[W/2,yb,-F+.05],[-W/2,yb,-F+.05]],n=v.map(p=>[p[0],p[1]-.16,p[2]]),q=(a,c,d,e)=>[a,c,d,a,d,e].flat(),g=new T.BufferGeometry;
    g.setAttribute('position',new T.Float32BufferAttribute([...q(...v),...q(n[3],n[2],n[1],n[0]),...q(n[0],n[1],v[1],v[0]),...q(n[2],n[3],v[3],v[2])],3));g.computeVertexNormals();G('s5','roof',g,[[0,1],[1,2],[2,3],[3,0]].map(e=>e.map(i=>v[i])));
    for(let i=0;i<=bays*2;i++){const x=x0+.1+i*(W-.2)/(bays*2);G('s5','wood',new T.BoxGeometry(.12,.22,D+BD-.9).rotateX(Math.atan2(yb-yf,zf+F)).translate(x,(yf+yb)/2-.3,(zf-F)/2))}
    /* services on the back wall */
    for(let f=0;f<fl;f++)for(let k=0;k<bays;k++){const p=X(k)+3.05,y=BASE+f*H+.75;S('s6','white',p,y,-F-.36,.95,.66,.4);S('s6','dark',p,y,-F-.57,.5,.5,.03,0)}
    for(let k=0;k<=bays;k++)S('s6','dark',X(k)+(k===bays?-.4:.4),BASE+fl*H/2,-F-.14,.11,fl*H,.11);
    /* the yard: ground, paving, fence, gate, tanks */
    const xl=-19.6,xr=20.4,zb=-24,zt=19.6,post=(x,z,h)=>{Y('s1','white',x,h/2,z,.5,h,.5);Y('s1','white',x,h+.06,z,.66,.14,.66,0)};
    if(A){Y('s1','lawn',(xl+3.4)/2,-.12,(zb+2)/2,3.4-xl,.2,2-zb);Y('s1','pave',-4.9,-.04,-2.4,16.6,.18,8.8,0);
      Y('s1','white',(xl+3.4)/2,1.05,zb,3.4-xl,2.1,.2);Y('s1','white',xl,1.05,(zb+2)/2,.2,2.1,2-zb);for(let i=0;i<=6;i++)post(xl,zb+i*4.33,2.4);
      const tx=-17,tz=-14.6;for(const i of [-1,1])for(const j of [-1,1])Y('s6','dark',tx+i*.95,2.5,tz+j*.6,.12,5,.12);for(const h of [1.7,3.4])for(const j of [-1,1])Y('s6','dark',tx,h,tz+j*.6,1.9,.07,.07,0);Y('s6','dark',tx,5.05,tz,2.5,.12,1.6);for(const i of [-1,1]){YL('s6','tank',new T.CylinderGeometry(.56,.6,1.3,24).translate(tx+i*.62,5.76,tz));YL('s6','tank',new T.CylinderGeometry(.18,.5,.24,24).translate(tx+i*.62,6.5,tz))}
      for(const [x,z,m] of [[-10.6,-3.2,'carK'],[-1,-4,'carK']])car((s,m,g)=>YG(s,m,g),m,x,z,Math.PI/2+.12);
      const Q=(s,m,g)=>YG(s,m,g);bush(Q,-17,.0,-8,3,1,.6);bush(Q,-16.6,0,-19.5,2.4,1.6,.9);bush(Q,-18.6,0,-3,.6,7,.5);palm(Q,-15.4,0,-10.6,2.2,'leaf')}
    else{Y('s1','lawn',(xl+xr)/2,-.12,(2+zt)/2,xr-xl,.2,zt-2);Y('s1','lawn',11.9,-.12,(zb+2)/2,17,.2,2-zb);Y('s1','pave',-6.6,-.04,10.4,20,.18,16.8,0);
      Y('s1','white',xl,1.05,(2+13)/2,.2,2.1,11);for(let i=0;i<3;i++)post(xl,3.5+i*4,2.4);Y('s1','white',xr,1.05,(zb+zt)/2,.2,2.1,zt-zb);Y('s1','white',11.9,1.05,zb,17,2.1,.2);
      for(let i=0;i<=8;i++){const x=-3.4+i*2.97;post(x,zt,1.75);if(i<8){Y('s1','white',x+1.48,.45,zt,2.5,.9,.22);for(let j=0;j<3;j++)Y('s1','bron',x+1.48,1.08+j*.22,zt,2.5,.12,.08,0)}}
      // gate house and gate
      Y('s1','white',-15.6,1.4,16.6,.24,2.8,5.6);Y('s1','white',-19.5,1.4,16.6,.24,2.8,5.6);Y('s1','white',-17.5,1.4,19.3,4,2.8,.24);Y('s1','dark',-17.5,1.5,19.44,1.5,1.1,.06,0);Y('s1','wood',-15.44,1.15,15.6,.06,2.1,1,0);Y('s1','white',-17.5,1.4,13.9,4,2.8,.24);Y('s1','roof',-17.5,2.6,16.6,3.7,.14,5.2,0);
      Y('s1','white',-12,1.55,zt,.6,3.1,.9);Y('s1','white',-5,1.55,zt,.6,3.1,.9);Y('s1','white',-8.5,3.2,zt,7.6,.5,1.2);for(let i=0;i<9;i++)Y('s1','bron',-8.5,.34+i*.29,zt,6.3,.22,.1,i%4?0:1);
      const Q=(s,m,g)=>YG(s,m,g);[[-3.6,-.6,'carW'],[-3.4,4.6,'carN'],[-3.8,10.2,'carG'],[-3.4,15.4,'carT']].forEach(([x,z,m],i)=>car(Q,m,x,z,(i%2?.1:-.08)));
      bush(Q,-18.5,0,8,.6,8,.55);for(const x of [6,10,14]){bush(Q,x,.1,18,1.1,.8,.5);palm(Q,x,.1,18,1.5,'leaf')}bush(Q,-1.6,0,18.2,1.6,1,.6)}
    const pin={s1:A?[-9,1,18]:[13,1.6,17],s2:[X(1),.5,Z],s3:[X(bays-1),BASE+H*fl*.55,Z],s4:[X(bays)-1,BASE+H*1.5,Z],s5:[0,top+1.4,0],s6:A?[-12,6.6,1.7]:[X(bays),3,Z],s7:[X(1)+3,BASE+H*1.4,Z],s8:[X(1),BASE+H*(fl-.6),Z],s9:[X(2),BASE+H*(fl-.6),Z],top:[A?4:0,top+1.9,A?-3:0]};
    return {out,pin};
  };
  const push=(o,e,ov,j=0)=>{const [p,q]=e,L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])||1,u=[0,1,2].map(i=>(q[i]-p[i])/L),J=()=>(rnd()-.5)*j,A=p.map((x,i)=>x+J()),B=q.map(x=>x+J());
    o.p.push(...A,...B);o.a.push(1,1);if(ov){const a=A.map((x,i)=>x-u[i]*ov),b=B.map((x,i)=>x+u[i]*ov);o.p.push(...a,...A,...B,...b);o.a.push(0,.8,.8,0)}};
  const boxEdges=([x,y,z,w,h,d])=>{const c=(i,j,k)=>[x+i*w/2,y+j*h/2,z+k*d/2],r=[];for(const a of [-1,1])for(const b of [-1,1])r.push([c(-1,a,b),c(1,a,b)],[c(a,-1,b),c(a,1,b)],[c(a,b,-1),c(a,b,1)]);return r};
  const segs=o=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(o.p,3));g.setAttribute('a',new T.Float32BufferAttribute(o.a,1));return g};
  const merge=gs=>{const P=[],N=[],U=[];for(let g of gs){g.normalizeNormals?.();g=g.index?g.toNonIndexed():g;const p=g.attributes.position.array,m=g.attributes.normal.array;for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2],a=Math.abs(m[i]),b=Math.abs(m[i+1]),c=Math.abs(m[i+2]);P.push(x,y,z);N.push(m[i],m[i+1],m[i+2]);if(b>a&&b>c)a>c?U.push(z,x):U.push(x,z);else a>c?U.push(z,y):U.push(x,y)}}
    const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g};
  const pins={},face={value:null};
  const build=()=>{
    for(const b of ['A','B']){const {out,pin}=spec(b),grp=new T.Group;grp.position.set(...AT[b]);grp.rotation.y=ROT[b];scene.add(grp);pins[b]=pin;
      for(const s of [...IDS,'s0']){const mine=out.filter(o=>o.s===s),by={},ln={p:[],a:[]},g=new T.Group;let y0=1e9,y1=-1e9;
        for(const o of mine){const geo=o.g||new T.BoxGeometry(o.b[3],o.b[4],o.b[5]).translate(o.b[0],o.b[1],o.b[2]);(by[o.m]??=[]).push(geo);geo.computeBoundingBox();y0=Math.min(y0,geo.boundingBox.min.y);y1=Math.max(y1,geo.boundingBox.max.y);
          if(o.b&&o.l){const big=Math.max(o.b[3],o.b[4],o.b[5]),ov=big>8?1.5:big>2?.55:.12;for(const e of boxEdges(o.b)){push(ln,e,ov);if(o.l>1)push(ln,e,ov*1.5,.13)}}
          if(o.e)for(const e of o.e){const [p,q]=e,L=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);push(ln,e,L>3?1.2:0);if(L>5)push(ln,e,2,.2)}}
        const ms=Object.entries(by).map(([m,gs])=>{const x=new T.Mesh(merge(gs),material(m,y0,y1));x.castShadow=x.receiveShadow=true;x.userData={s,b};g.add(x);return x}),l=new T.LineSegments(segs(ln),lineMat());l.renderOrder=3;g.add(l);grp.add(g);parts.push({s,b,g,ms,l,o:0,e:0,real:0,work:0})}}
    // Drawing grid on the ground, and pale neighbours that fade out.
    const gr={p:[],a:[]},at=(b,x,z)=>b==='A'?[AT.A[0]+x,.09,AT.A[2]+z]:[AT.B[0]-z,.09,AT.B[2]+x];for(const b of ['A','B']){const W=BAYS[b]*BW,e=b==='A'?-1:1;for(const z of [-1,0,1])push(gr,[at(b,e*(W/2+1),z*(DP/2-.2)),at(b,e*(W/2+11),z*(DP/2-.2))],4);for(const z of [-1,0,1])ring(gr,...at(b,e*(W/2+16),z*(DP/2-.2)).filter((_,i)=>i!==1))}
    const L=new T.LineSegments(segs(gr),lineMat());L.material.uniforms.o.value=.2;L.renderOrder=1;scene.add(L);
    face.value=new T.Vector2(-.58,.81);
    const cm=new T.MeshStandardMaterial({color:C(0xf3f4f5),roughness:1,envMapIntensity:.24,transparent:true});cm.onBeforeCompile=s=>{s.uniforms.uF=face;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');s.fragmentShader='varying vec3 vW;uniform vec2 uF;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.a*=.62*(1.-smoothstep(34.,70.,length(vW.xz)))*(1.-smoothstep(4.,22.,dot(vW.xz,uF)));if(diffuseColor.a<.01)discard;')};
    const gs=[];for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){const x=i*13+(rnd()-.5)*4,z=j*13+(rnd()-.5)*4,r=Math.hypot(x,z);if(r<39||r>84||rnd()<.2)continue;const h=2.5+rnd()*5*(r>46?1.4:.8),w=6+rnd()*4,d=5+rnd()*4;gs.push(new T.BoxGeometry(w,h,d).translate(x,h/2,z));if(rnd()>.5)gs.push(new T.BoxGeometry(w*.5,h*.4,d*.6).translate(x+w*.2,h*1.2,z))}
    const city=new T.Mesh(merge(gs),cm);city.renderOrder=-1;scene.add(city);
    const tg=[],wood=[];for(const [x,z,r] of [[-24,-20,2],[-23.4,-12,1.5],[-25,-3,1.7],[-23.6,8,1.2],[24.6,-18,2.2],[24.4,-6,1.6],[25.6,4,2.1],[24,14,1.4],[9,-27.6,2],[16,-28,1.6],[-12,-28,1.8],[-3,-27.4,1.3],[17.6,-19,1.5],[8.6,-15,1.2]]){const y=r*1.5+.9;for(const [a,b2,c,k] of [[0,0,0,1],[.5,-.25,.3,.7],[-.45,-.2,-.3,.72],[.1,.45,-.1,.68]]){const g=new T.SphereGeometry(r*k,16,11),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),f=1+.07*Math.sin(X*5+x)*Math.sin(Y*6+z)*Math.cos(Z*5)+.05*Math.sin(X*13)*Math.sin(Z*12+Y*9);p.setXYZ(i,X*f,Y*f,Z*f)}g.computeVertexNormals();tg.push(g.translate(x+a*r,y+b2*r,z+c*r))}wood.push(new T.CylinderGeometry(.09,.14,y,8).translate(x,y/2,z))}
    for(const [g,c] of [[tg,0x8fa673],[wood,0xb9ada0]]){const m=new T.Mesh(merge(g),new T.MeshStandardMaterial({color:C(c),roughness:1,envMapIntensity:.24}));m.castShadow=m.receiveShadow=true;scene.add(m)}
  };
  const ring=(o,x,z)=>{for(let i=0;i<24;i++){const a=i/12*Math.PI,b=(i+1)/12*Math.PI;o.p.push(x+Math.cos(a)*.9,.02,z+Math.sin(a)*.9,x+Math.cos(b)*.9,.02,z+Math.sin(b)*.9);o.a.push(1,1)}};

  const stateOf=(s,b)=>mode==='done'?'done':mode==='step'?(IDS.indexOf(s)<at?'done':IDS.indexOf(s)===at?'doing':'todo'):states[s]?.[b]||'todo';
  const target=p=>{
    const st=stateOf(p.s,p.b),f=hover||opt.focus,skin=p.s==='s8'||p.s==='s9',begun=mode==='done'||mode==='step'||IDS.some(s=>stateOf(s,p.b)!=='todo');
    // Cars, plants and furniture arrive once a block is painted.
    if(p.s==='s0')return {o:stateOf('s9',p.b)==='done'&&!f&&!exTo&&shown.includes(p.b)?1:0,e:0,real:1,work:0};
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
    const V=Math.max(two?17.5:15,(two?27:19)/(a*fw))*(1+ex*.42)/zoom,R=V/Math.tan(cam.fov*Math.PI/360),c=two?[.4,3,-2.2]:[AT[shown[0]][0]-(shown[0]==='B'?1.5:0),4,AT[shown[0]][2]+(shown[0]==='A'?1.5:0)];
    face.value.set(Math.sin(yaw),Math.cos(yaw));cam.aspect=a;cam.position.set(c[0]+Math.sin(yaw)*Math.cos(el)*R,c[1]+ex*6.2+Math.sin(el)*R,c[2]+Math.cos(yaw)*Math.cos(el)*R);cam.lookAt(c[0],c[1]+ex*6.2,c[2]);
    cam.near=Math.max(1,R-120);cam.far=R+140;cam.setViewOffset(w,h,-sx*w+jx,-sy*h+jy,w,h);cam.updateMatrixWorld();
  };
  const v3=()=>new T.Vector3,UP={x:0,y:1,z:0};
  const pin=()=>{if(!opt.pins)return;const w=host.clientWidth,h=host.clientHeight,v=v3();for(const p of opt.pins){const q=pins[p.b][p.s||'top'],o=AT[p.b],s=p.s;v.set(q[0],q[1]+(s?ex*LIFT[s]:ex*LIFT.s5),q[2]+(s?ex*(PUSH[s]||0):0)).applyAxisAngle(UP,ROT[p.b]);v.x+=o[0];v.z+=o[2];v.project(cam);const x=(v.x+1)/2*w,y=(1-v.y)/2*h;p.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;p.el.style.opacity=rise<1?Math.max(0,rise*5-4):1}};
  const lights=(a,b,c,d)=>{sun.position.set(-26+a*4.5,38+b*4.5,30+a*4.5);if(c==null){sky.position.set(-6,60,4);sky.intensity=.32;hemi.intensity=.44}else{const r=Math.sqrt(c),t=d*6.2832;sky.position.set(60*r*Math.cos(t),60*Math.sqrt(1-c)+.5,60*r*Math.sin(t));sky.intensity=.6;hemi.intensity=.14}};
  const draw=(q,rt)=>{quad.material=q;ren.setRenderTarget(rt);ren.render(qs,qcam)};
  const show=w=>{Q.out.uniforms.w.value=w;draw(Q.out,null)};
  const Q={};
  const frac=x=>x-Math.floor(x);
  const frame=t=>{raf=0;if(!host?.isConnected)return;
    const raw=t-(last||t-16),dt=Math.min(110,raw);last=t;const k=still.matches?1:1-Math.pow(.003,dt/1000),lin=still.matches?1:dt/1100;let busy=dirty;dirty=false;
    const near=(a,b,z=.0015)=>{const m=a+(b-a)*k;if(Math.abs(b-m)>z){busy=true;return m}return b},go1=(a,b)=>{if(a===b)return a;busy=true;return a<b?Math.min(b,a+lin):Math.max(b,a-lin)};
    yaw=near(yaw,yawTo);ex=near(ex,exTo);zoom=near(zoom,opt.zoom||1);sx=near(sx,opt.shift?.[0]||0);sy=near(sy,opt.shift?.[1]||0);el=near(el,opt.el||.34);
    if(rise<1){rise=still.matches?1:Math.min(1,rise+dt/2200);busy=true}
    for(const p of parts){const g=target(p),i=p.s==='s0'?9:IDS.indexOf(p.s),q=Math.max(0,Math.min(1,rise*2.4-i*.15-.1)),z=1-Math.pow(1-q,4),pen=Math.min(1,rise*3.2-i*.09);
      p.o=near(p.o,g.o*z);p.e=near(p.e,g.e*Math.max(0,pen));p.real=rise<.45+i*.05?0:go1(p.real,g.real);p.work=near(p.work,g.work);
      const vis=p.o>.012;for(const m of p.ms){m.visible=vis;const u=m.material.userData;u.uReal.value=p.real;u.uWork.value=p.work;const sh=m.material.sheer*p.real*(1-p.work);m.material.opacity=p.o*(sh?1-sh*(1-.34)/.34:1);const solid=p.o>.97&&!sh;m.material.depthWrite=solid;m.castShadow=p.o>.45&&!sh;m.renderOrder=solid?0:2}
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
  const pick=e=>{const r=canvas.getBoundingClientRect(),v=new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),c=new T.Raycaster;place();c.setFromCamera(v,cam);return c.intersectObjects(parts.filter(p=>shown.includes(p.b)&&p.s!=='s1'&&p.s!=='s0'&&p.o>.05).flatMap(p=>p.ms))[0]?.object.userData};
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
      hemi=new T.HemisphereLight(0xffffff,C(0xc3c9ce),.5);sun=new T.DirectionalLight(C(0xfff3e4),.84);sky=new T.DirectionalLight(C(0xe9f1fa),.3);scene.add(hemi,sun,sky);
      for(const l of [sun,sky]){l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-46,right:46,top:42,bottom:-42,near:1,far:150});l.shadow.bias=-.0006;l.shadow.normalBias=.05}
      const g=new T.Mesh(new T.PlaneGeometry(500,500),new T.ShadowMaterial({opacity:.3,color:C(0x222b36)}));g.rotation.x=-Math.PI/2;g.position.y=-.25;g.receiveShadow=true;g.renderOrder=-2;scene.add(g);
      build();tip=document.createElement('div');tip.className='tip';tip.hidden=true;ro=new ResizeObserver(size);canvas.setAttribute('aria-hidden','true');listen();return true},
    mount(e,o){const s=JSON.stringify([o.focus,o.shift,o.zoom,o.el,o.fit]);opt=o;if(host!==e||!canvas.isConnected){ro.disconnect();host=e;e.prepend(canvas);e.append(tip);tip.hidden=true;hover=null;ro.observe(e)}size();if(s!==key){key=s;wake()}else if(rise>=1&&W0){place();pin()}},
    set(st,sh){const k=JSON.stringify([st,sh]);states=st;shown=sh;if(k!==Scene.k){Scene.k=k;wake()}},
    hover(s){hover=s;wake()}, look(m,n){mode=m==='done'||m==='step'?m:'today';at=n||0;exTo=+(m==='apart');wake()}, turn(d){yawTo+=d;wake()}, face(y){yawTo=y;wake()}, settled:()=>rise>=1&&(n>=SAMPLES||!hq)
  };
})();
