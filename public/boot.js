// Runs first: finds out who is signed in, shows the sign-in card if nobody is,
// then loads the bills and the rest of the app.
const Net={
  user:null,
  async call(url,o={}){let r;try{r=await fetch(url,{credentials:'same-origin',...o})}catch{throw {code:'unavailable',message:'You seem to be offline. Check your connection and try again.'}}
    const d=await r.json().catch(()=>null);if(r.ok&&d)return d;
    if(r.status===401&&d?.code==='signed-out'&&Net.user)Gate.again();
    throw {code:d?.code||'unavailable',message:d?.error||'The site did not answer. Try again in a moment.'}},
  get:u=>Net.call(u),
  send:(u,method,b)=>Net.call(u,{method,headers:{'content-type':'application/json'},body:JSON.stringify(b)}),
};
const load=src=>new Promise((y,n)=>{const s=document.createElement('script');s.src=src;s.onload=y;s.onerror=()=>n({message:'Part of the app did not load. Check your connection and try again.'});document.body.append(s)});
const Gate={
  card(kind,fixed=''){
    const T={login:['Welcome back','Sign in to see your prices, stages and spending.','Sign in'],join:['Create your account','You need the sign-up code you set in Vercel. Give it only to people who should see your prices.','Create account'],reset:['Set a new password','Use the sign-up code from Vercel. This signs you out everywhere else.','Save and sign in']}[kind];
    const f=(id,l,a,h='')=>`<label for="g-${id}">${l}<input id="g-${id}" name="${id}" required ${a}>${h?`<small>${h}</small>`:''}</label>`;
    return `<form class="gate glass" data-kind="${kind}" novalidate><h1>${T[0]}</h1><p class="m">${T[1]}</p>
    ${kind==='join'?f('name','Your name','autocomplete="name"'):''}${f('email','Email',`type="email" autocomplete="username" inputmode="email" ${fixed?`value="${fixed.replace(/[&"<]/g,'')}"`:''}`)}
    ${f('password',kind==='reset'?'New password':'Password',`type="password" autocomplete="${kind==='login'?'current':'new'}-password"`,kind==='login'?'':'At least 10 characters')}
    ${kind==='login'?'':f('code','Sign-up code','autocomplete="off" autocapitalize="off" spellcheck="false"')}
    <p class="err" role="alert"></p><button class="p">${T[2]}</button>
    <div class="act">${kind==='login'?'<button type="button" class="q" data-gate="join">Create an account</button><button type="button" class="q" data-gate="reset">Forgot password?</button>':'<button type="button" class="q" data-gate="login">Sign in instead</button>'}</div></form>`},
  // Fills `el` with the card, and resolves once somebody is signed in.
  run(el,kind,fixed){return new Promise(done=>{
    const show=k=>{const email=el.querySelector('#g-email')?.value||fixed;el.innerHTML=Gate.card(k,email||'');el.querySelector(email&&k==='login'?'#g-password':'input').focus({preventScroll:true})};
    show(kind);
    el.onclick=e=>{const k=e.target.closest('[data-gate]')?.dataset.gate;if(k)show(k)};
    el.onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('.p'),err=f.querySelector('.err');err.textContent='';
      const v=Object.fromEntries(new FormData(f)),miss=[...f.querySelectorAll('input')].find(i=>!i.value.trim());
      if(miss){err.textContent=`Fill in: ${miss.labels[0].firstChild.textContent.toLowerCase()}.`;miss.focus();return}
      b.disabled=true;
      try{Net.user=(await Net.send('/api/session','POST',{kind:f.dataset.kind,...v})).user;done()}
      catch(x){err.textContent=x.message;b.disabled=false;f.querySelector({password:'#g-password',code:'#g-code',email:'#g-email',taken:'#g-email'}[x.code])?.focus()}};
  })},
  // The session ended while the app was open: sign in on top, so nothing typed is lost.
  open:false,
  async again(){if(this.open)return;this.open=true;const d=document.createElement('dialog');d.className='gd';d.setAttribute('aria-label','Sign in again');d.oncancel=e=>e.preventDefault();document.body.append(d);d.showModal();
    const was=Net.user.email;await Gate.run(d,'login',was);d.remove();this.open=false;if(Net.user.email!==was)location.reload()},
  frame(html){document.body.classList.add('locked');document.getElementById('main').innerHTML=`<div class="dash one lock"><div class="scene" id="scene"></div><div class="lk">${html}</div></div>`;Gate.model()},
  // The finished homes, turning slowly behind the card.
  async model(){try{await Promise.all([self.THREE||load('vendor/three.min.js'),self.SceneIn||load('scene.js').then(()=>self.SceneIn=true)])}catch{return}
    const el=document.getElementById('scene');if(!el||!document.body.classList.contains('locked')||!Scene.start())return;
    const wide=innerWidth>900;Scene.set({},['A','B']);Scene.look('done');Scene.mount(el,{zoom:wide?.72:.9,el:.3,shift:wide?[.16,.05]:[0,.02]})},
};
(async()=>{
  const wait=setTimeout(()=>{document.getElementById('status').textContent='Opening your project…'},900),done=()=>{clearTimeout(wait);document.getElementById('status').textContent=''};
  const note=(h,p,btn='')=>{done();Gate.frame(`<div class="gate glass"><h1>${h}</h1>${p}${btn}</div>`)};
  let s;
  try{s=await Net.get('/api/session')}catch(e){note('Can’t open your project',`<p>${e.message}</p>`,'<button class="p" onclick="location.reload()">Try again</button>');return}
  if(s.mode==='setup'){note('One step left',s.missing==='code'
    ?'<p>The database is connected. Now add the sign-up code:</p><ol><li>In Vercel, open this project, then Settings, then Environment Variables.</li><li>Add <b>SIGNUP_CODE</b> with a code of at least 8 characters.</li><li>Redeploy from the Deployments page, then reload this page.</li></ol>'
    :'<p>The sign-up code is set. Now connect the database:</p><ol><li>In Vercel, open this project, then Storage.</li><li>Create a Neon database and connect it to this project.</li><li>Redeploy from the Deployments page, then reload this page.</li></ol>','<button class="p" onclick="location.reload()">Reload</button>');return}
  if(s.mode==='account'){
    if(s.user)Net.user=s.user;
    else{done();Gate.frame('');await Gate.run(document.querySelector('.lk'),s.first?'join':'login')}
  }
  try{
    await load('/api/plan');await load('calc.js');await load('store.js');if(!self.SceneIn){await load('scene.js');self.SceneIn=true}
    done();if(document.body.classList.contains('locked')&&Scene.ok())Scene.look('today');
    document.body.classList.remove('locked');await load('app.js');if(!self.THREE)load('vendor/three.min.js').then(()=>self.sceneReady?.(),()=>{});
  }catch(e){note('Can’t open your project',`<p>${e.message}</p>`,'<button class="p" onclick="location.reload()">Try again</button>')}
})();
