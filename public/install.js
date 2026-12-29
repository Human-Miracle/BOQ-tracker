// Makes the site installable, and shows people how to install it on the device they are holding.
{
const ua=navigator.userAgent, ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};
const inApp=()=>navigator.standalone===true||['standalone','fullscreen','minimal-ui','window-controls-overlay'].some(m=>matchMedia(`(display-mode:${m})`).matches);
const ios=/iPhone|iPad|iPod/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1, android=/Android/.test(ua);
// WhatsApp, Facebook and similar open links in their own small browser, which cannot install anything.
const boxed=/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Line\/|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|Twitter|GSA\/|; wv\)/.test(ua);
const mac=/Macintosh/.test(ua)&&!ios, safari=/Safari/.test(ua)&&!/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\//.test(ua), fox=/Firefox/.test(ua);
const sam=/SamsungBrowser/.test(ua);
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));

let ask=null, tab=ios?'iphone':android?'android':'computer';
const P={share:'M12 15V3.5M8 7l4-4 4 4M7 11H5v10h14V11h-2',plus:'M4 4h16v16H4zM12 8.5v7M8.5 12h7',dots:'M12 5.5h.01M12 12h.01M12 18.5h.01',row:'M5.5 12h.01M12 12h.01M18.5 12h.01',menu:'M4 7h16M4 12h16M4 17h16',down:'M12 4v11M7 10l5 5 5-5M5 20h14',home:'M4 11l8-7 8 7v9H4z',ok:'M5 12.5l4.6 4.6L19 7.5',link:'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500',screen:'M3 5h18v11H3zM8 20h8'};
const S=(i,t,m='')=>`<li><i class="${i==='dots'||i==='row'?'dt':''}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[i]}"/></svg></i><span><b>${t}</b>${m?`<small>${m}</small>`:''}</span></li>`;
const steps=()=>{
  if(boxed&&tab!=='computer')return [`<p class="note">This link opened inside another app, which cannot install it. Open it in ${tab==='iphone'?'Safari':'Chrome'} first.</p>`,
    S('row','Tap the menu button','Usually three dots, at the top or bottom of the screen.')+S('link',`Choose “Open in ${tab==='iphone'?'Safari':'browser'}”`,`If you cannot see it, copy the link below and paste it into ${tab==='iphone'?'Safari':'Chrome'}.`)+S('down','Follow the steps you see there','This guide opens again with the right steps.'),'<button class="p" data-in="copy">Copy the link</button>'];
  if(tab==='iphone')return ['',S('share','Tap the Share button','A square with an arrow pointing up. If you cannot see it, tap the three dots first.')+S('plus','Choose “Add to Home Screen”','Scroll down the list to find it. It may be under “More”.')+S('ok','Tap “Add”','If you see “Open as Web App”, leave it switched on.')+S('home','Open it from your Home Screen','Sign in once more there. Your entries are in your account.'),''];
  if(tab==='android')return ask?['',S('down','Tap “Install app” below','Your phone asks you to confirm.')+S('ok','Tap “Install”')+S('home','Open it from your home screen','It is also in your list of apps.'),'<button class="p" data-in="go">Install app</button>']
    :['',(sam?S('menu','Tap the menu button','Three lines, at the bottom of the screen.')+S('plus','Choose “Add page to”, then “Home screen”'):S('dots','Tap the menu button','Three dots, at the top right in Chrome.')+S('plus','Choose “Install app” or “Add to Home screen”'))+S('ok','Tap “Install” or “Add”')+S('home','Open it from your home screen','It is also in your list of apps.'),''];
  if(ask)return ['',S('down','Press “Install app” below','Your browser asks you to confirm.')+S('ok','Press “Install”')+S('screen','Open it like any other app','It gets its own window and icon.'),'<button class="p" data-in="go">Install app</button>'];
  if(mac&&safari)return ['',S('share','Open the File menu, or press the Share button')+S('plus','Choose “Add to Dock”')+S('ok','Press “Add”')+S('screen','Open it from your Dock','Sign in once more there.'),''];
  return [fox?'<p class="note">Firefox on a computer may not be able to install it. Open this link in Chrome or Edge.</p>':'',S('down','Find the install button','In Chrome or Edge, it is at the right of the address bar: a small screen with an arrow.')+S('ok','Press “Install”','You can also find it in the browser menu, under “Save and share” or “Apps”.')+S('screen','Open it like any other app','It gets its own window and icon.'),fox?'<button class="p" data-in="copy">Copy the link</button>':''];
};
const dlg=document.getElementById('insDlg'), body=document.getElementById('insB');
const draw=()=>{const [note,list,btn]=steps();body.innerHTML=`<div class="seg" role="group" aria-label="Your device">${[['iphone','iPhone'],['android','Android'],['computer','Computer']].map(([k,t])=>`<button type="button" data-dev="${k}" aria-pressed="${tab===k}">${t}</button>`).join('')}</div>${note}<ol class="ins">${list}</ol><div class="act">${btn}<button type="button" data-in="later">Not now</button><button type="button" class="q" data-in="never">Don’t show this again</button></div>`};
const show=()=>{if(dlg.open)return;draw();dlg.showModal();document.getElementById('insT').focus()};
const DAY=864e5, due=()=>!inApp()&&!ls.get('ins-done')&&+(ls.get('ins-later')||0)<Date.now();
const later=()=>ls.set('ins-later',Date.now()+7*DAY);
const go=async()=>{const p=ask;if(!p)return;ask=null;p.prompt();const r=await p.userChoice.catch(()=>({}));if(r.outcome==='accepted'){ls.set('ins-done','1');dlg.close()}else draw()};
dlg.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.in;e.stopPropagation();
  if(b.dataset.dev){tab=b.dataset.dev;draw();body.querySelector(`[data-dev=${tab}]`).focus()}
  else if(k==='go')go();
  else if(k==='copy'){try{await navigator.clipboard.writeText(location.origin+'/');b.textContent='Link copied'}catch{b.outerHTML=`<input readonly aria-label="Link to copy" value="${location.origin}/">`}}
  else if(k==='never'){ls.set('ins-done','1');dlg.close()}
  else{later();dlg.close()}});
dlg.addEventListener('cancel',later);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;
  // The browser only offers this when the app is not installed, so an old "installed" mark is out of date.
  if(ls.get('ins-done')==='app')ls.set('ins-done','');if(dlg.open)draw()});
addEventListener('appinstalled',()=>{ask=null;ls.set('ins-done','app');if(dlg.open)dlg.close();btns()});
const btns=()=>{for(const b of document.querySelectorAll('[data-install]'))b.hidden=inApp()};
document.addEventListener('click',e=>{if(e.target.closest('[data-install]')){tab=ios?'iphone':android?'android':'computer';show()}});
btns();if(inApp())ls.set('ins-done','app');
if(due())setTimeout(()=>{if(due()&&!document.querySelector('dialog[open]'))show()},1400);
}
