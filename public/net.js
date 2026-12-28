/* آریا پیوند: اتصال ظاهر برنامه به سرور + تماس و گفتگوی صوتی */
(()=>{
'use strict';
const q=s=>document.querySelector(s),app=q('#app');
const el=(tag,attrs={},html='')=>{const e=document.createElement(tag);Object.assign(e,attrs);e.innerHTML=html;return e};
const ls={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};

document.head.append(el('style',{},`
.who{font-size:12px;font-weight:700;color:#7dd3fc}
body.winter main .b.in .who{color:#2563a8}
body.readonly main footer,body.readonly #pad{display:none!important}
body.readonly main>#msgs{padding-bottom:20px}
#top>#save{display:none}
#top>button[hidden]{display:none}
#live{justify-content:space-between;align-items:center;cursor:pointer}
#auth,#ask,#ring-in,#call{position:fixed;inset:0;z-index:40;display:grid;place-content:center;justify-items:center;gap:10px;padding:16px;background:linear-gradient(#0b1f42f7,#14335ef7)}
#auth form,#ask form{display:grid;gap:10px;width:min(320px,88vw)}
#auth input,#ask input{padding:11px 14px;border-radius:14px;background:#ffffff1a;border:1px solid #e0f2fe55;outline:0;width:100%}
#auth button,#ask button,.big-btn{padding:11px 18px;border-radius:14px;background:#2563eb;color:#fff;font-weight:700}
#auth .alt,#ask .alt{background:none;font-weight:400;color:#cfe3ff}
#auth p{color:#ffb4b4;min-height:1.7em;text-align:center;font-size:13px}
#call{z-index:35;place-content:stretch;justify-items:stretch;grid-template-rows:auto minmax(0,1fr) auto;padding:12px 10px calc(14px + env(safe-area-inset-bottom,0px))}
#call header{justify-content:space-between;padding:4px 8px}
#call header b{display:block}#call header small{color:#cfe3ff}
#tiles{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(150px,45%),1fr));grid-auto-rows:minmax(130px,1fr);overflow:auto}
#tiles.two{grid-template-columns:1fr}
.tile{position:relative;border-radius:20px;overflow:hidden;background:#0a1730;border:1px solid #e0f2fe33}
.tile video{width:100%;height:100%;object-fit:cover}
.tile.screen video{object-fit:contain}
.tile .face{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;font-size:44px;font-weight:900;background:radial-gradient(circle,#1d4a84,#0a1730)}
.tile.cam .face{display:none}
.tile .tag{position:absolute;bottom:6px;right:8px;left:8px;display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px}
.tile .tag span{background:#000a;border-radius:10px;padding:0 8px}
.tile .tag button{background:#2563eb;border-radius:10px;padding:1px 8px}
#ctl{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
#ctl button{width:58px;height:58px;border-radius:50%;background:#ffffff22;font-size:23px}
#ctl button.off{background:#e0f2fe;color:#000}
#ctl button.end,.red{background:#e5484d!important}
.green{background:#16a34a!important}
#pill{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:36;background:#16a34a;color:#fff;padding:5px 18px;border-radius:20px;font-size:13px;white-space:nowrap}
#ring-in{z-index:41}#ring-in .row2{display:flex;gap:40px;margin-top:40px}#ring-in .row2 button{width:68px;height:68px;border-radius:50%;font-size:28px}
`));

/* ---------- اتصال ---------- */
let ws,me=null,token=null,refreshToken=ls.get('najva_rt'),ready=false,retry=1000,savedId=null,ice=[];
const srv=new Map();      // کلید محلی -> اطلاعات گفتگو از سرور
const shadow=new Map();   // کلید محلی -> Map(id -> وضعیتی که سرور می‌داند)
const made=new Set(),outbox=[],typing=new Map(),joinCode=new URLSearchParams(location.search).get('join');
const toKey=id=>id===savedId?'s':id, toId=k=>k==='s'?savedId:k;
const raw=o=>{if(ws?.readyState===1)ws.send(JSON.stringify(o))};
const tx=o=>{if(ready&&ws.readyState===1)raw(o);else outbox.push(o)};
const op=(a,k,extra={})=>tx({a,c:toId(k),...extra});

function connect(first){
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
  ws.onopen=()=>{retry=1000;if(first)raw(first);else if(refreshToken)raw({a:'auth',refresh_token:refreshToken});else showAuth()};
  ws.onmessage=e=>on[JSON.parse(e.data).e]?.(JSON.parse(e.data));
  ws.onclose=()=>{const was=ready;ready=false;cleanupCall();q('#ring-in')?.remove();if(was)note('اتصال قطع شد؛ در حال تلاش دوباره…');setTimeout(()=>connect(),retry);retry=Math.min(retry*2,15000)};
}

/* ---------- ورود و تأیید ایمیل ---------- */
function showAuth(msg=''){
  let o=q('#auth');
  if(!o){
    o=el('div',{id:'auth'},`<h2>نجوا</h2><p class="sub">برای ورود یا ساخت حساب، ایمیلت را وارد کن.</p>
<form>
<input name="email" type="email" placeholder="آدرس ایمیل" autocomplete="email" dir="ltr" required>
<input name="u" placeholder="نام کاربری انگلیسی" autocomplete="username" dir="ltr" maxlength="20" hidden>
<input name="name" placeholder="نام نمایشی" maxlength="30" hidden>
<input name="p" type="password" placeholder="رمز عبور (حداقل ۸ نویسه)" autocomplete="current-password" dir="ltr" required>
<input name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="کد ۶ رقمی ایمیل" maxlength="6" dir="ltr" hidden>
<button class="primary">ورود</button>
<button type="button" class="alt">حساب نداری؟ ثبت‌نام کن</button>
</form><p class="status" aria-live="polite"></p>`);
    document.body.append(o);
    const f=o.querySelector('form'),status=o.querySelector('.status'),alt=o.querySelector('.alt');
    let mode='login',pendingEmail='';
    const paint=()=>{
      f.elements.u.hidden=mode!=='register';f.elements.name.hidden=mode!=='register';
      f.elements.code.hidden=mode!=='verify';f.elements.p.hidden=mode==='verify';
      f.elements.email.readOnly=mode==='verify';f.elements.p.required=mode!=='verify';f.elements.u.required=mode==='register';f.elements.code.required=mode==='verify';
      f.querySelector('.primary').textContent=mode==='register'?'ارسال کد تأیید':mode==='verify'?'تأیید ایمیل و ورود':'ورود';
      alt.textContent=mode==='login'?'حساب نداری؟ ثبت‌نام کن':mode==='register'?'حساب داری؟ وارد شو':'بازگشت به ورود';
      status.textContent=mode==='verify'?'کد ارسال‌شده به '+pendingEmail+' را وارد کن.':msg;
    };
    alt.onclick=()=>{
      if(mode==='verify'){mode='login';f.elements.email.readOnly=false}
      else mode=mode==='login'?'register':'login';
      msg='';paint();
    };
    f.onsubmit=e=>{
      e.preventDefault();status.textContent='در حال بررسی…';
      const email=f.elements.email.value.trim().toLowerCase(),p=f.elements.p.value;
      const m=mode==='register'?{a:'register',email,u:f.elements.u.value,p,name:f.elements.name.value}:
        mode==='verify'?{a:'verify',email:pendingEmail,code:f.elements.code.value}:{a:'login',email,p};
      if(ws?.readyState===1)raw(m);else status.textContent='اتصال به سرور برقرار نیست؛ دوباره تلاش کن.';
    };
    o._setVerify=email=>{pendingEmail=email;f.elements.email.value=email;mode='verify';msg='';paint()};
    o._setMessage=t=>{status.textContent=t};
    paint();
  }else if(msg)o._setMessage?.(msg);
  o.hidden=false;
}
function ask(title,hint){return new Promise(done=>{
  const o=el('div',{id:'ask'},'<b></b><form><input dir="auto" maxlength="40"><button>تأیید</button><button type="button" class="alt">انصراف</button></form>');
  o.querySelector('b').textContent=title;const i=o.querySelector('input');i.placeholder=hint;
  o.querySelector('form').onsubmit=e=>{e.preventDefault();o.remove();done(i.value.trim())};
  o.querySelector('.alt').onclick=()=>{o.remove();done('')};document.body.append(o);i.focus()})}
function logout(){
  raw({a:'logout'});ready=false;refreshToken=null;token=null;ws.onclose=null;
  ['aptok','najva_rt','apread','apx','ap3c','ap3r','ap3d','erec'].forEach(k=>{try{localStorage.removeItem(k)}catch{}});
  setTimeout(()=>location.replace(location.pathname),150);
}

/* ---------- همگام‌سازی ---------- */
const snap=m=>({t:m.t||'',v:m.p?.v??null,pin:!!m.pin});
const local=m=>m._up||m.at;
function addChat(v){
  const k=toKey(v.id),first=!srv.has(k);
  if(k!=='s'){
    const name=(v.type==='p'&&apX.name[k])||v.name;
    const c=chats.find(x=>x[0]===k);
    if(c){c[1]=[...name][0];c[2]=name}else chats.push([k,[...name][0],name]);
    const i=mine.findIndex(x=>x[0]===k);
    if(v.owner&&v.type!=='p'&&i<0)mine.push(chats.find(x=>x[0]===k));
  }
  srv.set(k,{...v,msgs:undefined});made.add(k);
  if(v.photo)apX.pic[k]=v.photo;else delete apX.pic[k];
  const pending=(data[k]||[]).filter(m=>local(m)&&!v.msgs.some(x=>x.id===m.id));
  data[k]=[...v.msgs,...pending].sort((a,b)=>a.id-b.id);
  shadow.set(k,new Map(v.msgs.map(m=>[m.id,snap(m)])));
  apRead[k]=Math.max(apRead[k]||0,v.unreadFrom||0);
  return first;
}
function removeChat(k){
  srv.delete(k);shadow.delete(k);delete data[k];
  for(const list_ of [chats,mine]){const i=list_.findIndex(x=>x[0]===k);if(i>=0)list_.splice(i,1)}
  if(cur===k){cur='s';reply=edit=null;app.classList.remove('open');q('#sheet').hidden=true}
}
function sync(){
  if(!me)return;
  for(const k of Object.keys(data)){
    const s=shadow.get(k);if(!s)continue;
    const now=new Set();
    for(const m of data[k]){
      now.add(m.id);if(local(m))continue;
      const old=s.get(m.id);
      if(!old){s.set(m.id,snap(m));post(k,m);continue}
      const n=snap(m);
      if(n.t!==old.t)op('edit',k,{id:m.id,t:n.t});
      if(n.v!==old.v)op('vote',k,{id:m.id,v:n.v});
      if(n.pin!==old.pin)op('pin',k,{id:m.id,on:n.pin});
      s.set(m.id,n);
    }
    for(const id of [...s.keys()])if(!now.has(id)){s.delete(id);op('del',k,{id})}
  }
  // گروه و کانال تازه‌ای که در ظاهر ساخته شده
  for(const c of chats){
    const k=c[0],v=srv.get(k);
    if(!v){if(k!=='s'&&/^[gc]/.test(k)&&!made.has(k)){made.add(k);tx({a:'newRoom',tmp:k,type:k[0],name:c[2]})}continue}
    if(v.owner&&(v.type==='g'||v.type==='c')){
      if(c[2]!==v.name){v.name=c[2];op('rename',k,{name:c[2]})}
      if((apX.pic[k]||'')!==(v.photo||'')){v.photo=apX.pic[k]||'';op('photo',k,{data:v.photo})}
    }
  }
  if((apX.pic.me||'')!==(me.photo||'')){me.photo=apX.pic.me||'';tx({a:'photo',data:me.photo})}
}
window.apSync=sync;
async function post(k,m){
  const out=()=>{const {fresh,in:_i,seen,fn,re,pin,_up,...x}=m;if(x.p)x.p={o:x.p.o};op('msg',k,{m:x});if(pin)op('pin',k,{id:m.id,on:true})};
  if(!m.src?.startsWith('blob:'))return out();
  m._up=1;
  try{
    const b=await (await fetch(m.src)).blob();
    const ext=(m.name?.includes('.')?m.name.split('.').pop():({'audio/mp4':'m4a','image/jpeg':'jpg','image/png':'png'}[b.type.split(';')[0]]||b.type.split(/[\/;]/)[1]||'bin'));
    const r=await fetch('/upload?ext='+encodeURIComponent(ext),{method:'POST',headers:{Authorization:'Bearer '+token},body:b});
    if(!r.ok)throw new Error(r.status);
    m.src=(await r.json()).src;m.name??='file';delete m._up;out();render();
  }catch{
    delete m._up;shadow.get(k)?.delete(m.id);if(data[k])data[k]=data[k].filter(x=>x.id!==m.id);
    note('ارسال فایل نشد (حجم زیاد یا قطعی اینترنت)');render();
  }
}

/* ---------- رویدادهای سرور ---------- */
const atBottom=()=>{const b=q('#msgs');return b.scrollHeight-b.scrollTop-b.clientHeight<120};
const paintAll=k=>{if(k===cur&&app.classList.contains('open'))render(atBottom());else{list();if(k===cur)render()}};
const on={
  ready(p){
    me=p.me;token=p.token||null;refreshToken=p.refresh_token||refreshToken;if(refreshToken)ls.set('najva_rt',refreshToken);q('#auth')?.remove();
    savedId=p.chats.find(c=>c.type==='s').id;
    pr.me=me.name;pr.uname=me.u;keep();
    if(me.photo)apX.pic.me=me.photo;else delete apX.pic.me;
    const ids=new Set(p.chats.map(c=>toKey(c.id)));
    [...chats].forEach(c=>{if(!ids.has(c[0]))removeChat(c[0])});
    p.chats.forEach(addChat);
    ready=true;outbox.splice(0).forEach(raw);
    render(true);
    if(joinCode){raw({a:'join',code:joinCode});history.replaceState(null,'',location.pathname)}
  },
  verifySent(p){q('#auth')?._setVerify?.(p.email);q('#auth')?._setMessage?.(p.t)},
  authfail(p){token=null;refreshToken=null;try{localStorage.removeItem('najva_rt');localStorage.removeItem('aptok')}catch{}showAuth(p.t)},
  chat(p){const k=toKey(p.chat.id);addChat(p.chat);paintAll(k)},
  made(p){
    if(!p.id){removeChat(p.tmp);render();return note('ساختن انجام نشد')}
    const was=cur===p.tmp,open=app.classList.contains('open');
    removeChat(p.tmp);addChat(p.chat);
    if(was){cur=p.id;if(open)app.classList.add('open')}
    render(true);
  },
  drop(p){const k=toKey(p.c);if(call?.c===k)cleanupCall();removeChat(k);render()},
  open(p){openChat(toKey(p.c))},
  msg(p){
    const k=toKey(p.c);if(!srv.has(k))return;
    const i=data[k].findIndex(m=>m.id===p.m.id),m=p.m;
    shadow.get(k).set(m.id,snap(m));
    if(i>=0)data[k][i]=m;else{data[k].push({...m,fresh:1});data[k].sort((a,b)=>a.id-b.id)}
    if(m.in){typing.delete(k);if(i<0&&document.hidden)notify(m.fn,m.t||'پیام تازه')}
    paintAll(k);
  },
  upd(p){const k=toKey(p.c);if(!data[k])return;const i=data[k].findIndex(m=>m.id===p.m.id);if(i<0)return;data[k][i]=p.m;shadow.get(k).set(p.m.id,snap(p.m));paintAll(k)},
  gone(p){const k=toKey(p.c);if(!data[k])return;shadow.get(k)?.delete(p.id);data[k]=data[k].filter(m=>m.id!==p.id);paintAll(k)},
  read(p){const k=toKey(p.c);(data[k]||[]).forEach(m=>{if(!m.in&&m.id<=p.id)m.seen=true});if(k===cur)render()},
  typing(p){const k=toKey(p.c);typing.set(k,{name:p.name,until:Date.now()+3500});header();setTimeout(header,3600)},
  presence(p){for(const v of srv.values())if(v.peer===p.uid){v.online=p.online;if(p.seen)v.seen=p.seen}header()},
  live(p){const v=srv.get(toKey(p.c));if(v){v.live=p.live;header()}},
  err(p){note(p.t);if(call&&!call.me)cleanupCall()},
  ring(p){ringing(toKey(p.c),p)},
  unring(p){stopRing(toKey(p.c))},
  joined:p=>joined(p),roster:p=>roster(p),sig:p=>signal(p),
  peerLeft(p){if(call&&call.c===toKey(p.c)){drop(p.pid);tiles()}},
  ended(p){if(call?.c===toKey(p.c)){const r={declined:'تماس رد شد',noanswer:'پاسخی داده نشد'}[p.reason];if(r)note(r);cleanupCall()}},
  speak(p){speakChange(p.on)},
};
function notify(title,body){try{if(Notification.permission==='granted')new Notification(title,{body:body.slice(0,80),tag:'aria'})}catch{}}
addEventListener('pointerdown',()=>{try{if(Notification.permission==='default')Notification.requestPermission()}catch{}},{once:true});
function openChat(k){
  if(!srv.has(k))return;q('#sheet').hidden=true;q('#set').hidden=true;
  cur=k;reply=edit=null;burn=later=false;app.classList.add('open');render(true);
}

/* ---------- سربرگ گفتگو ---------- */
const top_=q('#top');
const btn=(id,label,icon)=>{const b=el('button',{type:'button',id,title:label},icon);b.setAttribute('aria-label',label);top_.insertBefore(b,q('#fbtn'));return b};
btn('vcall','تماس تصویری','📹');btn('acall','تماس صوتی','📞');btn('room','گفتگوی صوتی','🎙️');btn('people','اعضا و دعوت','👥');
q('#pin').insertAdjacentHTML('beforebegin','<div class="bar" id="live" hidden><span></span><b>پیوستن</b></div>');
q('#vcall').onclick=()=>startCall(cur,true);
q('#acall').onclick=()=>startCall(cur,false);
q('#room').onclick=q('#live').onclick=()=>startCall(cur,false);
const lastSeen=t=>'آخرین بازدید '+new Date(t).toLocaleString('fa-IR',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});
function header(){
  const v=srv.get(cur),small=q('#name small'),t=typing.get(cur),writing=t&&t.until>Date.now();
  const dm=v?.type==='p',g=v?.type==='g',c=v?.type==='c';
  q('#vcall').hidden=q('#acall').hidden=!dm;
  q('#room').hidden=!(g||(c&&v.owner));
  q('#people').hidden=!(g||c);
  document.body.classList.toggle('readonly',!!(c&&!v.owner));
  const live=v?.live&&!dm&&call?.c!==cur;q('#live').hidden=!live;
  if(live)q('#live span').textContent=`🎙️ گفتگوی صوتی در جریان است (${fa(v.live.n)})`;
  if(!small||!v)return;
  small.textContent=!ready?'در حال اتصال…':writing?(dm?'در حال نوشتن…':t.name+' در حال نوشتن…'):dm?(v.online?'آنلاین':v.seen?lastSeen(v.seen):'@'+v.user):g?fa(v.count)+' عضو':c?fa(v.count)+' دنبال‌کننده':'فضای شخصی';
}
let readSent={};
function markRead(){
  if(!ready||!app.classList.contains('open')||document.hidden)return;
  const top=Math.max(0,...(data[cur]||[]).filter(m=>m.in).map(m=>m.id));
  if(top>(readSent[cur]||0)){readSent[cur]=top;op('read',cur,{id:top})}
}
document.addEventListener('visibilitychange',markRead);
const _render=render;
render=b=>{_render(b);sync();header();markRead()};
const _list=list;
const lastId=k=>data[k]?.at(-1)?.id||0;
list=()=>{chats.sort((a,b)=>lastId(b[0])-lastId(a[0]));_list()};
const _bubble=bubble;
bubble=m=>{
  let h=_bubble(m);
  if(m.in&&m.fn&&cur[0]==='g')h=h.replace(/^(<div class="b [^>]*>)/,(_,a)=>a+`<div class="who">${esc(m.fn)}</div>`);
  if(m.seen)h=h.replace(/ ✓<\/div>/,' ✓✓</div>');
  if(m.p?.n)h=h.replace(/(data-vote="(\d+)">[\s\S]*?)<\/button>/g,(_,a,i)=>`${a} <small>(${fa(m.p.n[i])})</small></button>`);
  return h;
};
let lastTyping=0;
q('#txt').addEventListener('input',()=>{if(ready&&!edit&&q('#txt').value&&Date.now()-lastTyping>2000){lastTyping=Date.now();op('typing',cur)}});

/* ---------- کارهایی که باید مستقیم به سرور بروند ---------- */
q('#box').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.re){e.stopImmediatePropagation();q('#sheet').hidden=true;op('react',cur,{id:sel,emoji:d.re});return}
  const clr=d.y==='clear'?cur:null,clr2=d.cm==='clr',dropIt=d.y==='drop';
  if(!clr&&!clr2&&!dropIt)return;
  e.stopImmediatePropagation();
  if(!d.sure){d.sure=1;b.textContent=dropIt?'برای همه حذف می‌شود؛ دوباره بزن':'برای خودت پاک می‌شود؛ دوباره بزن';return}
  q('#sheet').hidden=true;
  if(dropIt)return op('leave',cur);
  const k=clr||ck;data[k]=[];shadow.get(k)?.clear();op('clear',k);render();
},true);
q('#set').addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(!b)return;e.stopImmediatePropagation();
  if(!b.dataset.sure){b.dataset.sure=1;b.textContent='مطمئنی؟ دوباره بزن';return}logout()},true);
