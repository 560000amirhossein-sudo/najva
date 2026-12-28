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
#auth{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;overflow:auto;padding:24px 18px calc(24px + env(safe-area-inset-bottom,0px));background:radial-gradient(ellipse at 50% 12%,#7136b955,transparent 42%),radial-gradient(ellipse at 8% 88%,#0e749055,transparent 38%),linear-gradient(145deg,#090512f7,#160d2bf5 55%,#080d1cf7);backdrop-filter:blur(18px)}
#auth::before,#auth::after{content:"";position:fixed;width:210px;height:210px;border-radius:50%;filter:blur(65px);opacity:.22;pointer-events:none}
#auth::before{background:#c026d3;top:5%;right:-100px}#auth::after{background:#2563eb;bottom:3%;left:-100px}
#auth .auth-shell{position:relative;z-index:1;width:min(430px,100%);padding:30px 25px 24px;border:1px solid #ffffff25;border-radius:30px;background:linear-gradient(145deg,#24163beF,#100b20f2);box-shadow:0 28px 90px #0009,inset 0 1px #ffffff20;animation:authIn .55s cubic-bezier(.2,.8,.2,1) both}
@keyframes authIn{from{opacity:0;transform:translateY(22px) scale(.97)}to{opacity:1;transform:translateY(0) scale(1)}}
#auth .auth-brand{display:grid;justify-items:center;gap:9px;margin-bottom:24px;text-align:center}
#auth .auth-logo{width:66px;height:66px;display:grid;place-items:center;border-radius:22px;font-size:34px;font-weight:900;color:#fff;background:linear-gradient(140deg,#e879f9,#8b5cf6 58%,#2563eb);box-shadow:0 12px 32px #8b5cf677,inset 0 2px 0 #ffffff75;transform:rotate(-7deg)}
#auth .auth-brand h2{font-size:28px;line-height:1.4;font-weight:900;letter-spacing:-1px;background:linear-gradient(90deg,#fff,#f0abfc,#a5f3fc);color:transparent;background-clip:text;-webkit-background-clip:text}
#auth .auth-brand small{font-size:12px;color:#b7a8d5;letter-spacing:.2px}
#auth .auth-title{font-size:19px;font-weight:800;text-align:center;margin-bottom:4px}
#auth .auth-sub{font-size:12px;color:#aa9cbe;text-align:center;margin-bottom:19px}
#auth form{display:grid;gap:11px;width:100%}
#auth .field{display:grid;gap:6px}
#auth .field label{font-size:12px;color:#c8bbdc;padding:0 4px}
#auth input{display:block;width:100%;min-height:50px;padding:12px 15px;border-radius:15px;background:#0b0816;border:1px solid #ffffff1c;color:#fff;outline:none;transition:border-color .2s,box-shadow .2s,background .2s}
#auth input::placeholder{color:#817493}
#auth input:focus{border-color:#c084fc;background:#120c20;box-shadow:0 0 0 3px #a855f733}
#auth input[readonly]{opacity:.75}
#auth input[name="code"]{font-size:23px;letter-spacing:9px;text-align:center;font-weight:900}
#auth .primary{width:100%;min-height:51px;margin-top:5px;border-radius:15px;background:linear-gradient(100deg,#a855f7,#7c3aed 55%,#4f46e5);color:#fff;font-weight:900;box-shadow:0 10px 24px #7c3aed44;transition:transform .18s,filter .18s}
#auth .primary:active{transform:scale(.98);filter:brightness(1.12)}
#auth .alt{width:100%;padding:9px;background:transparent;color:#d8b4fe;font-size:13px;font-weight:700}
#auth .alt:hover{color:#fff}
#auth .status{min-height:25px;margin-top:12px;color:#fda4af;font-size:12px;text-align:center;line-height:1.8}
#auth .auth-foot{margin-top:14px;padding-top:13px;border-top:1px solid #ffffff13;text-align:center;color:#8f83a6;font-size:10px}
#ask,#ring-in,#call{position:fixed;inset:0;z-index:40;display:grid;place-content:center;justify-items:center;gap:10px;padding:16px;background:linear-gradient(#0b1f42f7,#14335ef7)}
#ask form{display:grid;gap:10px;width:min(320px,88vw)}
#ask input{padding:11px 14px;border-radius:14px;background:#ffffff1a;border:1px solid #e0f2fe55;outline:0;width:100%}
#ask button,.big-btn{padding:11px 18px;border-radius:14px;background:#2563eb;color:#fff;font-weight:700}
#ask .alt{background:none;font-weight:400;color:#cfe3ff}
#auth p{min-height:1.7em}
@media(max-width:380px){#auth .auth-shell{padding:25px 18px 20px;border-radius:25px}#auth .auth-logo{width:58px;height:58px}}

/* Najva realistic falling snow */
#auth{
 background:linear-gradient(145deg,#dff5ff 0%,#a9d8f2 42%,#eaf8ff 100%);
}
#auth::before,#auth::after{
 content:"";position:fixed;inset:-12% 0;width:auto;height:auto;border-radius:0;
 filter:none;pointer-events:none;opacity:.78;z-index:0;
 background-repeat:repeat;
 will-change:background-position,transform;
}
#auth::before{
 background-image:
  radial-gradient(3px 3px at 18px 26px,#ffffffee 96%,transparent),
  radial-gradient(2px 2px at 83px 91px,#ffffffcc 96%,transparent),
  radial-gradient(2.5px 2.5px at 142px 48px,#ffffffdd 96%,transparent),
  radial-gradient(1.5px 1.5px at 211px 133px,#ffffffbb 96%,transparent);
 background-size:260px 190px,310px 230px,350px 270px,290px 220px;
 animation:snowFallNear 11s linear infinite;
}
#auth::after{
 background-image:
  radial-gradient(1.5px 1.5px at 34px 70px,#ffffffb8 96%,transparent),
  radial-gradient(2px 2px at 119px 18px,#ffffffa8 96%,transparent),
  radial-gradient(1px 1px at 188px 116px,#ffffffaa 96%,transparent);
 background-size:220px 170px,280px 210px,330px 250px;
 opacity:.55;filter:blur(.35px);
 animation:snowFallFar 18s linear infinite;
}
@keyframes snowFallNear{
 from{background-position:0 -220px,0 -310px,0 -170px,0 -260px;transform:translate3d(0,-2%,0)}
 to{background-position:45px 900px,-30px 850px,28px 980px,-22px 920px;transform:translate3d(-12px,2%,0)}
}
@keyframes snowFallFar{
 from{background-position:0 -300px,0 -180px,0 -260px;transform:translate3d(0,-2%,0)}
 to{background-position:-25px 780px,35px 920px,-18px 860px;transform:translate3d(10px,2%,0)}
}
#auth .auth-shell{
 border:1px solid #ffffffd9;
 border-radius:32px;
 background:linear-gradient(145deg,#ffffffed,#eaf7ffed 58%,#dcefffed);
 box-shadow:0 28px 80px #3678a044,inset 0 2px 0 #fff;
 color:#18324b;
 backdrop-filter:blur(22px);
}
#auth .auth-shell{isolation:isolate;overflow:hidden}
#auth .auth-shell::before{
 content:"";position:absolute;inset:0;z-index:0;pointer-events:none;border-radius:inherit;
 background-image:
  radial-gradient(2.5px 2.5px at 18px 25px,#ffffffed 96%,transparent),
  radial-gradient(1.5px 1.5px at 72px 83px,#8bc9eddd 96%,transparent),
  radial-gradient(2px 2px at 131px 44px,#ffffffed 96%,transparent),
  radial-gradient(1px 1px at 188px 112px,#ffffffcc 96%,transparent);
 background-size:230px 180px,270px 220px,310px 240px,250px 200px;
 background-repeat:repeat;opacity:.72;will-change:background-position;
 animation:cardSnowFall 12s linear infinite;
}
#auth .auth-shell>*{position:relative;z-index:1}
@keyframes cardSnowFall{
 from{background-position:0 -180px,0 -240px,0 -200px,0 -160px}
 to{background-position:24px 520px,-18px 580px,30px 620px,-12px 540px}
}
#auth .auth-logo{color:#fff;background:linear-gradient(145deg,#d9f4ff,#70bce8 55%,#397fc1);box-shadow:0 12px 30px #4c9bd766,inset 0 2px 0 #fff;transform:rotate(-5deg)}
#auth .auth-brand h2{background:linear-gradient(90deg,#17466c,#398cc1,#7bbce8);color:transparent;background-clip:text;-webkit-background-clip:text}
#auth .auth-brand small,#auth .auth-sub{color:#55748d}
#auth .auth-title{color:#183b59}
#auth .field label{color:#365d79}
#auth input{background:#f8fcff;border:1px solid #a9cce2;color:#173b57;box-shadow:inset 0 1px 3px #8bb9d522}
#auth input::placeholder{color:#89a6ba}
#auth input:focus{border-color:#5aa9dc;background:#fff;box-shadow:0 0 0 3px #72bce744}
#auth .primary{background:linear-gradient(100deg,#8ed5f4,#4d9fd2 55%,#367bb8);color:#fff;box-shadow:0 10px 24px #4a9bd455}
#auth .alt{color:#2877a8}
#auth .alt:hover{color:#17466c}
#auth .status{color:#b43e5b}
#auth .auth-foot{border-top:1px solid #b8d5e8;color:#6b879c}
@media(prefers-reduced-motion:reduce){#auth::before,#auth::after{animation:none}}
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

document.head.append(el('style',{},`
/* Reuse the same 3D winter globe inside Najva authentication */
#auth-orb{display:block!important;position:relative;flex:none;width:168px;height:178px;margin:-8px auto -4px;zoom:.68;cursor:pointer;direction:ltr;-webkit-tap-highlight-color:transparent}
#auth-orb i,#auth-orb b{position:absolute;display:block}
#auth-orb .sky{left:10px;top:4px;width:148px;height:148px;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 72% 24%,#fffbe8 0 9px,#fde68a55 10px,#0000 24px),linear-gradient(160deg,#0000 25%,#34d39955 38%,#a78bfa44 50%,#0000 62%),linear-gradient(#050b2a,#163a6b 65%,#3b6ea5)}
#auth-orb .view{left:84px;top:108px;width:0;height:0;perspective:420px}
#auth-orb .cam,#auth-orb .world,#auth-orb .item,#auth-orb .world b,#auth-orb .world i{transform-style:preserve-3d}
#auth-orb .cam{transform:rotateX(-16deg)}
#auth-orb .world{animation:authTurn3 14s linear infinite}
@keyframes authTurn3{to{transform:rotateY(360deg)}}
#auth-orb .ground{left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;transform:rotateX(90deg);background:radial-gradient(#fff 30%,#dbeafe 62%,#93c5fd)}
#auth-orb .tree b{left:-11px;bottom:0;width:22px;height:40px;background:linear-gradient(#f0f9ff 0 14%,#2f8f7a 30%,#0f4c45);clip-path:polygon(50% 0,74% 34%,62% 34%,88% 66%,72% 66%,100% 100%,0 100%,28% 66%,12% 66%,38% 34%,26% 34%)}
#auth-orb .tree b+b{transform:rotateY(90deg)}
#auth-orb .wall{left:-17px;bottom:0;width:34px;height:24px;background:linear-gradient(#a8552f,#6b2f1d)}
#auth-orb .wall::after{content:'';position:absolute;left:11px;top:7px;width:12px;height:11px;border-radius:3px 3px 0 0;background:#ffd66b;box-shadow:0 0 9px 3px #ffb84d99}
#auth-orb .roof{left:-21px;bottom:21px;width:42px;height:27px;transform-origin:50% 100%;background:linear-gradient(#fff,#cfe6ff 75%,#9cc4ee)}
#auth-orb .glass{left:10px;top:4px;width:148px;height:148px;border-radius:50%;pointer-events:none;background:radial-gradient(ellipse 30px 16px at 31% 21%,#ffffffcc,#fff0),radial-gradient(circle,#0000 58%,#bae6fd33 68%,#e0f2feaa 72%);box-shadow:inset -10px -12px 24px #0ea5e955,inset 8px 8px 18px #ffffff44,0 0 30px -4px #7dd3fc}
#auth-orb .base{left:32px;top:142px;width:104px;height:32px;border-radius:10px 10px 50% 50%/10px 10px 16px 16px;background:linear-gradient(90deg,#172554,#60a5fa 35%,#e0f2fe 50%,#3b82f6 65%,#172554);color:#06122e;font:900 13px/32px Vazirmatn,Tahoma,sans-serif;text-align:center;font-style:normal}
#auth-orb .fl{top:0;width:4px;height:4px;border-radius:50%;background:#fff;animation:authDrop linear infinite}
@keyframes authDrop{to{transform:translate(9px,148px)}}
#auth-orb.shake{animation:authShake .5s}
#auth-orb.shake .fl{animation-duration:.8s!important}
@keyframes authShake{20%{transform:rotate(-9deg)}45%{transform:rotate(8deg)}70%{transform:rotate(-4deg)}}
@media(prefers-reduced-motion:reduce){#auth-orb,#auth-orb *{animation:none!important}}
`));

/* ---------- اتصال ---------- */
let ws,me=null,token=null,refreshToken=ls.get('najva_rt'),ready=false,retry=1000,savedId=null,ice=[],registering=false;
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

/* ---------- ورود و ثبت‌نام ---------- */
function showAuth(msg=''){
  let o=q('#auth');
  if(!o){
    o=el('div',{id:'auth'},`<section class="auth-shell" aria-labelledby="auth-heading">
<div class="auth-brand"><div class="auth-logo" aria-hidden="true">ن</div><h2>نجوا</h2><small>پیام‌هایت، نزدیک‌تر از همیشه</small></div>
<div id="auth-orb" role="button" aria-label="گوی برفی سه‌بعدی نجوا، برای تکان دادن لمس کن"></div>
<div class="auth-title" id="auth-heading">خوش اومدی 👋</div>
<div class="auth-sub">برای ادامه، وارد حساب خودت شو یا یک حساب تازه بساز.</div>
<form novalidate>
<div class="field" data-field="username" hidden><label for="najva-user">نام کاربری</label><input id="najva-user" name="u" placeholder="username" autocomplete="username" dir="ltr" maxlength="20"></div>
<div class="field" data-field="displayname" hidden><label for="najva-name">نام نمایشی</label><input id="najva-name" name="name" placeholder="نامی که دیگران می‌بینند" maxlength="30"></div>
<div class="field" data-field="email" hidden><label for="najva-email">ایمیل (اختیاری)</label><input id="najva-email" name="email" type="email" placeholder="name@example.com" autocomplete="email" inputmode="email" dir="ltr"></div>
<div class="field" data-field="password"><label for="najva-password">رمز عبور</label><input id="najva-password" name="p" type="password" placeholder="حداقل ۸ نویسه" autocomplete="current-password" dir="ltr" minlength="8" required></div>
<button class="primary" type="submit">ورود</button>
<button type="button" class="alt">حساب نداری؟ ثبت‌نام کن</button>
</form><p class="status" aria-live="polite" role="status"></p>
<div class="auth-foot">ورود با نام کاربری و رمز عبور</div></section>`);
    document.body.append(o);
    (()=>{const trees=[[0,46],[55,44],[115,48],[180,45],[235,47],[300,43]].map(([a,r],i)=>`<i class="item tree" style="transform:rotateY(${a}deg) translateZ(${r}px) scale(${i%2?.75:1})"><b></b><b></b></i>`).join('');
      const walls=[0,90,180,270].map(a=>`<b class="wall" style="transform:rotateY(${a}deg) translateZ(17px)"></b>`).join('');
      const roof=[0,180].map(a=>`<b class="roof" style="transform:rotateY(${a}deg) translateZ(20px) rotateX(46deg)"></b>`).join('');
      const snow=Array.from({length:14},(_,i)=>`<i class="fl" style="left:${12+(i*47)%120}px;animation-duration:${3+i%4}s;animation-delay:-${(i*.71)%4}s"></i>`).join('');
      const globe=q('#auth-orb');globe.innerHTML=`<i class="sky"></i><i class="view"><i class="cam"><i class="world"><i class="ground"></i>${walls}${roof}${trees}</i></i></i><i class="sky" style="background:none">${snow}</i><i class="glass"></i><b class="base">نجوا</b>`;
      globe.onclick=()=>{globe.classList.remove('shake');void globe.offsetWidth;globe.classList.add('shake');setTimeout(()=>globe.classList.remove('shake'),900)};
    })();
    const f=o.querySelector('form'),status=o.querySelector('.status'),alt=o.querySelector('.alt');
    let mode='login';
    const paint=()=>{
      f.querySelector('[data-field="username"]').hidden=false;
      f.querySelector('[data-field="displayname"]').hidden=mode!=='register';
      f.querySelector('[data-field="email"]').hidden=mode!=='register';
      f.elements.p.required=true;f.elements.u.required=mode==='register';
      f.elements.p.autocomplete=mode==='register'?'new-password':'current-password';
      o.querySelector('#auth-heading').textContent=mode==='register'?'ساخت حساب جدید':'خوش اومدی 👋';
      f.parentElement.querySelector('.auth-sub').textContent=mode==='register'?'نام کاربری و رمزت را انتخاب کن. ایمیل اختیاری است.':'با نام کاربری و رمز عبورت وارد نجوا شو.';
      f.querySelector('.primary').textContent=mode==='register'?'ساخت حساب':'ورود';
      alt.textContent=mode==='login'?'حساب نداری؟ ثبت‌نام کن':'حساب داری؟ وارد شو';
      status.textContent=msg;
    };
    alt.onclick=()=>{mode=mode==='login'?'register':'login';msg='';paint()};
    f.onsubmit=e=>{
      e.preventDefault();
      const email=f.elements.email.value.trim().toLowerCase(),p=f.elements.p.value;
      const u=f.elements.u.value.trim().toLowerCase();
      if(mode==='register'&&(!/^[a-z0-9_]{3,20}$/.test(u)||!p||p.length<8)){status.textContent='نام کاربری ۳ تا ۲۰ نویسه و رمز حداقل ۸ نویسه باشد.';return}
      if(mode==='login'&&(!/^[a-z0-9_]{3,20}$/.test(u)||!p)){status.textContent='نام کاربری و رمز عبور را وارد کن.';f.elements.u.focus();return}
      if(mode==='register'&&email&&!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)){status.textContent='ایمیل اختیاری واردشده معتبر نیست.';f.elements.email.focus();return}
      const m=mode==='register'?{a:'register',email,u,p,name:f.elements.name.value.trim()}:{a:'login',u,p};
      if(ws?.readyState===1){registering=mode==='register';status.textContent='در حال بررسی…';raw(m)}else status.textContent='اتصال به سرور برقرار نیست؛ دوباره تلاش کن.';
    };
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
    const justRegistered=registering;registering=false;
    me=p.me;token=p.token||null;refreshToken=p.refresh_token||refreshToken;if(refreshToken)ls.set('najva_rt',refreshToken);q('#auth')?.remove();
    savedId=p.chats.find(c=>c.type==='s').id;
    pr.me=me.name;pr.uname=me.u;keep();
    if(me.photo)apX.pic.me=me.photo;else delete apX.pic.me;
    const ids=new Set(p.chats.map(c=>toKey(c.id)));
    [...chats].forEach(c=>{if(!ids.has(c[0]))removeChat(c[0])});
    p.chats.forEach(addChat);
    ready=true;outbox.splice(0).forEach(raw);
    render(true);
    if(justRegistered)note('ثبت نام با موفقیت انجام شد');
    if(joinCode){raw({a:'join',code:joinCode});history.replaceState(null,'',location.pathname)}
  },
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
document.head.append(el('style',{},`body.winter #call,body.winter #ring-in{isolation:isolate;overflow:hidden;color:#f3f9ff;background:radial-gradient(ellipse at 50% -8%,#8bdcff55,transparent 48%),radial-gradient(ellipse at 0% 100%,#315fba55,transparent 48%),linear-gradient(155deg,#07152d,#102b50 48%,#071329)}
body.winter #call::before,body.winter #ring-in::before{content:"";position:absolute;inset:-20% 0;z-index:-1;pointer-events:none;opacity:.65;background-repeat:repeat;background-image:radial-gradient(3px 3px at 22px 35px,#fff 96%,transparent),radial-gradient(2px 2px at 95px 115px,#dff6ff 96%,transparent),radial-gradient(1.5px 1.5px at 165px 65px,#fff 96%,transparent),radial-gradient(2px 2px at 235px 155px,#c9edff 96%,transparent);background-size:280px 220px,330px 260px,250px 210px,360px 290px;animation:najvaCallSnow 16s linear infinite}
@keyframes najvaCallSnow{from{background-position:0 -260px,0 -180px,0 -300px,0 -220px}to{background-position:35px 950px,-28px 1020px,24px 880px,-18px 1100px}}
body.winter #call header{position:relative;z-index:1;margin:2px 2px 12px;padding:13px 16px;border:1px solid #dff6ff55;border-radius:20px;background:linear-gradient(145deg,#d9f3ff26,#8fcfff0c);box-shadow:inset 0 1px 0 #fff6,0 12px 28px #0004;backdrop-filter:blur(20px) saturate(1.4)}
body.winter #call header b{font-size:16px;color:#f5fbff}body.winter #call header small{display:block;margin-top:3px;color:#b9e8ff}
body.winter #call header .alt{width:42px;height:42px;border-radius:14px;color:#effaff;border:1px solid #e0f7ff66;background:linear-gradient(145deg,#8bdcff55,#25558c88);box-shadow:inset 0 2px 0 #ffffff66,0 5px 0 #102b50,0 9px 18px #0005}
body.winter #tiles{position:relative;z-index:1;gap:12px;padding:3px 2px 12px;align-content:center}
body.winter .tile{min-height:150px;border-radius:24px;border:1px solid #d8f3ff88;background:linear-gradient(145deg,#214d78,#0b1c36 72%);box-shadow:inset 0 1px 0 #ffffff66,0 16px 30px -14px #000d,0 0 22px -12px #7dd3fcaa}
body.winter .tile .face{color:#f4fbff;background:radial-gradient(circle at 50% 35%,#9bdfff55,transparent 38%),linear-gradient(145deg,#315f91,#132c50 70%,#09182e)}
body.winter .tile .tag{bottom:10px;right:10px;left:10px}
body.winter .tile .tag span{padding:6px 11px;border:1px solid #dff6ff55;border-radius:12px;color:#f4fbff;background:#06162bd9;backdrop-filter:blur(12px);box-shadow:inset 0 1px 0 #ffffff33}
body.winter .tile .tag button{padding:6px 10px;border:1px solid #dff6ff66;border-radius:11px;color:#fff;background:linear-gradient(145deg,#65c8f2,#276bb1);box-shadow:inset 0 1px 0 #ffffff88,0 3px 0 #164475,0 6px 12px #0005}
body.winter #ctl{position:relative;z-index:2;gap:12px;padding:15px 10px max(12px,env(safe-area-inset-bottom,0px));border:1px solid #dff6ff55;border-radius:26px;background:linear-gradient(145deg,#d9f3ff25,#0a1b35d9);box-shadow:inset 0 1px 0 #ffffff55,0 18px 36px -18px #000e;backdrop-filter:blur(22px) saturate(1.45)}
body.winter #ctl button{width:58px;height:58px;flex:none;border-radius:19px;color:#f4fbff;font-size:22px;border:1px solid #e3f7ff88;background:linear-gradient(145deg,#6ebce5,#28639b 58%,#17436f);box-shadow:inset 0 2px 0 #ffffffa6,inset 0 -3px 0 #153c66,0 5px 0 #0b2747,0 11px 18px -8px #000d,0 0 16px -10px #9ee5ff;text-shadow:0 1px 2px #123;transition:transform .14s,filter .14s,box-shadow .14s;-webkit-tap-highlight-color:transparent}
body.winter #ctl button:active{transform:translateY(4px) scale(.96);filter:brightness(1.15);box-shadow:inset 0 2px 5px #08254488,0 1px 0 #0b2747,0 4px 8px #0008}
body.winter #ctl button.off{color:#12314c;border-color:#fff;background:linear-gradient(145deg,#fff,#bfe9ff 65%,#8dc9ec);box-shadow:inset 0 2px 0 #fff,0 5px 0 #5e9ec6,0 10px 18px -8px #000a}
body.winter #ctl button.end,body.winter #ring-in .red{color:#fff!important;border:1px solid #ffc5c5!important;background:linear-gradient(145deg,#ff8585,#e04458 65%,#a91f42)!important;box-shadow:inset 0 2px 0 #ffffff88,0 5px 0 #811b38,0 11px 20px -8px #000b!important}
body.winter #ring-in{align-content:center;text-align:center}body.winter #ring-in .row2{gap:26px;margin-top:28px}
body.winter #ring-in .row2 button{width:70px;height:70px;border:1px solid #ffffff99;box-shadow:inset 0 2px 0 #ffffff99,0 6px 0 #0a2747,0 12px 22px #0008}
body.winter #ring-in .green{color:#fff!important;background:linear-gradient(145deg,#71e6b2,#15966e)!important;box-shadow:inset 0 2px 0 #ffffff99,0 6px 0 #08634d,0 12px 22px #0008!important}
body.winter #pill{border:1px solid #dff6ff99;background:linear-gradient(145deg,#6ecdf4,#2469aa);box-shadow:inset 0 1px 0 #ffffff99,0 5px 0 #143d68,0 10px 20px #0008}
@media(max-width:520px){body.winter #call{padding:9px 8px calc(10px + env(safe-area-inset-bottom,0px))}body.winter #ctl{gap:9px;padding:12px 7px}body.winter #ctl button{width:52px;height:52px;border-radius:17px}body.winter .tile{min-height:125px;border-radius:20px}}
@media(prefers-reduced-motion:reduce){body.winter #call::before,body.winter #ring-in::before{animation:none}body.winter #ctl button{transition:none}}`));
})();