new MutationObserver(()=>{if(q('#set').hidden&&me&&pr.me&&pr.me!==me.name){me.name=pr.me;tx({a:'profile',name:pr.me})}}).observe(q('#set'),{attributes:true,attributeFilter:['hidden']});
q('#set').addEventListener('input',e=>{if(e.target.dataset.s==='uname'){e.target.value=me?.u||'';pr.uname=me?.u||'';keep()}},true);
q('#fan').addEventListener('click',async e=>{
  if(!e.target.closest('[data-k="p"]'))return;e.stopImmediatePropagation();q('#fan').hidden=true;q('#nav .fab').classList.remove('x');
  const u=await ask('گفتگوی تازه','نام کاربری طرف مقابل');if(u)tx({a:'dm',u});
},true);
q('#people').onclick=()=>{
  const k=cur,v=srv.get(k);if(!v)return;
  sheet('<b></b>'+(v.owner?'<button class="pick" data-r="link">🔗 کپی لینک دعوت</button><button class="pick" data-r="add">➕ افزودن با نام کاربری</button>':'<button class="pick" data-r="leave">🚪 خروج</button>'));
  q('#box b').textContent=`${chats.find(x=>x[0]===k)[2]} · ${fa(v.count)} عضو`;
  q('#box').querySelectorAll('[data-r]').forEach(b=>b.addEventListener('click',async e=>{
    e.stopPropagation();const r=b.dataset.r;
    if(r==='leave'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='مطمئنی؟ دوباره بزن';return}q('#sheet').hidden=true;return op('leave',k)}
    q('#sheet').hidden=true;
    if(r==='link'){const url=location.origin+location.pathname+'?join='+v.code;
      try{await navigator.clipboard.writeText(url);note('لینک دعوت کپی شد')}catch{prompt('لینک دعوت:',url)}}
    else{const u=await ask('افزودن عضو','نام کاربری');if(u)op('invite',k,{u})}
  }));
};

/* ---------- تماس (WebRTC، مستقیم بین دستگاه‌ها) ---------- */
let call=null,ringer=null,ac;
const media=c=>{if(!navigator.mediaDevices)return Promise.reject(new Error('insecure'));return navigator.mediaDevices.getUserMedia(c)};
const why=e=>e.message==='insecure'?'تماس فقط روی HTTPS (یا localhost) کار می‌کند':'اجازهٔ میکروفون یا دوربین داده نشد';
const AUDIO={echoCancellation:true,noiseSuppression:true,autoGainControl:true};
async function startCall(k,video){
  if(call){if(call.c===k)return showCall();return note('اول تماس فعلی را تمام کن')}
  const v=srv.get(k);if(!v||!ready)return note('هنوز وصل نیست');
  const listener=v.type==='c'&&!v.owner;
  call={c:k,type:v.type,video,peers:new Map(),info:[],mic:null,cam:null,screen:null,muted:false,face:'user',speak:!listener,me:null};
  const mycall=call;
  if(!listener){
    try{const st=await media({audio:AUDIO,video:video?{facingMode:'user',width:{ideal:640},height:{ideal:480}}:false});
      if(call!==mycall)return st.getTracks().forEach(t=>t.stop());
      call.mic=st.getAudioTracks()[0];call.cam=st.getVideoTracks()[0]||null}
    catch(e){if(call===mycall)call=null;return note(why(e))}
  }
  buildCall();op('call',k,{video});
}
function ringing(k,p){
  if(call)return;q('#ring-in')?.remove();
  const o=el('div',{id:'ring-in'},`<div style="font-size:54px">${p.video?'📹':'📞'}</div><h2></h2><p>${p.video?'تماس تصویری':'تماس صوتی'} ورودی…</p><div class="row2"><button class="red" aria-label="رد">✕</button><button class="green" aria-label="پاسخ">✓</button></div>`);
  o.dataset.k=k;o.querySelector('h2').textContent=p.name;document.body.append(o);
  o.querySelector('.red').onclick=()=>{stopRing(k);op('decline',k)};
  o.querySelector('.green').onclick=()=>{stopRing(k);startCall(k,p.video)};
  const tone=()=>{try{ac||=new AudioContext();const n=ac.currentTime;for(const [f,t] of [[660,0],[880,.22]]){const s=ac.createOscillator(),g=ac.createGain();s.frequency.value=f;g.gain.setValueAtTime(.12,n+t);g.gain.exponentialRampToValueAtTime(.001,n+t+.2);s.connect(g).connect(ac.destination);s.start(n+t);s.stop(n+t+.2)}}catch{}navigator.vibrate?.([300,200,300])};
  clearInterval(ringer);tone();ringer=setInterval(tone,1800);
  notify(p.name,'تماس ورودی');
}
function stopRing(k){const o=q('#ring-in');if(o&&o.dataset.k===k){o.remove();clearInterval(ringer)}}
function buildCall(){
  const o=el('div',{id:'call'},`<header><div><b></b><small>در حال اتصال…</small></div><button type="button" class="alt" aria-label="کوچک کردن" style="font-size:22px">⌄</button></header><div id="tiles"></div><div id="ctl">
<button data-x="mic" aria-label="میکروفون">🎤</button><button data-x="cam" aria-label="دوربین">📷</button><button data-x="flip" aria-label="چرخاندن دوربین">🔄</button>
<button data-x="screen" aria-label="اشتراک صفحه">🖥️</button><button data-x="hand" aria-label="درخواست صحبت">✋</button><button data-x="end" class="end" aria-label="قطع">📵</button></div>`);
  o.querySelector('b').textContent=chats.find(x=>x[0]===call.c)[2];
  o.querySelector('header button').onclick=()=>{o.hidden=true;const p=el('button',{id:'pill'},'📞 بازگشت به تماس');p.onclick=showCall;document.body.append(p)};
  o.querySelector('#ctl').onclick=e=>{const b=e.target.closest('button');if(b)control[b.dataset.x]()};
  o.addEventListener('click',()=>o.querySelectorAll('video').forEach(v=>v.play().catch(()=>{})));
  document.body.append(o);buttons();tiles();
}
function showCall(){const o=q('#call');if(o)o.hidden=false;q('#pill')?.remove()}
function buttons(){
  const o=q('#call');if(!o||!call)return;const b=x=>o.querySelector(`[data-x="${x}"]`);
  b('mic').hidden=b('cam').hidden=!call.speak;
  b('flip').hidden=!call.speak||!call.cam;
  b('screen').hidden=!call.speak||!navigator.mediaDevices?.getDisplayMedia;
  b('hand').hidden=call.speak;
  b('mic').classList.toggle('off',call.muted||!call.mic);b('mic').textContent=call.muted||!call.mic?'🔇':'🎤';
  b('cam').classList.toggle('off',!!call.cam);b('screen').classList.toggle('off',!!call.screen);
  b('hand').classList.toggle('off',!!call.hand);
}
const videoOut=()=>call.screen||call.cam;
function apply(){
  if(!call)return;
  if(call.mic)call.mic.enabled=!call.muted;
  for(const p of call.peers.values()){p.a?.sender.replaceTrack(call.speak?call.mic:null).catch(()=>{});p.v?.sender.replaceTrack(call.speak?videoOut():null).catch(()=>{})}
  if(call.me)tx({a:'state',mic:!!call.mic&&!call.muted,cam:!!videoOut()});
  buttons();tiles();
}
async function addMic(){const c=call;try{const s=await media({audio:AUDIO});if(call!==c)return s.getTracks().forEach(t=>t.stop());c.mic=s.getAudioTracks()[0];apply()}catch(e){note(why(e))}}
async function addCam(){const c=call;try{const s=await media({video:{facingMode:c.face,width:{ideal:640},height:{ideal:480}}});if(call!==c)return s.getTracks().forEach(t=>t.stop());c.cam?.stop();c.cam=s.getVideoTracks()[0];apply()}catch(e){note(why(e))}}
function stopScreen(){call?.screen?.stop();if(call)call.screen=null;apply()}
const control={
  mic(){if(!call.mic)return addMic();call.muted=!call.muted;apply()},
  cam(){if(call.cam){call.cam.stop();call.cam=null;apply()}else addCam()},
  flip(){call.face=call.face==='user'?'environment':'user';call.cam?.stop();call.cam=null;addCam()},
  async screen(){if(call.screen)return stopScreen();const c=call;try{const s=await navigator.mediaDevices.getDisplayMedia({video:true});if(call!==c)return s.getTracks().forEach(t=>t.stop());c.screen=s.getVideoTracks()[0];c.screen.onended=stopScreen;apply()}catch{}},
  hand(){call.hand=!call.hand;tx({a:'hand',on:call.hand});buttons()},
  end(){tx({a:'hang'});cleanupCall()},
};
function speakChange(on_){
  if(!call)return;call.speak=on_;call.hand=false;
  if(on_){note('حالا می‌توانی صحبت کنی');call.muted=false;addMic();apply()}
  else{for(const t of ['mic','cam','screen']){call[t]?.stop();call[t]=null}note('دسترسی صحبت برداشته شد');apply()}
}
function peer(pid,offerer){
  const pc=new RTCPeerConnection({iceServers:ice}),p={pc,offerer,stream:new MediaStream(),queue:[],chain:Promise.resolve(),a:null,v:null,tile:null};
  call.peers.set(pid,p);
  const out=data_=>tx({a:'sig',to:pid,data:data_});p.out=out;
  pc.onicecandidate=e=>{if(e.candidate)out({ice:e.candidate})};
  pc.ontrack=e=>{p.stream.addTrack(e.track);tiles()};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){note('اتصال مستقیم برقرار نشد؛ شاید سرور TURN لازم باشد');if(offerer)pc.createOffer({iceRestart:true}).then(async o=>{await pc.setLocalDescription(o);out({sdp:pc.localDescription})}).catch(()=>{})}tiles()};
  if(offerer){
    p.a=pc.addTransceiver('audio',{direction:'sendrecv'});p.v=pc.addTransceiver('video',{direction:'sendrecv'});
    p.chain=(async()=>{if(call.speak){await p.a.sender.replaceTrack(call.mic);await p.v.sender.replaceTrack(videoOut())}await pc.setLocalDescription(await pc.createOffer());out({sdp:pc.localDescription})})().catch(console.error);
  }
  return p;
}
function signal(m){
  if(!call||call.c!==toKey(m.c))return;
  const d=m.data||{};let p=call.peers.get(m.from);
  if(!p){if(d.sdp?.type!=='offer')return;p=peer(m.from,false)}
  p.chain=p.chain.then(async()=>{
    const pc=p.pc;
    if(d.sdp){
      await pc.setRemoteDescription(d.sdp);
      if(d.sdp.type==='offer'){
        for(const t of pc.getTransceivers()){const kind=t.receiver.track.kind;t.direction='sendrecv';if(kind==='audio')p.a=t;else p.v=t}
        if(call?.speak){await p.a.sender.replaceTrack(call.mic);await p.v.sender.replaceTrack(videoOut())}
        await pc.setLocalDescription(await pc.createAnswer());p.out({sdp:pc.localDescription});
      }
      for(const c of p.queue.splice(0))await pc.addIceCandidate(c);
    }else if(d.ice){if(pc.remoteDescription)await pc.addIceCandidate(d.ice);else p.queue.push(d.ice)}
  }).catch(e=>console.warn(e));
}
function joined(m){
  if(!call||call.c!==toKey(m.c))return tx({a:'hang'});
  call.me=m.me;ice=m.ice;call.speak=m.speak;
  for(const x of m.peers)peer(x.pid,true);
  call.info=m.peers;apply();
}
function roster(m){if(!call||call.c!==toKey(m.c))return;call.info=m.peers;
  const self=m.peers.find(x=>x.pid===call.me);if(self&&call.peers.size&&!call.since)call.since=Date.now();tiles()}
function drop(pid){const p=call?.peers.get(pid);if(!p)return;p.pc.close();p.tile?.remove();call.peers.delete(pid);call.info=call.info.filter(x=>x.pid!==pid)}
function makeTile(mirror){
  const t=el('div',{className:'tile'},'<video autoplay playsinline></video><div class="face"></div><div class="tag"><span></span></div>');
  const v=t.querySelector('video');if(mirror)v.muted=true;return t;
}
function setTile(t,{name,stream,cam,mic,hand,speak,pid}){
  const v=t.querySelector('video');if(v.srcObject!==stream){v.srcObject=stream;v.play().catch(()=>{})}
  t.classList.toggle('cam',cam);t.querySelector('.face').textContent=[...name][0]||'؟';
  t.querySelector('.tag span').textContent=(hand?'✋ ':'')+(mic?'':'🔇 ')+(speak?'':'👂 ')+name;
  let g=t.querySelector('.tag button');const boss=pid&&call.type==='c'&&srv.get(call.c)?.owner;
  if(!boss)return g?.remove();
  if(!g){g=el('button',{type:'button'});t.querySelector('.tag').append(g)}
  g.textContent=speak?'بستن میکروفون':'اجازهٔ صحبت';g.onclick=()=>tx({a:'grant',to:pid,on:!speak});
}
let selfTile=null,selfStream=null;
function tiles(){
  const box=q('#tiles');if(!box||!call)return;
  const self=call.info.find(x=>x.pid===call.me);
  if(!selfTile?.isConnected){selfTile=makeTile(true);selfStream=null;box.append(selfTile)}
  const vt=call.speak?videoOut():null;
  if(!selfStream||selfStream.getVideoTracks()[0]!==(vt||undefined))selfStream=new MediaStream(vt?[vt]:[]);
  setTile(selfTile,{name:'من',stream:selfStream,cam:!!vt,mic:!!call.mic&&!call.muted&&call.speak,hand:self?.hand,speak:call.speak});
  selfTile.querySelector('video').style.transform=vt&&!call.screen&&call.face==='user'?'scaleX(-1)':'';
  for(const [pid,p] of call.peers){
    const i=call.info.find(x=>x.pid===pid);if(!i)continue;
    if(!p.tile){p.tile=makeTile(false);box.prepend(p.tile)}
    setTile(p.tile,{name:i.name,stream:p.stream,cam:i.cam&&i.speak,mic:i.mic,hand:i.hand,speak:i.speak,pid});
    p.tile.querySelector('video').muted=!i.speak; // شنونده‌ها حتی اگر دستکاری کنند شنیده نمی‌شوند
  }
  box.classList.toggle('two',box.children.length<=2);
  buttons();status();
}
function status(){
  const s=q('#call header small');if(!s||!call)return;
  const states=[...call.peers.values()].map(p=>p.pc.connectionState);
  if(call.type==='p'){
    if(!states.length)s.textContent='در حال زنگ زدن…';
    else if(states[0]!=='connected')s.textContent='در حال اتصال…';
    else{call.since||=Date.now();const n=Math.floor((Date.now()-call.since)/1000);s.textContent=`${fa(Math.floor(n/60))}:${(n%60).toLocaleString('fa-IR',{minimumIntegerDigits:2})}`}
  }else s.textContent=`${fa(call.info.length||1)} نفر در گفتگو`;
}
setInterval(status,1000);
function cleanupCall(){
  if(!call)return;
  for(const p of call.peers.values())p.pc.close();
  for(const t of [call.mic,call.cam,call.screen])t?.stop();
  call=null;selfTile=selfStream=null;q('#call')?.remove();q('#pill')?.remove();header();
}

connect();
header();
})();
